/** @jest-environment node */
import { cartService } from "@/entities/cart/service";
import { productService } from "@/entities/product/service";
import { ApiError } from "@/lib/api/http";
import { getSessionUser, type SessionUser } from "@/lib/auth/session";
import { makeProduct } from "@/lib/test-utils";
import { getCartSnapshots, loadServerCart, saveServerCart } from "./actions";

jest.mock("@/entities/product/service", () => ({ productService: { getManyByIds: jest.fn() } }));
jest.mock("@/entities/cart/service", () => ({
  cartService: {
    getMine: jest.fn(),
    addItem: jest.fn(),
    updateItem: jest.fn(),
    removeItem: jest.fn(),
  },
}));
jest.mock("@/lib/auth/session", () => ({ getSessionUser: jest.fn() }));
jest.mock("@/lib/api/http", () => {
  class ApiError extends Error {
    constructor(
      readonly status: number,
      message: string,
      readonly code?: string,
    ) {
      super(message);
    }
  }
  return { ApiError };
});
const mockProducts = jest.mocked(productService.getManyByIds);
const mockSession = jest.mocked(getSessionUser);
const cart = jest.mocked(cartService);

afterEach(() => jest.clearAllMocks());

describe("getCartSnapshots", () => {
  it("trả giá và tồn kho hiện tại của sản phẩm", async () => {
    mockProducts.mockResolvedValue([makeProduct({ id: "p-a", price: 100, stockQuantity: 3 })]);
    expect(await getCartSnapshots({ productIds: ["p-a"] })).toEqual({
      ok: true,
      data: [{ productId: "p-a", price: 100, stockQuantity: 3, available: true }],
    });
  });

  it.each([
    ["hết hàng", { inStock: false }],
    ["tồn kho bằng 0", { stockQuantity: 0 }],
  ])("đánh dấu không còn bán khi %s", async (_label, override) => {
    mockProducts.mockResolvedValue([makeProduct({ id: "p-a", ...override })]);
    const result = await getCartSnapshots({ productIds: ["p-a"] });
    expect(result).toMatchObject({ ok: true, data: [{ available: false }] });
  });

  it("giỏ rỗng không gọi service", async () => {
    expect(await getCartSnapshots({ productIds: [] })).toEqual({ ok: true, data: [] });
    expect(mockProducts).not.toHaveBeenCalled();
  });

  it.each([{}, { productIds: "p-a" }, { productIds: Array.from({ length: 51 }, (_, i) => `p-${i}`) }])(
    "từ chối đầu vào sai %#",
    async (input) => {
      expect(await getCartSnapshots(input)).toMatchObject({ ok: false });
      expect(mockProducts).not.toHaveBeenCalled();
    },
  );
});

const user: SessionUser = { id: "u-1", email: "a@example.com", full_name: "A", role: "user", avatar_url: null };
const line = (productId: string, quantity: number) => ({
  itemId: `i-${productId}`,
  productId,
  quantity,
});

describe("loadServerCart", () => {
  beforeEach(() => mockSession.mockResolvedValue(user));

  it("khách (chưa đăng nhập) bị từ chối, không gọi backend", async () => {
    mockSession.mockResolvedValue(null);
    expect(await loadServerCart({ mode: "merge", items: [] })).toMatchObject({
      ok: false,
    });
    expect(cart.getMine).not.toHaveBeenCalled();
  });

  it.each([
    { mode: "xoa", items: [] },
    { mode: "merge", items: [{ productId: "a", quantity: 0 }] },
    { mode: "merge", items: [{ productId: "a", quantity: 99 }] },
    {
      mode: "merge",
      items: [
        { productId: "a", quantity: 1 },
        { productId: "a", quantity: 2 },
      ],
    },
  ])("từ chối đầu vào sai %#", async (input) => {
    expect(await loadServerCart(input)).toMatchObject({ ok: false });
    expect(cart.getMine).not.toHaveBeenCalled();
  });

  it("merge: thêm dòng của khách lên server rồi trả giỏ server dựng từ catalog", async () => {
    cart.getMine.mockResolvedValueOnce([line("a", 1)]).mockResolvedValueOnce([line("a", 1), line("b", 2)]);
    mockProducts.mockResolvedValue([makeProduct({ id: "a" }), makeProduct({ id: "b" })]);

    const result = await loadServerCart({
      mode: "merge",
      items: [{ productId: "b", quantity: 2 }],
    });

    expect(cart.addItem).toHaveBeenCalledWith("b", 2);
    expect(cart.updateItem).not.toHaveBeenCalled();
    expect(cart.removeItem).not.toHaveBeenCalled();
    expect(mockProducts).toHaveBeenCalledWith(["a", "b"]);
    expect(result).toMatchObject({
      ok: true,
      data: [
        { productId: "a", quantity: 1 },
        { productId: "b", quantity: 2 },
      ],
    });
  });

  it("merge: một dòng bị backend từ chối (hết hàng) không chặn các dòng khác", async () => {
    cart.getMine.mockResolvedValueOnce([]).mockResolvedValueOnce([line("ok", 1)]);
    cart.addItem.mockImplementation(async (productId) => {
      if (productId === "het") throw new ApiError(409, "Hết hàng");
    });
    mockProducts.mockResolvedValue([makeProduct({ id: "ok" })]);

    const result = await loadServerCart({
      mode: "merge",
      items: [
        { productId: "het", quantity: 1 },
        { productId: "ok", quantity: 1 },
      ],
    });

    expect(cart.addItem).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({ ok: true, data: [{ productId: "ok" }] });
  });

  it("replace: không đẩy giỏ trên máy lên, chỉ đọc giỏ server", async () => {
    cart.getMine.mockResolvedValue([]);
    const result = await loadServerCart({
      mode: "replace",
      items: [{ productId: "a", quantity: 1 }],
    });
    expect(cart.addItem).not.toHaveBeenCalled();
    expect(cart.getMine).toHaveBeenCalledTimes(1);
    expect(mockProducts).not.toHaveBeenCalled();
    expect(result).toEqual({ ok: true, data: [] });
  });

  it("backend lỗi → trả thông báo lỗi", async () => {
    cart.getMine.mockRejectedValue(new ApiError(503, "Dịch vụ đơn hàng đang bận"));
    expect(await loadServerCart({ mode: "replace", items: [] })).toEqual({
      ok: false,
      message: "Dịch vụ đơn hàng đang bận",
    });
  });
});

describe("saveServerCart", () => {
  beforeEach(() => mockSession.mockResolvedValue(user));

  it("khách bị từ chối", async () => {
    mockSession.mockResolvedValue(null);
    expect(await saveServerCart({ items: [] })).toMatchObject({ ok: false });
    expect(cart.getMine).not.toHaveBeenCalled();
  });

  it("đưa giỏ server về đúng giỏ trên máy: thêm, sửa, xoá", async () => {
    cart.getMine.mockResolvedValue([line("keep", 1), line("change", 1), line("gone", 1)]);
    const result = await saveServerCart({
      items: [
        { productId: "keep", quantity: 1 },
        { productId: "change", quantity: 4 },
        { productId: "new", quantity: 1 },
      ],
    });
    expect(result).toEqual({ ok: true });
    expect(cart.updateItem).toHaveBeenCalledWith("i-change", 4);
    expect(cart.addItem).toHaveBeenCalledWith("new", 1);
    expect(cart.removeItem).toHaveBeenCalledWith("i-gone");
  });

  it("từ chối đầu vào sai", async () => {
    expect(await saveServerCart({ items: "a" })).toMatchObject({ ok: false });
    expect(cart.getMine).not.toHaveBeenCalled();
  });
});
