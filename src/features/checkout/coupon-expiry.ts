import type { Coupon } from "@/entities/coupon";
import { formatDateTime } from "@/lib/format";

/** FDD 4.2.2 — Dòng hạn dùng của mã giảm giá, dùng chung cho hộp chọn mã và phần mã đã áp dụng. */
export function couponExpiryLabel(coupon: Pick<Coupon, "valid_until">): string {
  return coupon.valid_until ? `HSD: ${formatDateTime(coupon.valid_until)}` : "Không giới hạn thời gian";
}
