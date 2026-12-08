// FDD 5.2.5 — Điều kiện huỷ đơn / xác nhận đã nhận hàng. Logic thuần, dùng ở UI (ẩn/hiện nút) và Server Action (kiểm thật).
import type { MyOrderSummary, OrderStatus } from "@/entities/order";

/** Người mua chỉ huỷ được khi đơn còn chờ xử lý và chưa thu tiền (đã thanh toán hoặc đang giao thì liên hệ cửa hàng). */
export function canCancel(order: Pick<MyOrderSummary, "status" | "payment_status">): boolean {
  return order.status === "pending" && order.payment_status !== "success";
}

/** Người mua xác nhận "Đã nhận hàng" chỉ khi đơn đang giao (`shipped` → `completed`, backend sổ B47). */
export function canConfirmReceived(order: Pick<MyOrderSummary, "status">): boolean {
  return order.status === "shipped";
}

/** Tab lọc ở danh sách đơn (Figma 04.05, thêm "Đã nhận hàng" theo sổ B47) — "Tất cả" là `undefined`. */
export const ORDER_FILTER_STATUSES = [
  "pending",
  "paid",
  "shipped",
  "completed",
  "cancelled",
] as const satisfies readonly OrderStatus[];

export type OrderFilterStatus = (typeof ORDER_FILTER_STATUSES)[number];

/** `?status=` từ URL → trạng thái hợp lệ, giá trị lạ bị bỏ (về "Tất cả"). */
export function parseStatusFilter(raw: string | string[] | undefined): OrderFilterStatus | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return ORDER_FILTER_STATUSES.find((s) => s === value);
}
