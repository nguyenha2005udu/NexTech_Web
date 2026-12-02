import Image from "next/image";
import Link from "next/link";
import { ImageIcon } from "@/components/ui/icons";
import { routes } from "@/config/routes";
import type { Product } from "@/entities/product";
import { formatVND } from "@/lib/format";
import { RatingStars } from "./Rating";
import styles from "./ProductCard.module.css";

// Thẻ sản phẩm kiểu AI-SHOPPING-ASSISTANT: ảnh 4:3 nền nhạt, hãng viết hoa nhỏ, tên 2 dòng, sao + điểm, giá đỏ.
// Không dùng hook → render được ở cả server lẫn client.
// `eager`: ảnh ở hàng đầu, nằm trong màn hình đầu tiên (thường là LCP) → tải ngay thay vì lazy.
// Next 16 bỏ `priority`; tài liệu khuyên dùng loading="eager" khi ảnh LCP tuỳ khổ màn hình.
export function ProductCard({ product, eager = false }: { product: Product; eager?: boolean }) {
  const image = product.images[0];
  return (
    <article className={styles.card}>
      <Link href={routes.product(product.slug)} className={styles.link}>
        <div className={styles.media}>
          {image ? (
            <Image src={image.src} alt={image.alt} width={320} height={320} className={styles.image} loading={eager ? "eager" : undefined} />
          ) : (
            <ImageIcon size={40} className={styles.placeholder} />
          )}
        </div>
        <div className={styles.body}>
          {product.brand ? <p className={styles.brand}>{product.brand}</p> : null}
          <h3 className={styles.name}>{product.name}</h3>
          <div className={styles.ratingRow}>
            <RatingStars value={product.rating} />
          </div>
          <p className={styles.price}>{formatVND(product.price)}</p>
        </div>
      </Link>
    </article>
  );
}
