import "server-only";
import { cookies, headers } from "next/headers";
import { clientIpHeaders } from "./client-ip";
import { FORWARDED_COOKIES, forwardedCookiesFrom } from "./set-cookie";

// Gọi backend qua API Gateway từ phía server (Server Component, Server Action, Route Handler).
// - Gửi kèm cookie phiên của trình duyệt (`access_token`, `refresh_token`) và `guest_id` của trợ lý AI.
// - Gateway có thể làm mới token và trả Set-Cookie: ghi lại lên domain web. Chỉ ghi được trong
//   Server Action / Route Handler; ở Server Component thì bỏ qua (proxy.ts đã làm mới trước).
// - Body thành công không bọc `{ data }` (ADR-0009 của backend). Body lỗi xem `ApiErrorBody`.

/** Body lỗi chuẩn của backend (api-convention §5). `message` là mảng khi lỗi validate. */
export interface ApiErrorBody {
  statusCode: number;
  message: string | string[];
  code?: string;
  error?: string;
  request_id?: string;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

function isErrorBody(body: unknown): body is ApiErrorBody {
  return typeof body === "object" && body !== null && "message" in body;
}

export function apiBaseUrl(): string {
  const url = process.env.API_BASE_URL;
  if (!url) throw new Error("Thiếu biến môi trường API_BASE_URL");
  return url;
}

/** Gọi backend với body JSON (hoặc không body). */
export async function apiFetch<T>(
  path: string,
  init: { method?: Method; body?: unknown; headers?: Record<string, string> } = {},
): Promise<T> {
  const hasBody = init.body !== undefined;
  return send<T>(
    path,
    init.method ?? "GET",
    hasBody ? JSON.stringify(init.body) : undefined,
    hasBody ? "application/json" : undefined,
    init.headers,
  );
}

/** Lỗi tạm thời của gateway (service trên Render đang khởi động lại / quá tải) — đáng thử lại. */
const TRANSIENT_STATUS = new Set([502, 503, 504]);
/** Chờ trước mỗi lần thử lại lúc build: tối đa 3 lần gọi, chờ tổng 15 giây. */
const BUILD_RETRY_DELAYS_MS = [5_000, 10_000];

/**
 * GET dữ liệu công khai (catalog) cho trang SSG/ISR: KHÔNG đọc cookie nên không làm trang thành dynamic,
 * và cho phép cache theo `revalidate` (giây).
 * Lúc `next build`, một lỗi 502/503/504 làm hỏng cả lần deploy, nên thử lại vài lần. Khi chạy thật thì không
 * thử lại: ISR giữ trang cũ khi lỗi, còn trang SSR không nên bắt người dùng chờ thêm.
 */
export async function apiFetchPublic<T>(path: string, revalidate = 60): Promise<T> {
  const delays = process.env.NEXT_PHASE === "phase-production-build" ? BUILD_RETRY_DELAYS_MS : [];
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetchPublicOnce<T>(path, revalidate);
    } catch (err) {
      const delay = delays[attempt];
      if (delay === undefined || !(err instanceof ApiError && TRANSIENT_STATUS.has(err.status))) throw err;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

async function fetchPublicOnce<T>(path: string, revalidate: number): Promise<T> {
  let res: Response;
  try {
    res = await fetch(new URL(path, apiBaseUrl()), {
      headers: { Accept: "application/json" },
      next: { revalidate },
    });
  } catch {
    throw new ApiError(503, "Không kết nối được máy chủ, vui lòng thử lại sau");
  }
  const body: unknown = await res.json().catch(() => undefined);
  if (!res.ok) {
    if (isErrorBody(body)) {
      const message = Array.isArray(body.message) ? (body.message[0] ?? "Dữ liệu không hợp lệ") : body.message;
      throw new ApiError(res.status, message, body.code);
    }
    throw new ApiError(res.status, "Máy chủ gặp lỗi, vui lòng thử lại sau");
  }
  return body as T;
}

/**
 * Gọi backend với body multipart (upload file). Không đặt Content-Type để fetch tự ghi boundary.
 * Ví dụ: `POST /api/admin/products/:id/images` với field `file` (design/admin 03 §2.3).
 */
export async function apiFetchForm<T>(path: string, form: FormData, method: "POST" | "PUT" = "POST"): Promise<T> {
  return send<T>(path, method, form);
}

async function send<T>(
  path: string,
  method: Method,
  payload: BodyInit | undefined,
  contentType?: string,
  extraHeaders?: Record<string, string>,
): Promise<T> {
  const store = await cookies();
  const cookieHeader = FORWARDED_COOKIES.flatMap((name) => {
    const value = store.get(name)?.value;
    return value ? [`${name}=${value}`] : [];
  }).join("; ");
  const ipHeaders = clientIpHeaders(await headers());

  let res: Response;
  try {
    res = await fetch(new URL(path, apiBaseUrl()), {
      method,
      headers: {
        Accept: "application/json",
        ...extraHeaders,
        ...(contentType && { "Content-Type": contentType }),
        ...(cookieHeader && { Cookie: cookieHeader }),
        ...ipHeaders,
      },
      body: payload,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(503, "Không kết nối được máy chủ, vui lòng thử lại sau");
  }

  for (const c of forwardedCookiesFrom(res.headers)) {
    try {
      store.set(c.name, c.value, c.options);
    } catch {
      // Server Component không được ghi cookie — bỏ qua
    }
  }

  const body: unknown = await res.json().catch(() => undefined);
  if (!res.ok) {
    if (isErrorBody(body)) {
      const message = Array.isArray(body.message) ? (body.message[0] ?? "Dữ liệu không hợp lệ") : body.message;
      throw new ApiError(res.status, message, body.code);
    }
    throw new ApiError(res.status, "Máy chủ gặp lỗi, vui lòng thử lại sau");
  }
  return body as T;
}
