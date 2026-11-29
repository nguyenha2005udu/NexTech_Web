import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import styles from "./StorefrontFooter.module.css";

// Chỉ dẫn tới trang đã có — không để link "#" (bấm vào chỉ cuộn lên đầu trang).
const EXPLORE = [
  { href: routes.home, label: "Trang chủ" },
  { href: routes.search, label: "Sản phẩm" },
  { href: routes.assistant, label: "Trợ lý AI" },
  { href: routes.cart, label: "Giỏ hàng" },
  { href: routes.priceAlerts, label: "Theo dõi giá" },
] as const;

const ACCOUNT = [
  { href: routes.profile, label: "Thông tin cá nhân" },
  { href: routes.orderLookup, label: "Đơn hàng của tôi" },
  { href: routes.addresses, label: "Sổ địa chỉ" },
] as const;

/** Chân trang 4 cột (giới thiệu · khám phá · tài khoản · hỗ trợ) như AI-SHOPPING-ASSISTANT. */
export function StorefrontFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.grid}>
          <div className={styles.about}>
            <Logo height={34} />
            <p>
              Trợ lý mua sắm đồ điện tử thông minh — laptop, điện thoại, thiết bị thông minh chính hãng, giá tốt, kèm AI
              gợi ý và theo dõi giá tự động.
            </p>
          </div>

          <nav aria-label="Khám phá">
            <h2 className={styles.heading}>Khám phá</h2>
            {EXPLORE.map((l) => (
              <Link key={l.href} href={l.href} className={styles.link}>
                {l.label}
              </Link>
            ))}
          </nav>

          <nav aria-label="Tài khoản">
            <h2 className={styles.heading}>Tài khoản</h2>
            {ACCOUNT.map((l) => (
              <Link key={l.href} href={l.href} className={styles.link}>
                {l.label}
              </Link>
            ))}
          </nav>

          <div>
            <h2 className={styles.heading}>Hỗ trợ</h2>
            <div className={styles.contact}>
              Hotline:{" "}
              <a href={`tel:${siteConfig.hotline.replace(/\s/g, "")}`} className={styles.hotline}>
                {siteConfig.hotline}
              </a>
              <br />
              Email: support@nextech.vn
              <br />
              Giờ làm việc: 8:00 – 22:00
            </div>
          </div>
        </div>

        <div className={styles.bottom}>
          <span>
            {siteConfig.name} © {year} — Trợ lý mua sắm đồ điện tử thông minh
          </span>
          <span>Chính hãng · Bảo hành toàn quốc</span>
        </div>
      </div>
    </footer>
  );
}
