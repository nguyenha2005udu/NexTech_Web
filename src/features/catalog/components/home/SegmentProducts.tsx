"use client";

// FDD 2.1 + 1.2.1 — Hàng "Gợi ý cho …" ở trang chủ theo nhóm khách đã chọn. Khách, người chưa chọn nhóm hoặc lỗi tải
// thì không hiện gì, trang chủ giữ nguyên.
import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/icons";
import { routes } from "@/config/routes";
import { USER_SEGMENT_LABEL } from "@/entities/user";
import { useSessionUser } from "@/lib/auth/session-client";
import { useGetRecommendationsQuery } from "../../api/recommendationsApi";
import { hasImage } from "./home.rules";
import { ProductRow } from "./Shelves";
import styles from "./Shelves.module.css";

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function SegmentProducts() {
  const user = useSessionUser();
  // Vào lại trang chủ thì hỏi lại: nhóm có thể vừa đổi ở trang Hồ sơ
  const { currentData } = useGetRecommendationsQuery(
    { userId: user?.id ?? "" },
    { skip: !user, refetchOnMountOrArgChange: true },
  );

  const products = currentData?.products.filter(hasImage) ?? [];
  if (!currentData?.segment || products.length === 0) return null;
  const title = `Gợi ý cho ${lowerFirst(USER_SEGMENT_LABEL[currentData.segment])}`;
  return (
    <section className={styles.panel} aria-labelledby="segment-products">
      <div className={styles.panelHead}>
        <h2 id="segment-products" className={styles.heading}>
          {title}
        </h2>
        <Link href={routes.profile} className={styles.more}>
          Đổi nhóm <ArrowRightIcon />
        </Link>
      </div>
      <ProductRow label={title} products={products} variant="plain" />
    </section>
  );
}
