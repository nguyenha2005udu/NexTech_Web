/**
 * @jest-environment node
 */
import { ApiError, apiFetch, apiFetchForm, apiFetchPublic } from "./http";

const cookieStore = {
  get: jest.fn((name: string) => (name === "access_token" ? { value: "at-1" } : undefined)),
  set: jest.fn(),
};
let incomingHeaders = new Headers();
jest.mock("next/headers", () => ({ cookies: async () => cookieStore, headers: async () => incomingHeaders }));

const fetchMock = jest.fn<Promise<Response>, [URL, RequestInit]>();

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

beforeAll(() => {
  process.env.API_BASE_URL = "http://gateway.test";
  global.fetch = fetchMock as unknown as typeof fetch;
});

describe("apiFetch", () => {
  it("gửi body JSON, kèm cookie phiên, trả về dữ liệu không bọc", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { id: "c-1" }));

    const data = await apiFetch<{ id: string }>("/api/admin/categories/c-1", { method: "PATCH", body: { name: "Laptop" } });

    expect(data).toEqual({ id: "c-1" });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url.toString()).toBe("http://gateway.test/api/admin/categories/c-1");
    expect(init.method).toBe("PATCH");
    expect(init.body).toBe(JSON.stringify({ name: "Laptop" }));
    expect(init.headers).toMatchObject({ "Content-Type": "application/json", Cookie: "access_token=at-1" });
  });

  it("gửi thêm header tuỳ chọn (vd. Idempotency-Key)", async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { id: "o-1" }));
    await apiFetch("/api/orders", { method: "POST", body: {}, headers: { "Idempotency-Key": "k-1" } });
    const [, init] = fetchMock.mock.calls[0]!;
    expect(init.headers).toMatchObject({ "Idempotency-Key": "k-1", "Content-Type": "application/json" });
  });

  it("chuyển IP thật của khách (CF-Connecting-IP) sang gateway", async () => {
    incomingHeaders = new Headers({ "CF-Connecting-IP": "203.0.113.7", "X-Forwarded-For": "1.2.3.4" });
    fetchMock.mockResolvedValue(jsonResponse(200, {}));
    await apiFetch("/api/auth/login", { method: "POST", body: {} });
    incomingHeaders = new Headers();
    const [, init] = fetchMock.mock.calls[0]!;
    expect(init.headers).toMatchObject({ "X-Forwarded-For": "203.0.113.7" });
  });

  it.each([["không đi qua Cloudflare", {}], ["giá trị không phải IP", { "CF-Connecting-IP": "abc, 1.1.1.1" }]])(
    "không gửi X-Forwarded-For khi %s",
    async (_name, incoming) => {
      incomingHeaders = new Headers(incoming);
      fetchMock.mockResolvedValue(jsonResponse(200, {}));
      await apiFetch("/api/auth/me");
      incomingHeaders = new Headers();
      const [, init] = fetchMock.mock.calls[0]!;
      expect(init.headers).not.toHaveProperty("X-Forwarded-For");
    },
  );

  it("không gửi Content-Type khi không có body", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, []));
    await apiFetch("/api/admin/categories");
    const [, init] = fetchMock.mock.calls[0]!;
    expect(init.method).toBe("GET");
    expect(init.headers).not.toHaveProperty("Content-Type");
  });

  it("đổi body lỗi backend thành ApiError (lấy câu đầu khi message là mảng)", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(400, { statusCode: 400, code: "NT-GEN-0001", message: ["name không được rỗng", "x"] }),
    );
    await expect(apiFetch("/api/admin/categories", { method: "POST", body: {} })).rejects.toEqual(
      new ApiError(400, "name không được rỗng", "NT-GEN-0001"),
    );
  });

  it("báo 503 khi không kết nối được gateway", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(apiFetch("/api/admin/orders")).rejects.toMatchObject({ status: 503 });
  });

  it("chuyển cookie guest_id của trợ lý AI đi và ghi lại cookie gateway trả về, bỏ cookie lạ", async () => {
    const guestId = "8f0e3c1a-0000-4000-8000-000000000001";
    const original = cookieStore.get.getMockImplementation();
    cookieStore.get.mockImplementation((name: string) => (name === "guest_id" ? { value: guestId } : undefined));
    const headers = new Headers({ "Content-Type": "application/json" });
    headers.append("Set-Cookie", `guest_id=${guestId}; Max-Age=31536000; Path=/; HttpOnly; SameSite=Lax`);
    headers.append("Set-Cookie", "tracker=x; Path=/");
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ id: "c-1" }), { status: 201, headers }));

    await apiFetch("/api/conversations", { method: "POST", body: {} });
    cookieStore.get.mockImplementation(original);

    const [, init] = fetchMock.mock.calls[0]!;
    expect(init.headers).toMatchObject({ Cookie: `guest_id=${guestId}` });
    expect(cookieStore.set).toHaveBeenCalledTimes(1);
    expect(cookieStore.set).toHaveBeenCalledWith("guest_id", guestId, expect.objectContaining({ httpOnly: true }));
  });
});

