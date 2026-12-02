"use client";

// FDD 2.2 — Bộ lọc thương hiệu / khoảng giá / thông số (Figma 01.02–01.04)
// Mobile/tablet (một cột): bộ lọc nằm trên lưới nên mặc định thu gọn, bấm "Hiện bộ lọc" mới mở — tránh đẩy sản phẩm
// đầu tiên xuống gần 2 màn hình. Desktop luôn mở (CSS ẩn nút thu gọn).
import { useId, useState } from "react";
import { Button, Checkbox, InputNumber } from "antd";
import { SlidersIcon } from "@/components/ui/icons";
import type { FilterFacets } from "@/entities/product";
import { formatNumber } from "@/lib/format";
import { useProductFilters, type ListFilterKey } from "../hooks/useProductFilters";
import styles from "./Listing.module.css";

// Nhóm RAM / Bộ xử lý tạm gỡ cho tới khi API danh sách trả thông số (xem parseProductFilters).
const GROUPS: ReadonlyArray<{ key: ListFilterKey; facet: keyof FilterFacets; title: string }> = [
  { key: "brands", facet: "brands", title: "Thương hiệu" },
];

const parseNumber = (v: string | undefined) => Number((v ?? "").replace(/\D/g, ""));

export function FilterPanel({ facets }: { facets: FilterFacets }) {
  const { filters, setFilters, toggleValue, clearFilters } = useProductFilters();
  const [min, setMin] = useState<number | null>(filters.min ?? null);
  const [max, setMax] = useState<number | null>(filters.max ?? null);
  const [syncedFrom, setSyncedFrom] = useState({ min: filters.min, max: filters.max });
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const [priceError, setPriceError] = useState<string | null>(null);
  const priceErrorId = useId();

  // Đồng bộ lại ô giá khi URL đổi từ nơi khác (ví dụ bấm "Xóa lọc", bỏ chip).
  if (syncedFrom.min !== filters.min || syncedFrom.max !== filters.max) {
    setSyncedFrom({ min: filters.min, max: filters.max });
    setMin(filters.min ?? null);
    setMax(filters.max ?? null);
  }

  // Chưa lọc gì thì "Xóa lọc" không có tác dụng → ẩn đi cho đỡ nhiễu.
  const hasActiveFilter =
    filters.brands.length + filters.rams.length + filters.cpus.length > 0 ||
    filters.min !== undefined ||
    filters.max !== undefined;

  const [brandGroup, ...specGroups] = GROUPS;
  const renderGroup = (group: (typeof GROUPS)[number]) => {
    const options = facets[group.facet];
    if (!options.length) return null;
    return (
      <fieldset key={group.key} className={styles.group}>
        <legend className={styles.groupTitle}>{group.title}</legend>
        {options.map((value) => (
          <Checkbox
            key={value}
            checked={filters[group.key].includes(value)}
            onChange={() => toggleValue(group.key, value)}
            className={styles.checkbox}
          >
            {value}
          </Checkbox>
        ))}
      </fieldset>
    );
  };

  return (
    <aside id={panelId} className={styles.sidebar} aria-label="Bộ lọc sản phẩm" data-open={open}>
      <div className={styles.sidebarHeader}>
        <h2 className={styles.sidebarTitle}>Bộ lọc</h2>
        <div className={styles.sidebarActions}>
          {hasActiveFilter ? (
            <button type="button" className={styles.clear} onClick={clearFilters}>
              Xóa lọc
            </button>
          ) : null}
          <button
            type="button"
            className={`${styles.clear} ${styles.filterToggle}`}
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "Thu gọn" : "Hiện bộ lọc"}
          </button>
        </div>
      </div>

      {brandGroup ? renderGroup(brandGroup) : null}

      <form
        className={styles.group}
        onSubmit={(e) => {
          e.preventDefault();
          // Khoảng ngược (30 triệu → 10 triệu) chắc chắn ra 0 kết quả: báo ngay thay vì áp dụng
          if (min !== null && max !== null && min > max) {
            setPriceError("Giá từ phải nhỏ hơn hoặc bằng giá đến");
            return;
          }
          setPriceError(null);
          setFilters({ ...filters, min: min ?? undefined, max: max ?? undefined });
        }}
      >
        <fieldset className={styles.fieldsetReset}>
          <legend className={styles.groupTitle}>Khoảng giá</legend>
          <div className={styles.priceRow}>
            <InputNumber<number>
              aria-label="Giá từ"
              placeholder="Từ"
              min={0}
              step={500_000}
              controls={false}
              value={min}
              onChange={(v) => {
                setMin(v);
                setPriceError(null);
              }}
              status={priceError ? "error" : undefined}
              aria-invalid={priceError ? true : undefined}
              aria-describedby={priceError ? priceErrorId : undefined}
              formatter={(v) => (v ? formatNumber(Number(v)) : "")}
              parser={parseNumber}
              className={styles.priceInput}
            />
            <InputNumber<number>
              aria-label="Giá đến"
              placeholder="Đến"
              min={0}
              step={500_000}
              controls={false}
              value={max}
              onChange={(v) => {
                setMax(v);
                setPriceError(null);
              }}
              status={priceError ? "error" : undefined}
              aria-invalid={priceError ? true : undefined}
              aria-describedby={priceError ? priceErrorId : undefined}
              formatter={(v) => (v ? formatNumber(Number(v)) : "")}
              parser={parseNumber}
              className={styles.priceInput}
            />
          </div>
          {priceError ? (
            <p id={priceErrorId} role="alert" className={styles.priceError}>
              {priceError}
            </p>
          ) : null}
        </fieldset>
        <Button htmlType="submit" block icon={<SlidersIcon />} className={styles.applyButton}>
          Áp dụng
        </Button>
      </form>

      {specGroups.map(renderGroup)}
    </aside>
  );
}
