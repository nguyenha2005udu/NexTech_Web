import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { CartIcon } from "@/components/ui/icons";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { CartBadge } from "@/features/cart";
import { SearchBar, SearchBarView } from "@/features/catalog";
import { NotificationBell } from "@/features/notifications";
import styles from "./StorefrontHeader.module.css";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";

/**
 * Header dùng cho MỌI trang cửa hàng (kiểu AI-SHOPPING-ASSISTANT): thanh tiện ích + thanh chính dính đầu trang,
 * viền cam mảnh ở đáy. Trả về fragment để `<header>` là con trực tiếp của khung trang — `position: sticky` mới
 * bám theo cả trang dài thay vì chỉ trong một khối bọc.
 */
export function HomeHeader() {
  return (
    <>
      <div className={styles.topbar}>
        <div className={styles.topbarInner}>
          <span>Chính hãng 100% · Giao hỏa tốc nội thành 2 giờ</span>
          <span className={styles.topbarLinks}>
            <span>
              Hỗ trợ <a href={`tel:${siteConfig.hotline.replace(/\s/g, "")}`} className={styles.hotline}>{siteConfig.hotline}</a>
            </span>
            <Link href={routes.orderLookup}>Tra cứu đơn hàng</Link>
          </span>
        </div>
      </div>
      <header className={styles.homeBar}>
        <div className={styles.homeBarInner}>
          <Logo height={35} priority />
          <Suspense fallback={<SearchBarView variant="hero" />}>
            <SearchBar variant="hero" />
          </Suspense>
          <nav className={styles.homeActions} aria-label="Tài khoản và giỏ hàng">
            <Link href={routes.search} className={styles.textLink}>
              Sản phẩm
            </Link>
            <ThemeToggle className={styles.iconButton} />
            <NotificationBell iconOnly className={`${styles.iconButton} ${styles.cartLink}`} />
            <Link href={routes.cart} className={`${styles.iconButton} ${styles.cartLink}`}>
              <CartIcon />
              <span className="sr-only">Giỏ hàng</span>
              <CartBadge variant="overlay" />
            </Link>
            <UserMenu guestLabel="Tài khoản" linkClassName={styles.accountButton} />
          </nav>
        </div>
      </header>
    </>
  );
}
