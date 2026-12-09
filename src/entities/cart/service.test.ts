jest.mock("server-only", () => ({}));
jest.mock("@/lib/api/http", () => ({ apiFetch: jest.fn() }));

import { apiFetch } from "@/lib/api/http";
import { cartService } from "./service";

const fetchMock = apiFetch as jest.Mock;

afterEach(() => jest.resetAllMocks());

describe("cartService", () => {
  it("getMine chỉ giữ id dòng, id sản phẩm và số lượng", async () => {
    fetchMock.mockResolvedValue({
      id: "c1",
      items: [
        {
          id: "i1",
          product: { id: "p1", name: "Laptop", price: "100", image: null },
          quantity: 2,
        },
      ],
      subtotal: 200,
    });
    await expect(cartService.getMine()).resolves.toEqual([{ itemId: "i1", productId: "p1", quantity: 2 }]);
    expect(fetchMock).toHaveBeenCalledWith("/api/cart");
  });

  it("addItem gửi product_id và quantity", async () => {
    await cartService.addItem("p1", 3);
    expect(fetchMock).toHaveBeenCalledWith("/api/cart/items", {
      method: "POST",
      body: { product_id: "p1", quantity: 3 },
    });
  });

  it("updateItem đặt lại số lượng của đúng dòng", async () => {
    await cartService.updateItem("i/1", 4);
    expect(fetchMock).toHaveBeenCalledWith("/api/cart/items/i%2F1", {
      method: "PUT",
      body: { quantity: 4 },
    });
  });

  it("removeItem xoá đúng dòng", async () => {
    await cartService.removeItem("i1");
    expect(fetchMock).toHaveBeenCalledWith("/api/cart/items/i1", {
      method: "DELETE",
    });
  });
});
