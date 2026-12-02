"use client";

// Phía trình duyệt hỏi "ai đang đăng nhập" qua Route Handler /api/session (layout công khai không đọc phiên ở server
// để giữ SSG/ISR, mục 10.1). Nhiều component cùng hỏi lúc trang tải (UserMenu, chuông thông báo, SegmentPrompt…):
// gom về MỘT request đang chạy, xong thì lần hỏi sau (vd. đổi trang) gọi lại từ đầu.
import { useEffect, useState } from "react";

export type SessionResponse = { user: { id: string; full_name: string; role: "user" | "admin" } | null };
export type ClientSessionUser = SessionResponse["user"];

const SESSION_ENDPOINT = "/api/session";

let inflight: Promise<SessionResponse> | null = null;

/** Hỏi phiên; các lời gọi trùng lúc dùng chung một request. */
export function fetchSession(): Promise<SessionResponse> {
  inflight ??= fetch(SESSION_ENDPOINT, { cache: "no-store" })
    .then((res) => res.json() as Promise<SessionResponse>)
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/**
 * `undefined` khi chưa biết (đang hỏi hoặc lỗi mạng), `null` khi là khách, còn lại là người đang đăng nhập.
 * Đổi `refreshKey` (vd. pathname) thì hỏi lại.
 */
export function useSessionUser(refreshKey?: unknown): ClientSessionUser | undefined {
  const [user, setUser] = useState<ClientSessionUser | undefined>(undefined);

  useEffect(() => {
    let active = true;
    fetchSession()
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        // Lỗi mạng: giữ trạng thái hiện tại
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  return user;
}
