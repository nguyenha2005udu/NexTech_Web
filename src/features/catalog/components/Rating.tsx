import { StarFilledIcon, StarIcon } from "@/components/ui/icons";
import { formatRating } from "@/lib/format";
import styles from "./ProductCard.module.css";

/** Điểm dạng "★ 4,7" gọn một icon (dùng ở thẻ nhỏ trong khung chat, v.v.). */
export function Rating({ value }: { value: number }) {
  return (
    <span className={styles.rating} aria-label={`Đánh giá ${formatRating(value)} trên 5`}>
      <StarIcon /> {formatRating(value)}
    </span>
  );
}

const STARS = [0, 1, 2, 3, 4] as const;

/**
 * Hàng 5 sao + điểm số như thẻ sản phẩm của AI-SHOPPING-ASSISTANT. Mỗi sao tô theo phần của `value` (hỗ trợ nửa sao,
 * 4,7 → sao thứ 5 tô 70%). Chưa có đánh giá (điểm 0) thì hiện chữ thay vì 5 sao rỗng.
 */
export function RatingStars({ value }: { value: number }) {
  if (!(value > 0)) return <span className={styles.noRating}>Chưa có đánh giá</span>;
  return (
    <span className={styles.stars} role="img" aria-label={`Đánh giá ${formatRating(value)} trên 5`}>
      <span className={styles.starRow} aria-hidden="true">
        {STARS.map((i) => (
          <span key={i} className={styles.star}>
            <StarFilledIcon size={13} className={styles.starEmpty} />
            <span className={styles.starFill} style={{ width: `${Math.round(Math.min(Math.max(value - i, 0), 1) * 100)}%` }}>
              <StarFilledIcon size={13} />
            </span>
          </span>
        ))}
      </span>
      <span aria-hidden="true">{formatRating(value)}</span>
    </span>
  );
}
