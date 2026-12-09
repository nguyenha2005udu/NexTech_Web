import { makeCartItem, makeProduct } from "@/lib/test-utils";
import { cartKey, keepSelection, planMerge, planPush, toCartItems, toLines } from "./cart.sync";
import { MAX_QUANTITY_PER_ITEM } from "./model/cartSlice";

const line = (productId: string, quantity: number, itemId = `i-${productId}`) => ({ itemId, productId, quantity });

describe("planMerge — gộp giỏ của khách vào giỏ server", () => {
  it("thêm sản phẩm server chưa có", () => {
    expect(planMerge([], [{ productId: "a", quantity: 2 }])).toEqual([{ type: "add", productId: "a", quantity: 2 }]);
  });

  it("sản phẩm có ở cả hai: lấy số lượng lớn hơn, không cộng dồn", () => {
    expect(planMerge([line("a", 1)], [{ productId: "a", quantity: 3 }])).toEqual([
      { type: "update", itemId: "i-a", quantity: 3 },
    ]);
    expect(planMerge([line("a", 5)], [{ productId: "a", quantity: 3 }])).toEqual([]);
  });

  it("gộp lại lần nữa với cùng giỏ thì không làm gì (không nhân số lượng)", () => {
    expect(planMerge([line("a", 2), line("b", 1)], [{ productId: "a", quantity: 2 }])).toEqual([]);
  });

  it("không xoá dòng chỉ có trên server", () => {
    expect(planMerge([line("server-only", 1)], [])).toEqual([]);
  });
});

describe("planPush — đưa giỏ server về đúng giỏ trên máy", () => {
  it("thêm dòng mới, sửa số lượng khác, xoá dòng máy đã bỏ", () => {
    const ops = planPush(
      [line("keep", 1), line("change", 1), line("gone", 4)],
      [
        { productId: "keep", quantity: 1 },
        { productId: "change", quantity: 3 },
        { productId: "new", quantity: 2 },
      ],
    );
    expect(ops).toEqual([
      { type: "update", itemId: "i-change", quantity: 3 },
      { type: "add", productId: "new", quantity: 2 },
      { type: "remove", itemId: "i-gone" },
    ]);
  });

  it("giảm số lượng cũng đẩy lên (khác planMerge)", () => {
    expect(planPush([line("a", 5)], [{ productId: "a", quantity: 1 }])).toEqual([
      { type: "update", itemId: "i-a", quantity: 1 },
    ]);
  });

  it("giỏ trên máy trống → xoá hết trên server", () => {
    expect(planPush([line("a", 1), line("b", 2)], [])).toEqual([
      { type: "remove", itemId: "i-a" },
      { type: "remove", itemId: "i-b" },
    ]);
  });
});

describe("toCartItems — dựng dòng giỏ từ giỏ server + catalog", () => {
  it("lấy tên, giá, ảnh hiện tại từ catalog và chọn sẵn để đặt hàng", () => {
    const product = makeProduct({
      id: "a",
      price: 200,
      stockQuantity: 5,
      images: [{ src: "/a.webp", alt: "A" }],
    });
    expect(toCartItems([line("a", 2)], [product])).toEqual([
      {
        productId: "a",
        slug: product.slug,
        name: product.name,
        summary: product.summary,
        imageSrc: "/a.webp",
        price: 200,
        quantity: 2,
        maxQuantity: 5,
        selected: true,
      },
    ]);
  });

  it("bỏ sản phẩm không còn ở catalog", () => {
    expect(toCartItems([line("gone", 1)], [])).toEqual([]);
  });

  it("kẹp số lượng theo tồn kho và giới hạn mỗi dòng", () => {
    const [few, many] = toCartItems(
      [line("few", 9), line("many", 99)],
      [makeProduct({ id: "few", stockQuantity: 3 }), makeProduct({ id: "many" })],
    );
    expect(few?.quantity).toBe(3);
    expect(many?.quantity).toBe(MAX_QUANTITY_PER_ITEM);
  });

  it.each([
    ["hết hàng", { inStock: false }],
    ["tồn kho bằng 0", { stockQuantity: 0 }],
  ])("%s: giữ dòng nhưng đánh dấu không mua được và bỏ chọn", (_label, override) => {
    const [item] = toCartItems([line("a", 1)], [makeProduct({ id: "a", ...override })]);
    expect(item).toMatchObject({ unavailable: true, selected: false });
  });
});

describe("keepSelection", () => {
  it("giữ dòng người dùng đã bỏ chọn trên máy; dòng mới thì chọn sẵn", () => {
    const next = [makeCartItem({ productId: "a" }), makeCartItem({ productId: "b" })];
    const result = keepSelection(next, [makeCartItem({ productId: "a", selected: false })]);
    expect(result.map((i) => [i.productId, i.selected])).toEqual([
      ["a", false],
      ["b", true],
    ]);
  });

  it("dòng không mua được luôn bỏ chọn", () => {
    const next = [makeCartItem({ productId: "a", unavailable: true, selected: false })];
    expect(keepSelection(next, [makeCartItem({ productId: "a", selected: true })])[0]?.selected).toBe(false);
  });
});

describe("cartKey", () => {
  it("không phụ thuộc thứ tự dòng, phân biệt số lượng", () => {
    const a = makeCartItem({ productId: "a", quantity: 1 });
    const b = makeCartItem({ productId: "b", quantity: 2 });
    expect(cartKey(toLines([a, b]))).toBe(cartKey(toLines([b, a])));
    expect(cartKey(toLines([a]))).not.toBe(cartKey(toLines([{ ...a, quantity: 2 }])));
  });
});
