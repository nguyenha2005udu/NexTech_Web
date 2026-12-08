"use server";

// FDD 5.2.5 — Huỷ đơn + xác nhận đã nhận hàng (sổ B47). Server Action là endpoint công khai nên đủ lớp bảo vệ (mục 10.3):
// requirePermission("order:own") → zod → lấy đơn CỦA CHÍNH người dùng → canCancel → huỷ → revalidate.
import { revalidatePath } from "next/cache";
import { routes } from "@/config/routes";
import { orderService } from "@/entities/order/service";
import { failed, invalid } from "@/lib/action-result";
import { requirePermission } from "@/lib/auth/guards";
import type { ActionResult } from "@/types/action";
import { canCancel, canConfirmReceived } from "./order.rules";
import { cancelOrderSchema, confirmReceivedSchema } from "./schemas";

export async function cancelOrder(input: unknown): Promise<ActionResult<{ orderId: string }>> {
  await requirePermission("order:own");
  const parsed = cancelOrderSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const order = await orderService.getMine(parsed.data.orderId);
  if (!order) return { ok: false, message: "Không tìm thấy đơn hàng" };
  if (!canCancel(order)) return { ok: false, message: "Đơn hàng này không còn huỷ được" };

  try {
    await orderService.cancel(order.id);
  } catch (err) {
    return failed(err);
  }
  revalidatePath(routes.orderLookup);
  revalidatePath(routes.orderDetail(order.id));
  return { ok: true, data: { orderId: order.id } };
}

/**
 * Xác nhận đã nhận hàng (backend sổ B47): đơn `shipped` → `completed`. Cùng 4 lớp như huỷ đơn: quyền → zod → đơn của
 * chính người dùng → `canConfirmReceived` → gọi backend (backend kiểm lại, 400 `NT-ORD-1007` nếu admin vừa xác nhận thay).
 */
export async function confirmReceived(input: unknown): Promise<ActionResult<{ orderId: string }>> {
  await requirePermission("order:own");
  const parsed = confirmReceivedSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const order = await orderService.getMine(parsed.data.orderId);
  if (!order) return { ok: false, message: "Không tìm thấy đơn hàng" };
  if (!canConfirmReceived(order)) return { ok: false, message: "Đơn hàng này không ở trạng thái đang giao" };

  try {
    await orderService.confirmReceived(order.id);
  } catch (err) {
    return failed(err);
  }
  revalidatePath(routes.orderLookup);
  revalidatePath(routes.orderDetail(order.id));
  return { ok: true, data: { orderId: order.id } };
}
