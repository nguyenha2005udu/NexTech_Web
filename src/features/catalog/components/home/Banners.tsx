// FDD 2.1 — Banner trang chủ, xen giữa các khối sản phẩm. Ảnh, giá, tên hãng, số mẫu đều lấy từ hàng đang bán.
import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/icons";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import type { Product } from "@/entities/product";
import { formatVND } from "@/lib/format";
import { copyFor, lowestPrice, topBrands, type HomeShelf } from "./home.rules";
import { Scroller } from "./Scroller";
import styles from "./Banners.module.css";

const HERO_TONES = ["red", "navy", "orange", "yellow"] as const;

function BannerImage({ product, size, className, eager }: { product?: Product; size: number; className?: string; eager?: boolean }) {
  const image = product?.images[0];
  if (!image) return null;
  return (
    <Image src={image.src} alt="" width={size} height={size} className={className} loading={eager ? "eager" : undefined} />
  );
}

const SHORTCUTS = [
  { href: routes.assistant, label: "Tư vấn chọn máy", tile: "Mua máy nào?", tone: "red" },
  { href: routes.priceAlerts, label: "Canh giá giảm", tile: "Giảm là báo", tone: "yellow" },
  { href: routes.orderLookup, label: "Tra cứu đơn hàng", tile: "Đơn tới đâu?", tone: "navy" },
] as const;

