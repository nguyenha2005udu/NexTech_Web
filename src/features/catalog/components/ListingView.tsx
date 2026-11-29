import { Suspense, type ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "@/components/ui/Breadcrumbs";
import { PageBack } from "@/components/ui/PageBack";
import type { FilterFacets } from "@/entities/product";
import { FilterPanel } from "./FilterPanel";
import { ListingToolbar } from "./ListingToolbar";
import styles from "./Listing.module.css";

type Props = {
  crumbs: Crumb[];
  title: string;
  description?: string;
  /** Tổng số sản phẩm khớp, hiện cạnh tiêu đề: "Sản phẩm (161)" */
  count?: number;
  facets: FilterFacets;
  children: ReactNode;
};

/** Khung trang danh sách kiểu AI-SHOPPING-ASSISTANT: nút quay lại + breadcrumb, bộ lọc trái, tiêu đề + sắp xếp + kết quả. */
export function ListingView({ crumbs, title, description, count, facets, children }: Props) {
  return (
    <main className={styles.page}>
      <PageBack>
        <Breadcrumbs items={crumbs} />
      </PageBack>
      <div className={styles.layout}>
        <Suspense fallback={<aside className={styles.sidebar} aria-busy="true" />}>
          <FilterPanel facets={facets} />
        </Suspense>
        <div className={styles.results}>
          <Suspense fallback={<div className={styles.toolbar} />}>
            <ListingToolbar title={title} count={count} description={description} />
          </Suspense>
          {children}
        </div>
      </div>
    </main>
  );
}
