"use server";

// FDD 4.1.2 — Đối chiếu giỏ với giá/tồn kho hiện tại. Dữ liệu catalog công khai nên không cần phiên, nhưng đầu vào
// vẫn qua zod (Server Action là endpoint công khai, mục 10.3). Kết quả chỉ để HIỂN THỊ — placeOrder tính lại giá.
import { z } from "zod";
import { cartService } from "@/entities/cart/service";
import { productService } from "@/entities/product/service";
import { failed } from "@/lib/action-result";
import { getSessionUser } from "@/lib/auth/session";
import { can } from "@/lib/permissions";
import type { ActionFailure, ActionResult } from "@/types/action";
import { planMerge, planPush, toCartItems, type CartSyncOp } from "./cart.sync";
import { MAX_QUANTITY_PER_ITEM, type CartItem, type CartSnapshot } from "./model/cartSlice";

const schema = z.object({ productIds: z.array(z.string().min(1).max(64)).max(50) });

export async function getCartSnapshots(input: unknown): Promise<ActionResult<CartSnapshot[]>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Dữ liệu giỏ hàng không hợp lệ" };
  if (!parsed.data.productIds.length) return { ok: true, data: [] };

  const products = await productService.getManyByIds(parsed.data.productIds);
  return {
    ok: true,
    data: products.map((p) => ({
      productId: p.id,
      price: p.price,
      stockQuantity: p.stockQuantity,
      available: p.inStock && (p.stockQuantity === undefined || p.stockQuantity > 0),
    })),
  };
}

// FDD 4.1 — Giỏ server khi đã đăng nhập. Server Action là endpoint công khai (mục 10.3): phiên + can("cart:manage")
// → zod → gọi backend. Giỏ server gắn theo phiên ở gateway nên web không gửi userId.

const linesSchema = z
  .array(
    z.object({
      productId: z.string().min(1).max(64),
      quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_ITEM),
    }),
  )
  .max(50)
  .refine((items) => new Set(items.map((i) => i.productId)).size === items.length, "Giỏ hàng có sản phẩm bị trùng");

const loadSchema = z.object({
  mode: z.enum(["merge", "replace"]),
  items: linesSchema,
});
const saveSchema = z.object({ items: linesSchema });

const NOT_SIGNED_IN: ActionFailure = {
  ok: false,
  message: "Cần đăng nhập để lưu giỏ hàng",
};
const INVALID: ActionFailure = {
  ok: false,
  message: "Dữ liệu giỏ hàng không hợp lệ",
};

async function signedInCanManageCart(): Promise<boolean> {
  const user = await getSessionUser();
  return user !== null && can(user.role, "cart:manage");
}

/**
 * Chạy song song các thao tác. Một dòng lỗi (vd. backend báo hết hàng) không chặn các dòng khác; giỏ trả về luôn đọc
 * lại từ server nên phản ánh đúng những gì đã lưu.
 */
async function apply(ops: readonly CartSyncOp[]): Promise<void> {
  await Promise.allSettled(
    ops.map((op) => {
      if (op.type === "add") return cartService.addItem(op.productId, op.quantity);
      if (op.type === "update") return cartService.updateItem(op.itemId, op.quantity);
      return cartService.removeItem(op.itemId);
    }),
  );
}

/**
 * Lần đầu thấy phiên đăng nhập trên máy: `merge` gộp giỏ trên máy (giỏ của khách) vào giỏ server, `replace` bỏ bản
 * trên máy và lấy giỏ server (bản trên máy đã là bản sao, hoặc là giỏ của người khác). Trả về giỏ server sau đó.
 */
export async function loadServerCart(input: unknown): Promise<ActionResult<CartItem[]>> {
  if (!(await signedInCanManageCart())) return NOT_SIGNED_IN;
  const parsed = loadSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  try {
    if (parsed.data.mode === "merge" && parsed.data.items.length) {
      await apply(planMerge(await cartService.getMine(), parsed.data.items));
    }
    const lines = await cartService.getMine();
    const products = lines.length ? await productService.getManyByIds(lines.map((l) => l.productId)) : [];
    return { ok: true, data: toCartItems(lines, products) };
  } catch (err) {
    return failed(err);
  }
}

/** Sau khi đã nạp giỏ server: đưa mọi thay đổi trên máy (thêm, sửa số lượng, xoá) lên giỏ server. */
export async function saveServerCart(input: unknown): Promise<ActionResult> {
  if (!(await signedInCanManageCart())) return NOT_SIGNED_IN;
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  try {
    await apply(planPush(await cartService.getMine(), parsed.data.items));
    return { ok: true };
  } catch (err) {
    return failed(err);
  }
}
