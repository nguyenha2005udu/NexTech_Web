"use client";

// FDD 2.3 — Tab Thông số / Mô tả / Đánh giá (Figma 01.05)
// Phải là Client Component: cú pháp <Tabs.List> là truy cập thuộc tính, không đi qua được ranh giới
// server → client. Khối đánh giá (Server Component) vẫn render ở server, đi vào qua prop `reviews`.
import type { ReactNode } from "react";
import { Tabs } from "@/components/ui/Tabs";
import type { ProductSpec } from "@/entities/product";
import styles from "./ProductDetail.module.css";

type Props = {
  specs: ProductSpec[];
  description?: string;
  reviewCount: number;
  /** Tóm tắt đánh giá hiện cạnh bảng thông số — do page ghép từ feature reviews */
  reviews: ReactNode;
};

export function ProductDetailTabs({ specs, description, reviewCount, reviews }: Props) {
  const specTable = specs.length ? (
    <dl className={styles.specs}>
      {specs.map((s) => (
        <div key={s.label} className={styles.specRow}>
          <dt>{s.label}</dt>
          <dd>{s.value}</dd>
        </div>
      ))}
    </dl>
  ) : (
    <p className={styles.emptyTab}>Thông số kỹ thuật đang được cập nhật.</p>
  );

  return (
    <section className={styles.tabsCard} aria-label="Thông tin chi tiết">
      <Tabs defaultValue="specs">
        <Tabs.List label="Thông tin chi tiết sản phẩm">
          <Tabs.Tab value="specs">Thông số kỹ thuật</Tabs.Tab>
          <Tabs.Tab value="description">Mô tả</Tabs.Tab>
          <Tabs.Tab value="reviews">{`Đánh giá (${reviewCount})`}</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="specs">
          <div className={styles.tabColumns}>
            {specTable}
            <div>{reviews}</div>
          </div>
        </Tabs.Panel>

        {/* forceMount: mô tả có sẵn trong HTML để công cụ tìm kiếm đọc được dù tab chưa mở */}
        <Tabs.Panel value="description" forceMount>
          {description ? (
            <p className={styles.description}>{description}</p>
          ) : (
            <p className={styles.emptyTab}>Nội dung mô tả đang được cập nhật.</p>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="reviews">{reviews}</Tabs.Panel>
      </Tabs>
    </section>
  );
}
