// FDD 2.1 + 1.2.1 — Sản phẩm gợi ý theo nhóm khách (`user_segment`) cho trang chủ. Trang chủ là ISR dùng chung cho
// mọi người nên phần cá nhân hoá lấy qua route này sau khi trang tải (mục 5, 10.1). Khách → 401.
import { NextResponse } from "next/server";
import type { Product } from "@/entities/product";
import { productService } from "@/entities/product/service";
import { USER_SEGMENT_TAGS, isUserSegment, type UserSegment } from "@/entities/user";
import { userService } from "@/entities/user/service";
import { getSessionUser } from "@/lib/auth/session";
import { can } from "@/lib/permissions";

const LIMIT = 10; // đủ một hàng sản phẩm ở trang chủ

type RecommendationsResponse = { segment: UserSegment | null; products: Product[] };

export async function GET() {
  const user = await getSessionUser();
  if (!user || !can(user.role, "profile:manage")) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  // Chưa chọn nhóm, hoặc giá trị cũ ngoài 3 mã: không gợi ý
  const { user_segment } = await userService.getShopping();
  const segment = isUserSegment(user_segment) ? user_segment : null;
  const products = segment ? await productService.listByTags(USER_SEGMENT_TAGS[segment], LIMIT) : [];
  const body: RecommendationsResponse = { segment, products };
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}
