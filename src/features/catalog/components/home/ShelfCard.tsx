import Image from "next/image";
import Link from "next/link";
import { StarFilledIcon, ZapIcon } from "@/components/ui/icons";
import { routes } from "@/config/routes";
import type { Product } from "@/entities/product";
import { formatVND } from "@/lib/format";
import styles from "./Shelves.module.css";

type Props = {
  product: Product;
  /** deal: thanh giá đỏ trong khung chiến dịch · plain: giá chữ · row: thẻ ngang, ảnh nhỏ bên phải */
  variant?: "deal" | "plain" | "row";
};

/** Thẻ sản phẩm của trang chủ. Backend chưa có giá gốc nên không hiện phần trăm giảm. */
export function ShelfCard({ product, variant = "plain" }: Props) {
  const image = product.images[0];
  const rating = product.rating > 0 ? product.rating.toFixed(1) : null;
  return (
    <article className={styles.card} data-variant={variant}>
      <Link href={routes.product(product.slug)} className={styles.cardLink}>
        {image ? (
          <span className={styles.cardMedia}>
            <Image src={image.src} alt="" width={240} height={240} />
          </span>
        ) : null}
        <span className={styles.cardBrand}>{product.brand}</span>
        {variant === "deal" ? (
          <span className={styles.priceBar}>
            <strong>{formatVND(product.price)}</strong>
            <span className={styles.priceFlag}>
              {rating ? (
                <>
                  <span className="sr-only">Đánh giá </span>
                  {rating}
                  <StarFilledIcon />
                </>
              ) : (
                <ZapIcon size={18} />
              )}
            </span>
          </span>
        ) : (
          <strong className={styles.price}>{formatVND(product.price)}</strong>
        )}
        <h3 className={styles.cardName}>{product.name}</h3>
      </Link>
    </article>
  );
}
