import type { ReactNode } from "react";
import { CheckIcon, HeadphonesIcon, ShieldCheckIcon, ZapIcon } from "@/components/ui/icons";
import type { Product } from "@/entities/product";
import { formatVND } from "@/lib/format";
import { Rating } from "./Rating";
import styles from "./ProductDetail.module.css";

type Props = {
  product: Product;
  /** Khu vực mua hàng do page ghép từ feature cart (4.1.1) */
  purchase?: ReactNode;
  /** Nút theo dõi giá do page ghép từ feature price-alerts (6.1.1) */
  priceAlert?: ReactNode;
};

// Cam kết bán hàng — khối 2 cột dưới nút mua (AI-SHOPPING-ASSISTANT: .ptrust)
const TRUST = [
  { icon: ShieldCheckIcon, text: "Chính hãng, bảo hành toàn quốc" },
  { icon: ZapIcon, text: "Giao hỏa tốc nội thành trong 2 giờ" },
  { icon: CheckIcon, text: "Đổi trả trong 7 ngày nếu lỗi" },
  { icon: HeadphonesIcon, text: "Tư vấn kỹ thuật 24/7" },
] as const;

// FDD 2.3 — Khối thông tin bên phải: tên, dòng meta, khung giá, mua hàng, cam kết.
export function ProductOverview({ product, purchase, priceAlert }: Props) {
  return (
    <div className={styles.overview}>
      <h1 className={styles.name}>{product.name}</h1>
      <div className={styles.meta}>
        {product.reviewCount > 0 ? (
          <>
            <Rating value={product.rating} />
            <span>{product.reviewCount} đánh giá</span>
          </>
        ) : (
          <span>Chưa có đánh giá</span>
        )}
        <span className={styles.metaSep} aria-hidden="true">
          |
        </span>
        <span className={product.inStock ? styles.stockIn : styles.stockOut}>{product.inStock ? "Còn hàng" : "Hết hàng"}</span>
        {product.brand ? (
          <>
            <span className={styles.metaSep} aria-hidden="true">
              |
            </span>
            <span>
              Thương hiệu: <span className={styles.brand}>{product.brand}</span>
            </span>
          </>
        ) : null}
      </div>
      {/* Không có mô tả ngắn thì bỏ hẳn đoạn này — thẻ <p> rỗng vẫn chiếm 1 khoảng gap */}
      {product.headline ? <p className={styles.headline}>{product.headline}</p> : null}
      <div className={styles.priceBox}>
        <p className={styles.price}>{formatVND(product.price)}</p>
        <p className={styles.priceNote}>Đã bao gồm VAT · Miễn phí vận chuyển cho đơn từ 500.000 ₫</p>
      </div>
      {purchase}
      {priceAlert ? <div>{priceAlert}</div> : null}
      <ul className={styles.trust} aria-label="Cam kết bán hàng">
        {TRUST.map(({ icon: Icon, text }) => (
          <li key={text} className={styles.trustItem}>
            <Icon size={18} aria-hidden="true" />
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}
