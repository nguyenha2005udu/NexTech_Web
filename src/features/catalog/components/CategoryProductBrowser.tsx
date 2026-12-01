"use client";

// FDD 2.1 — Lọc/sắp xếp/phân trang sản phẩm của danh mục ở client để trang vẫn là SSG + ISR.
// Phân trang bằng ?page= như trang tìm kiếm: chỉ render (và tải ảnh) một trang 24 sản phẩm thay vì cả danh mục.
import { useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { SEARCH_PAGE_SIZE, applyProductFilters, type Product } from "@/entities/product";
import { positiveInt } from "@/lib/pagination";
import { useProductFilters } from "../hooks/useProductFilters";
import { EmptyResult } from "./EmptyResult";
import { ResultCount } from "./ResultCount";
import { ProductGrid } from "./ProductGrid";
import { SearchPager } from "./SearchPager";

export function CategoryProductBrowser({ products }: { products: Product[] }) {
  const { filters } = useProductFilters();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const visible = useMemo(() => applyProductFilters(products, filters), [products, filters]);

  if (!products.length) {
    return <EmptyResult title="Danh mục đang cập nhật" text="Sản phẩm của danh mục này sẽ sớm có mặt tại NexTech." />;
  }
  if (!visible.length) return <EmptyResult />;

  const totalPages = Math.ceil(visible.length / SEARCH_PAGE_SIZE);
  // ?page= quá số trang (link cũ, vừa lọc bớt) → hiện trang cuối
  const page = Math.min(positiveInt(searchParams.get("page"), 1), totalPages);
  const start = (page - 1) * SEARCH_PAGE_SIZE;
  const pageItems = visible.slice(start, start + SEARCH_PAGE_SIZE);

  return (
    <>
      <ProductGrid products={pageItems} columns={4} eagerCount={4} />
      <ResultCount shown={pageItems.length} total={visible.length} from={start + 1} />
      <SearchPager filters={filters} page={page} totalPages={totalPages} basePath={pathname} />
    </>
  );
}
