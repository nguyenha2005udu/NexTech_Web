// FDD 1.2.1 — Popup hỏi nhóm khách (SegmentPrompt) cần biết người dùng đã chọn `user_segment` chưa.
// Popup nằm ở layout công khai nên hỏi qua route này sau khi trang tải, giữ SSG/ISR (mục 10.1). Khách → 401.
import { NextResponse } from "next/server";
import { userService } from "@/entities/user/service";
import { getSessionUser } from "@/lib/auth/session";
import { can } from "@/lib/permissions";

export type SegmentResponse = { segment: string | null };

export async function GET() {
  const user = await getSessionUser();
  if (!user || !can(user.role, "profile:manage")) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  const profile = await userService.getShopping();
  const body: SegmentResponse = { segment: profile.user_segment };
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}
