import { makeProduct } from "@/lib/test-utils";
import type { Product } from "@/entities/product";
import { copyFor, groupByBudget, lowestPrice, pickParts, pickShelves, topBrands, type HomeShelf } from "./home.rules";

const withImage = (override: Partial<Product> = {}) =>
  makeProduct({ images: [{ src: "/images/products/monitor.svg", alt: "" }], ...override });

const shelf = (name: string, products: Product[]): HomeShelf => ({
  category: { id: name, slug: name, name, icon: "device" },
  products,
});

const many = (count: number, override: Partial<Product> = {}) => Array.from({ length: count }, () => withImage(override));

describe("pickShelves", () => {
  it("xếp kệ nhiều hàng trước và bỏ kệ không đủ hàng", () => {
    const result = pickShelves([shelf("Loa", many(5)), shelf("Laptop", many(8)), shelf("Linh kiện", many(1))]);
    expect(result.map((s) => s.category.name)).toEqual(["Laptop", "Loa"]);
  });

  it("không tính sản phẩm chưa có ảnh", () => {
    expect(pickShelves([shelf("Tai nghe", [...many(4), makeProduct({ images: [] })])])).toEqual([]);
  });
});

describe("pickParts", () => {
  it("lấy kệ linh kiện dù chỉ có một món", () => {
    expect(pickParts([shelf("Laptop", many(8)), shelf("Linh kiện", many(1))])?.category.name).toBe("Linh kiện");
  });

  it("linh kiện chưa có món nào có ảnh thì không có kệ", () => {
    expect(pickParts([shelf("Laptop", many(8)), shelf("Linh kiện", [makeProduct({ images: [] })])])).toBeUndefined();
  });
});

describe("lowestPrice", () => {
  it("trả giá thấp nhất", () => {
    expect(lowestPrice([withImage({ price: 300 }), withImage({ price: 100 })])).toBe(100);
  });

  it("không có sản phẩm thì không có giá", () => {
    expect(lowestPrice([])).toBeNull();
  });
});

describe("groupByBudget", () => {
  it("lấy xoay vòng qua các kệ và dẫn tới trang tìm kiếm đúng khoảng giá", () => {
    const phones = many(4, { price: 7_000_000, brand: "phone" });
    const tablets = many(4, { price: 8_000_000, brand: "tablet" });
    const [group, ...rest] = groupByBudget([shelf("Điện thoại", phones), shelf("Máy tính bảng", tablets)]);
    expect(rest).toEqual([]);
    expect(group?.title).toBe("Từ 5 đến 10 triệu");
    expect(group?.href).toBe("/search?min=5000000&max=10000000");
    expect(group?.products.map((p) => p.brand)).toEqual(["phone", "tablet", "phone", "tablet"]);
  });

  it("bỏ tầm giá không đủ món", () => {
    expect(groupByBudget([shelf("Laptop", many(3, { price: 25_000_000 }))])).toEqual([]);
  });

  it("không có kệ nào thì không có nhóm", () => {
    expect(groupByBudget([])).toEqual([]);
  });
});

describe("copyFor", () => {
  it("danh mục lạ dùng câu chung", () => {
    expect(copyFor("Laptop").shelf).toBe("Laptop đi học, đi làm");
    expect(copyFor("Máy in")).toEqual({ shout: "Hàng chính hãng", note: "Bảo hành toàn quốc", shelf: "Máy in chính hãng" });
  });
});

describe("topBrands", () => {
  it("hãng nhiều mẫu đứng trước, bỏ sản phẩm không ghi hãng", () => {
    const products = [...many(1, { brand: "Dell" }), ...many(3, { brand: "ASUS" }), ...many(2, { brand: "MSI" }), ...many(4, { brand: "" })];
    expect(topBrands(products, 2)).toEqual(["ASUS", "MSI"]);
  });
});
