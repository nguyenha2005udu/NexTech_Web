"use client";

// FDD 4.1 → 4.2 — Trang giỏ (CSR) cần biết khách hay người dùng để báo "cần đăng nhập để đặt hàng"
// (Figma 03.03). Hỏi Route Handler /api/session sau khi mount, dùng chung request với header: trang vẫn tĩnh.
import { useSessionUser } from "@/lib/auth/session-client";

/** `null` khi chưa biết (đang hỏi hoặc lỗi mạng), `true`/`false` khi đã có câu trả lời. */
export function useSignedIn(): boolean | null {
  const user = useSessionUser();
  return user === undefined ? null : user !== null;
}
