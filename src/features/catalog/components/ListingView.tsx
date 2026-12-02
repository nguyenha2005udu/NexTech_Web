import { Suspense, type ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "@/components/ui/Breadcrumbs";
import type { FilterFacets, Product } from "@/entities/product";
import { FilterPanel } from "./FilterPanel";
import { ListingToolbar } from "./ListingToolbar";
import styles from "./Listing.module.css";

type Props = {
  crumbs: Crumb[];
  title: string;
  description?: string;
  /** Tổng số sản phẩm khớp, hiện cạnh tiêu đề: "Sản phẩm (161)" */
  count?: number;
  /** Trang lọc ở client (danh mục): toàn bộ sản phẩm để số cạnh tiêu đề đếm theo bộ lọc đang chọn. */
  filterableProducts?: Product[];
  facets: FilterFacets;
  children: ReactNode;
};

/** Khung trang danh sách kiểu AI-SHOPPING-ASSISTANT: breadcrumb, bộ lọc trái, tiêu đề + sắp xếp + kết quả. */
export function ListingView({ crumbs, title, description, count, filterableProducts, facets, children }: Props) {
  return (
    <main className={styles.page}>
      <Breadcrumbs items={crumbs} />
      <div className={styles.layout}>
        <Suspense fallback={<aside className={styles.sidebar} aria-busy="true" />}>
          <FilterPanel facets={facets} />
        </Suspense>
        <div className={styles.results}>
          <Suspense fallback={<div className={styles.toolbar} />}>
            <ListingToolbar title={title} count={count} description={description} products={filterableProducts} />
          </Suspense>
          {children}
        </div>
      </div>
    </main>
  );
}
