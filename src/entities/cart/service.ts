import "server-only";
import { apiFetch } from "@/lib/api/http";
import type { ServerCartLine } from "./types";

// FDD 4.1 — Giỏ hàng trên server (`/api/cart` của order-service) của CHÍNH người đang đăng nhập: gateway gắn danh tính
// từ cookie phiên, web không gửi userId (mục 10.3 lớp 4). Backend trả thêm tên/giá/ảnh nhưng web chỉ giữ id và số lượng.

interface RawCart {
  id: string;
  items: Array<{ id: string; product: { id: string }; quantity: number }>;
}

const enc = encodeURIComponent;

export const cartService = {
  /** Giỏ của mình (backend tự tạo giỏ rỗng nếu chưa có). */
  async getMine(): Promise<ServerCartLine[]> {
    const raw = await apiFetch<RawCart>("/api/cart");
    return raw.items.map((i) => ({
      itemId: i.id,
      productId: i.product.id,
      quantity: i.quantity,
    }));
  },

  /** Thêm sản phẩm. Lưu ý: sản phẩm đã có trong giỏ thì backend CỘNG DỒN số lượng. */
  async addItem(productId: string, quantity: number): Promise<void> {
    await apiFetch("/api/cart/items", {
      method: "POST",
      body: { product_id: productId, quantity },
    });
  },

  /** Đặt lại số lượng của một dòng. */
  async updateItem(itemId: string, quantity: number): Promise<void> {
    await apiFetch(`/api/cart/items/${enc(itemId)}`, {
      method: "PUT",
      body: { quantity },
    });
  },

  async removeItem(itemId: string): Promise<void> {
    await apiFetch(`/api/cart/items/${enc(itemId)}`, { method: "DELETE" });
  },
};
