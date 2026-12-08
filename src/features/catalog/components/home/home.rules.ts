// FDD 2.1 — Chọn sản phẩm cho các khối trang chủ. Logic thuần, không bịa số: giá/điểm đều lấy từ dữ liệu backend.
import { routes } from "@/config/routes";
import type { Category } from "@/entities/category";
import { searchHref, type Product } from "@/entities/product";

/** Một danh mục kèm sản phẩm của nó. */
export type HomeShelf = { category: Category; products: Product[] };

export const hasImage = (p: Product) => p.images.length > 0;

/** Kệ đủ hàng để bày (chỉ tính sản phẩm có ảnh), nhiều hàng đứng trước. */
export function pickShelves(shelves: readonly HomeShelf[], minProducts = 5): HomeShelf[] {
  return shelves
    .map(({ category, products }) => ({ category, products: products.filter(hasImage) }))
    .filter((s) => s.products.length >= minProducts)
    .sort((a, b) => b.products.length - a.products.length);
}

/** Kệ linh kiện: có riêng một khối nên chỉ cần một món có ảnh là bày. */
export function pickParts(shelves: readonly HomeShelf[]): HomeShelf | undefined {
  return pickShelves(shelves, 1).find((s) => /linh kiện/i.test(s.category.name));
}

export function lowestPrice(products: readonly Product[]): number | null {
  return products.length > 0 ? Math.min(...products.map((p) => p.price)) : null;
}

/** `millions`: số tiền ghi trên banner, đơn vị triệu đồng */
export type BudgetGroup = { title: string; millions: number; href: string; products: Product[] };

const MILLION = 1_000_000;
const BUDGETS: ReadonlyArray<{ title: string; millions: number; min?: number; max?: number }> = [
  { title: "Dưới 5 triệu", millions: 5, max: 5 * MILLION },
  { title: "Từ 5 đến 10 triệu", millions: 10, min: 5 * MILLION, max: 10 * MILLION },
  { title: "Từ 10 đến 20 triệu", millions: 20, min: 10 * MILLION, max: 20 * MILLION },
  { title: "Trên 20 triệu", millions: 20, min: 20 * MILLION },
];

/**
 * Chia sản phẩm theo tầm giá, mỗi nhóm `size` món. Lấy xoay vòng qua các kệ để một nhóm không toàn một loại hàng.
 * Nhóm không đủ món thì bỏ.
 */
export function groupByBudget(shelves: readonly HomeShelf[], size = 4): BudgetGroup[] {
  return BUDGETS.flatMap(({ title, millions, min, max }) => {
    const matches = shelves.map((s) => s.products.filter((p) => p.price >= (min ?? 0) && p.price <= (max ?? Infinity)));
    const longest = Math.max(0, ...matches.map((m) => m.length));
    const products = Array.from({ length: longest }, (_, i) => matches.flatMap((m) => m[i] ?? []))
      .flat()
      .slice(0, size);
    if (products.length < size) return [];
    const href = searchHref(routes.search, { brands: [], rams: [], cpus: [], sort: "relevance", min, max }, 1);
    return [{ title, millions, href, products }];
  });
}

/** Các hãng có nhiều mẫu nhất trên kệ. */
export function topBrands(products: readonly Product[], count = 3): string[] {
  const counts = new Map<string, number>();
  for (const { brand } of products) if (brand) counts.set(brand, (counts.get(brand) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, count).map(([brand]) => brand);
}

type CategoryCopy = { shout: string; note: string; shelf?: string };

const COPY: ReadonlyArray<readonly [RegExp, CategoryCopy]> = [
  [/laptop/i, { shout: "Cân hết deadline", note: "Ngày làm bài, tối leo rank", shelf: "Laptop đi học, đi làm" }],
  [/điện thoại/i, { shout: "Lên đời thôi", note: "Máy cũ lag thì đổi", shelf: "Điện thoại xịn, lên đời thôi" }],
  [/máy tính bảng/i, { shout: "Màn to xem đã", note: "Lên lớp ghi bài, về nhà cày phim" }],
  [/đồng hồ/i, { shout: "Đeo là mê", note: "Đếm bước, đo nhịp tim cả ngày" }],
  [/tai nghe/i, { shout: "Nghe là ghiền", note: "Đeo vào khỏi nghe ai gọi" }],
  [/loa/i, { shout: "Mở là quẩy", note: "Cuối tuần rủ bạn qua nhà" }],
  [/màn hình/i, { shout: "Rộng mắt mà làm", note: "Mở hai cửa sổ khỏi chen nhau" }],
];

/** Chữ quảng cáo của danh mục; danh mục chưa có câu riêng thì dùng câu chung. */
export function copyFor(categoryName: string): Required<CategoryCopy> {
  const copy = COPY.find(([re]) => re.test(categoryName))?.[1] ?? { shout: "Hàng chính hãng", note: "Bảo hành toàn quốc" };
  return { shelf: `${categoryName} chính hãng`, ...copy };
}