/** Hàng lối tắt ngay dưới màn mở đầu. */
export function ShortcutRow({ shelves }: { shelves: HomeShelf[] }) {
  return (
    <ul className={styles.shortcuts} aria-label="Lối tắt">
      {SHORTCUTS.map(({ href, label, tile, tone }) => (
        <li key={href}>
          <Link href={href}>
            <span className={styles.tile} data-tone={tone} aria-hidden="true">
              {tile}
            </span>
            {label}
          </Link>
        </li>
      ))}
      {shelves.slice(0, 2).map(({ category, products }) => (
        <li key={category.id}>
          <Link href={routes.category(category.slug)}>
            <span className={styles.tile}>
              <BannerImage product={products[1]} size={130} />
            </span>
            {category.name} chính hãng
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Banner đôi tự chuyển: mỗi danh mục một tấm. */
export function HeroBanners({ shelves }: { shelves: HomeShelf[] }) {
  if (shelves.length === 0) return null;
  return (
    <Scroller label="Banner danh mục" className={styles.heroRow} autoPlayMs={5000}>
      {shelves.map(({ category, products }, i) => {
        const { shout, note } = copyFor(category.name);
        return (
          <li key={category.id}>
            <Link href={routes.category(category.slug)} className={styles.hero}>
              <span className={styles.heroArt}>
                <BannerImage product={products[0]} size={210} eager={i < 2} />
                <BannerImage product={products[2]} size={150} />
              </span>
              <span className={styles.heroText} data-tone={HERO_TONES[i % HERO_TONES.length]}>
                <span className={styles.heroName}>{category.name}</span>
                <span className={styles.heroShout}>{shout}</span>
                <span className={styles.heroNote}>{note}</span>
                <span className={styles.facts}>
                  <span>
                    Giá chỉ từ <b>{formatVND(lowestPrice(products) ?? 0)}</b>
                  </span>
                  <span>
                    Đang bán <b>{products.length} mẫu</b>
                  </span>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </Scroller>
  );
}

function SmallBanner({ shelf }: { shelf: HomeShelf }) {
  const { category, products } = shelf;
  const brands = topBrands(products);
  return (
    <Link href={routes.category(category.slug)} className={styles.small}>
      <span className={styles.smallArt}>
        <span className={styles.smallName}>{category.name}</span>
        {brands.length > 0 ? <span className={styles.pill}>{brands.join(", ")}</span> : null}
        <BannerImage product={products[3]} size={170} />
      </span>
      <span className={styles.explore}>
        Xem {category.name.toLowerCase()} <ArrowRightIcon />
      </span>
    </Link>
  );
}

/** Lưới banner: tờ ghi chú đồ cần mua, tấm đứng canh giá và các tấm nhỏ theo danh mục. */
export function BannerGrid({ shelves }: { shelves: HomeShelf[] }) {
  if (shelves.length === 0) return null;
  const watched = shelves[0]?.products[1];
  return (
    <section id="goi-y" aria-labelledby="banner-grid-title">
      <h2 id="banner-grid-title" className={styles.heading}>
        Hôm nay mua gì?
      </h2>
      <div className={styles.grid}>
        <Link href={routes.search} className={styles.big}>
          <span className={styles.bigTitle}>
            Ba lô đi học
            <b>có gì?</b>
          </span>
          <span className={styles.note}>
            {shelves.slice(0, 4).map(({ category, products }) => (
              <span key={category.id} className={styles.noteLine}>
                <svg viewBox="0 0 40 40" aria-hidden="true">
                  <path d="M6 9h25v25H6z" fill="none" stroke="#1a1a2e" strokeWidth="3" />
                  <path d="M11 19l8 9L36 5" fill="none" stroke="#1b8a3a" strokeWidth="6" />
                </svg>
                <span>
                  <b>{category.name}</b>
                  từ {formatVND(lowestPrice(products) ?? 0)}
                </span>
                <BannerImage product={products[0]} size={110} />
              </span>
            ))}
          </span>
          <span className={styles.bigCta}>
            Thiếu món nào, lấy món đó <ArrowRightIcon />
          </span>
        </Link>
        <Link href={routes.priceAlerts} className={styles.tall}>
          <span className={styles.tallArt}>
            <span className={styles.smallName}>Chờ giá giảm?</span>
            <span className={styles.pill}>Đặt giá, xuống là báo</span>
            {watched ? (
              <span className={styles.ticket}>
                <BannerImage product={watched} size={170} />
                <span className={styles.ticketName}>{watched.name}</span>
                <span className={styles.ticketRow}>
                  Đang bán <b>{formatVND(watched.price)}</b>
                </span>
                <span className={styles.ticketRow}>
                  Báo tôi khi còn <i />
                </span>
              </span>
            ) : null}
          </span>
          <span className={styles.explore}>
            Đặt báo giá <ArrowRightIcon />
          </span>
        </Link>
        {shelves.slice(0, 4).map((s) => (
          <SmallBanner key={s.category.id} shelf={s} />
        ))}
      </div>
    </section>
  );
}

/** Hai banner giao hàng và bảo hành. */
export function ServiceBanners({ shelves }: { shelves: HomeShelf[] }) {
  // Lấy món cuối kệ để không trùng máy với các kệ sản phẩm ngay trên và dưới
  const [first, second, third, fourth] = shelves.map((s) => s.products.at(-1));
  return (
    <section aria-labelledby="service-title">
      <h2 id="service-title" className={styles.heading}>
        Giao hàng và bảo hành
      </h2>
      <div className={styles.services}>
        <Link href={routes.search} className={styles.service} data-tone="red">
          <span className={styles.serviceText}>
            Giao nội thành trong
            <b>2 giờ</b>
            <span className={styles.serviceLink}>Mua ngay</span>
          </span>
          <span className={styles.serviceArt}>
            <BannerImage product={first} size={260} />
            <BannerImage product={second} size={260} />
          </span>
        </Link>
        <a href={`tel:${siteConfig.hotline.replace(/\s/g, "")}`} className={styles.service} data-tone="navy">
          <span className={styles.serviceText}>
            Bảo hành toàn quốc
            <b>{siteConfig.hotline}</b>
            <span className={styles.serviceLink}>Gọi bảo hành</span>
          </span>
          <span className={styles.serviceArt}>
            <BannerImage product={third} size={260} />
            <BannerImage product={fourth} size={260} />
          </span>
        </a>
      </div>
    </section>
  );
}
