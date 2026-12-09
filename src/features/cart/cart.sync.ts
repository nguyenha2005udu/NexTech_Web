// FDD 4.1 — Đồng bộ giỏ trên máy với giỏ server khi đã đăng nhập (giả định kỹ thuật #2). Chỉ có hàm thuần: tính ra
// các thao tác cần gọi lên `/api/cart` và dựng lại dòng giỏ từ catalog. Gọi backend ở actions.ts.
import type { ServerCartLine } from "@/entities/cart";
import type { Product } from "@/entities/product";
import { maxQuantityFor, type CartItem } from "./model/cartSlice";

/** Một dòng giỏ gửi từ máy lên: chỉ sản phẩm và số lượng, giá luôn lấy lại ở server. */
export interface CartLineInput {
  productId: string;
  quantity: number;
}

export type CartSyncOp =
  | { type: "add"; productId: string; quantity: number }
  | { type: "update"; itemId: string; quantity: number }
  | { type: "remove"; itemId: string };

/**
 * Gộp giỏ trên máy (giỏ của khách) vào giỏ server: lấy hợp của hai giỏ, sản phẩm có ở cả hai thì lấy số lượng lớn hơn
 * thay vì cộng, để gộp lại nhiều lần vẫn không nhân số lượng. Không xoá dòng nào trên server.
 */
export function planMerge(server: readonly ServerCartLine[], local: readonly CartLineInput[]): CartSyncOp[] {
  const byProduct = new Map(server.map((line) => [line.productId, line]));
  const ops: CartSyncOp[] = [];
  for (const item of local) {
    const line = byProduct.get(item.productId);
    if (!line)
      ops.push({
        type: "add",
        productId: item.productId,
        quantity: item.quantity,
      });
    else if (item.quantity > line.quantity)
      ops.push({
        type: "update",
        itemId: line.itemId,
        quantity: item.quantity,
      });
  }
  return ops;
}

/** Đưa giỏ server về đúng giỏ trên máy: thêm dòng mới, sửa số lượng khác, xoá dòng máy đã bỏ. */
export function planPush(server: readonly ServerCartLine[], local: readonly CartLineInput[]): CartSyncOp[] {
  const byProduct = new Map(server.map((line) => [line.productId, line]));
  const kept = new Set(local.map((item) => item.productId));
  const ops: CartSyncOp[] = [];
  for (const item of local) {
    const line = byProduct.get(item.productId);
    if (!line)
      ops.push({
        type: "add",
        productId: item.productId,
        quantity: item.quantity,
      });
    else if (item.quantity !== line.quantity)
      ops.push({
        type: "update",
        itemId: line.itemId,
        quantity: item.quantity,
      });
  }
  for (const line of server) if (!kept.has(line.productId)) ops.push({ type: "remove", itemId: line.itemId });
  return ops;
}

/**
 * Dựng dòng giỏ từ giỏ server và dữ liệu catalog hiện tại. Sản phẩm không còn ở catalog thì bỏ; hết hàng thì giữ nhưng
 * đánh dấu `unavailable` và bỏ chọn (như `syncItems`). Số lượng kẹp theo tồn kho và giới hạn mỗi dòng.
 */
export function toCartItems(lines: readonly ServerCartLine[], products: readonly Product[]): CartItem[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  const items: CartItem[] = [];
  for (const line of lines) {
    const product = byId.get(line.productId);
    if (!product) continue;
    const maxQuantity = maxQuantityFor(product.stockQuantity);
    const unavailable = !product.inStock || product.stockQuantity === 0;
    items.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      summary: product.summary,
      imageSrc: product.images[0]?.src,
      price: product.price,
      quantity: Math.min(Math.max(Math.trunc(line.quantity), 1), maxQuantity),
      maxQuantity,
      selected: !unavailable,
      ...(unavailable && { unavailable: true }),
    });
  }
  return items;
}

/** Giữ lựa chọn "đặt hàng" người dùng đã tick trên máy cho những sản phẩm vẫn còn trong giỏ mới. */
export function keepSelection(next: readonly CartItem[], previous: readonly CartItem[]): CartItem[] {
  const selected = new Map(previous.map((item) => [item.productId, item.selected]));
  return next.map((item) => {
    const was = selected.get(item.productId);
    return was === undefined || item.unavailable ? item : { ...item, selected: was };
  });
}

/** Rút giỏ về dạng gửi lên server. */
export const toLines = (items: readonly CartItem[]): CartLineInput[] =>
  items.map((item) => ({ productId: item.productId, quantity: item.quantity }));

/** Khoá so sánh hai giỏ theo sản phẩm + số lượng (không phụ thuộc thứ tự). */
export const cartKey = (items: readonly CartLineInput[]): string =>
  items
    .map((item) => `${item.productId}:${item.quantity}`)
    .sort()
    .join(",");
