// FDD 2.1 — Các khối sản phẩm trang chủ: khung chiến dịch có tab, hàng sản phẩm, theo tầm giá, dải phụ kiện.
import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/icons";
import { routes } from "@/config/routes";
import type { Product } from "@/entities/product";
import type { BudgetGroup, HomeShelf } from "./home.rules";
import { Scroller } from "./Scroller";
import { ShelfCard } from "./ShelfCard";
import { ShelfTabs } from "./ShelfTabs";
import styles from "./Shelves.module.css";

const ROW_SIZE = 10;

export function ProductRow({ label, products, variant }: { label: string; products: Product[]; variant: "deal" | "plain" }) {
  return (
    <Scroller label={label} className={styles.productRow}>
      {products.slice(0, ROW_SIZE).map((p) => (
        <li key={p.id}>
          <ShelfCard product={p} variant={variant} />
        </li>
      ))}
    </Scroller>
  );
}

/** Khung đỏ "Hàng ngon khách khen": đầu khung là banner, tab đầu là sản phẩm điểm cao nhất, các tab sau theo danh mục. */
export function CampaignFrame({ featured, shelves }: { featured: Product[]; shelves: HomeShelf[] }) {
  return (
    <section id="noi-bat" className={styles.frame} aria-labelledby="featured-products">
      <div className={styles.frameHead}>
        <span className={styles.frameDrum} aria-hidden="true" />
        <h2 id="featured-products" className={styles.frameTitle}>
          Hàng ngon <span>khách khen</span>
        </h2>
        <p className={styles.frameNote}>
          Nội thành giao trong
          <b>2 giờ</b>
        </p>
      </div>
      <div className={styles.frameBody}>
        <ShelfTabs
          label="Nhóm sản phẩm nổi bật"
          className={styles.frameTabs}
          items={[
            {
              value: "featured",
              label: "Đánh giá cao",
              content: <ProductRow label="Đánh giá cao" products={featured} variant="deal" />,
            },
            ...shelves.map(({ category, products }) => ({
              value: category.id,
              label: category.name,
              content: <ProductRow label={category.name} products={products} variant="deal" />,
            })),
          ]}
        />
        <Link href={routes.search} className={styles.frameMore}>
          Xem tất cả <ArrowRightIcon />
        </Link>
      </div>
    </section>
  );
}

/** Thẻ trắng: tiêu đề lớn + một hàng sản phẩm của danh mục. */
export function ShelfSection({ id, title, shelf }: { id: string; title: string; shelf: HomeShelf }) {
  return (
    <section id={id} className={styles.panel} aria-labelledby={`${id}-title`}>
      <div className={styles.panelHead}>
        <h2 id={`${id}-title`} className={styles.heading}>
          {title}
        </h2>
        <Link href={routes.category(shelf.category.slug)} className={styles.more}>
          Xem {shelf.category.name} <ArrowRightIcon />
        </Link>
      </div>
      <ProductRow label={title} products={shelf.products} variant="plain" />
    </section>
  );
}

/** Banner đứng + các thẻ 2×2 theo tầm giá. */
export function BudgetSection({ groups }: { groups: BudgetGroup[] }) {
  const [cheapest] = groups;
  if (!cheapest) return null;
  return (
    <section id="tam-gia" aria-labelledby="budget-title">
      <h2 id="budget-title" className={styles.heading}>
        Mua theo túi tiền
      </h2>
      <div className={styles.budget}>
        <Link href={cheapest.href} className={styles.budgetBanner}>
          <span className={styles.budgetLead}>
            Cầm <b>{cheapest.millions}</b> <i>triệu</i> mua được gì?
          </span>
          <span className={styles.budgetCta}>
            Xem đồ {cheapest.title.toLowerCase()} <ArrowRightIcon />
          </span>
        </Link>
        <Scroller label="Sản phẩm theo tầm giá" className={styles.budgetRow}>
          {groups.map((g) => (
            <li key={g.title} className={styles.budgetCard}>
              <h3>
                <Link href={g.href}>{g.title}</Link>
              </h3>
              <ul className={styles.budgetGrid}>
                {g.products.map((p) => (
                  <li key={p.id}>
                    <Link href={routes.product(p.slug)}>
                      <span className={styles.budgetMedia}>
                        {p.images[0] ? <Image src={p.images[0].src} alt="" width={120} height={120} /> : null}
                      </span>
                      <span className={styles.budgetName}>{p.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </Scroller>
      </div>
    </section>
  );
}

/** Banner ngang + nút tròn chọn danh mục + thẻ ngang. */
export function AddOnSection({ shelves }: { shelves: HomeShelf[] }) {
  if (shelves.length === 0) return null;
  // Banner chỉ nêu tên và bày ảnh vài danh mục đầu: bày hết thì hàng ảnh đẩy tiêu đề ra ngoài màn hình
  const highlights = shelves.slice(0, 3);
  return (
    <section id="do-di-kem" className={styles.addOn} aria-labelledby="add-on-title">
      <div className={styles.addOnBanner}>
        <div className={styles.addOnArt} aria-hidden="true">
          {highlights.flatMap((s) => s.products.slice(0, 1)).map((p) =>
            p.images[0] ? <Image key={p.id} src={p.images[0].src} alt="" width={150} height={150} /> : null,
          )}
        </div>
        <h2 id="add-on-title">
          Có máy rồi, sắm thêm gì?
          <span>{`${highlights.map((s) => s.category.name).join(", ")} đủ cả`}</span>
        </h2>
      </div>
      <ShelfTabs
        label="Nhóm đồ đi kèm"
        className={styles.addOnTabs}
        items={shelves.map(({ category, products }) => ({
          value: category.id,
          label: category.name,
          content: (
            <ul className={styles.addOnGrid}>
              {products.slice(0, 8).map((p) => (
                <li key={p.id}>
                  <ShelfCard product={p} variant="row" />
                </li>
              ))}
            </ul>
          ),
        }))}
      />
    </section>
  );
}
