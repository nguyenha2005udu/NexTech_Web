import type { CSSProperties } from "react";
import type { Product } from "@/entities/product";
import { ProductCard } from "./ProductCard";
import styles from "./ProductCard.module.css";

/** `eagerCount`: số thẻ đầu tải ảnh ngay (hàng đầu của trang danh sách — ảnh LCP). */
type Props = { products: Product[]; columns?: 3 | 4; eagerCount?: number };

export function ProductGrid({ products, columns = 4, eagerCount = 0 }: Props) {
  return (
    <div className={styles.grid} style={{ "--cols": columns } as CSSProperties}>
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} eager={i < eagerCount} />
      ))}
    </div>
  );
}
