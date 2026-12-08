// FDD 2.1 — Màn mở đầu trang chủ: vào trang là trống đồng → chim Lạc → lao xuyên mặt trống → quả cầu.
// Chuỗi cảnh là CSS chạy một lần khi trang mở, không cần JS.
import Link from "next/link";
import { preload } from "react-dom";
import { ArrowRightIcon, BellIcon } from "@/components/ui/icons";
import { routes } from "@/config/routes";
import { DotGlobe } from "./DotGlobe";
import { LightBird } from "./LightBird";
import styles from "./HomeIntro.module.css";

export type IntroSection = { id: string; label: string };

type Props = { exploreHref: string; sections: readonly IntroSection[] };

export function HomeIntro({ exploreHref, sections }: Props) {
  // Ảnh nền nằm trong CSS nên trình duyệt thấy muộn; tải trước để trống có mặt ngay khung hình đầu
  preload("/images/home/home-drum.webp", { as: "image", fetchPriority: "high" });
  preload("/images/home/home-tunnel.webp", { as: "image", fetchPriority: "high" });

  return (
    <section className={styles.stage} aria-labelledby="hero-title">
      <div className={styles.tunnel} aria-hidden="true" />
      <div className={styles.glow} aria-hidden="true" />
      <div className={styles.drum} aria-hidden="true" />
      <LightBird className={styles.bird} />
      <DotGlobe className={styles.globe} />

      <p className={`${styles.word} ${styles.wordFirst}`} aria-hidden="true">
        Mở hàng!
      </p>
      <h1 id="hero-title" className={`${styles.word} ${styles.wordLast}`}>
        Điện thoại, laptop chính hãng
      </h1>
      <div className={styles.actions}>
        <Link href={exploreHref} className={styles.primary}>
          Xem sản phẩm <ArrowRightIcon />
        </Link>
        <Link href={routes.priceAlerts} className={styles.secondary}>
          <BellIcon /> Theo dõi giá
        </Link>
      </div>

      {sections.length > 0 ? (
        <nav className={styles.sections} aria-label="Các khu trên trang chủ">
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`}>
              {s.label}
            </a>
          ))}
        </nav>
      ) : null}
    </section>
  );
}
