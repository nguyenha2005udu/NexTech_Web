/** Một dòng trong giỏ hàng trên server (order-service). Tên, giá, ảnh lấy từ catalog như giỏ của khách. */
export interface ServerCartLine {
  /** id dòng giỏ, dùng cho PUT/DELETE `/api/cart/items/:id` */
  itemId: string;
  productId: string;
  quantity: number;
}