describe("apiFetchForm", () => {
  it("gửi FormData nguyên vẹn và không tự đặt Content-Type (để fetch ghi boundary)", async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { id: "img-1" }));
    const form = new FormData();
    form.set("image_url", "https://cdn.test/a.png");

    await apiFetchForm("/api/admin/products/p-1/images", form);

    const [, init] = fetchMock.mock.calls[0]!;
    expect(init.method).toBe("POST");
    expect(init.body).toBe(form);
    expect(init.headers).not.toHaveProperty("Content-Type");
  });
});

describe("apiFetchPublic", () => {
  it("không gửi cookie, truyền revalidate cho fetch và trả dữ liệu", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { items: [] }));

    const data = await apiFetchPublic<{ items: unknown[] }>("/api/products", 300);

    expect(data).toEqual({ items: [] });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url.toString()).toBe("http://gateway.test/api/products");
    expect(init.headers).not.toHaveProperty("Cookie");
    expect(init).toMatchObject({ next: { revalidate: 300 } });
    expect(cookieStore.get).not.toHaveBeenCalled();
  });

  it("đổi body lỗi backend thành ApiError", async () => {
    fetchMock.mockResolvedValue(jsonResponse(404, { statusCode: 404, code: "NT-CAT-0001", message: "Không tìm thấy" }));
    await expect(apiFetchPublic("/api/products/x")).rejects.toEqual(new ApiError(404, "Không tìm thấy", "NT-CAT-0001"));
  });

  it("body lỗi không đúng chuẩn thì dùng câu chung", async () => {
    fetchMock.mockResolvedValue(new Response("oops", { status: 500 }));
    await expect(apiFetchPublic("/api/products")).rejects.toMatchObject({ status: 500 });
  });

  it("báo 503 khi không kết nối được gateway", async () => {
    fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));
    await expect(apiFetchPublic("/api/products")).rejects.toMatchObject({ status: 503 });
  });

  it("khi chạy thật: lỗi 502 ném ra ngay, không thử lại", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 502 }));
    await expect(apiFetchPublic("/api/products")).rejects.toMatchObject({ status: 502 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  describe("lúc next build", () => {
    beforeEach(() => {
      process.env.NEXT_PHASE = "phase-production-build";
      jest.useFakeTimers();
    });
    afterEach(() => {
      delete process.env.NEXT_PHASE;
      jest.useRealTimers();
    });

    it("thử lại khi gateway trả 502 rồi trả dữ liệu khi backend đã lên", async () => {
      fetchMock
        .mockResolvedValueOnce(new Response("", { status: 502 }))
        .mockRejectedValueOnce(new Error("ECONNRESET"))
        .mockResolvedValueOnce(jsonResponse(200, { id: "p-1" }));

      const result = apiFetchPublic("/api/products/p-1");
      await jest.advanceTimersByTimeAsync(15_000);

      await expect(result).resolves.toEqual({ id: "p-1" });
      expect(fetchMock).toHaveBeenCalledTimes(3);
    });

    it("hết 3 lần vẫn lỗi thì ném lỗi cuối", async () => {
      fetchMock.mockResolvedValue(new Response("", { status: 504 }));

      const result = apiFetchPublic("/api/products");
      const assertion = expect(result).rejects.toMatchObject({ status: 504 });
      await jest.advanceTimersByTimeAsync(15_000);

      await assertion;
      expect(fetchMock).toHaveBeenCalledTimes(3);
    });

    it("lỗi không tạm thời (404) thì không thử lại", async () => {
      fetchMock.mockResolvedValue(jsonResponse(404, { statusCode: 404, message: "Không tìm thấy" }));
      await expect(apiFetchPublic("/api/products/x")).rejects.toMatchObject({ status: 404 });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });
});
