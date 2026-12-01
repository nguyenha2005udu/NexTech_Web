import { Fragment } from "react";
import Link from "next/link";
import { routes } from "@/config/routes";
import { HomeIcon } from "./icons";
import styles from "./Breadcrumbs.module.css";

export type Crumb = { label: string; href?: string };

// Đường dẫn phân cấp dùng chung (không biết gì về nghiệp vụ). Mục "Trang chủ" có icon nhà như AI-SHOPPING-ASSISTANT.
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Đường dẫn" className={styles.breadcrumbs}>
      {items.map((item, i) => (
        <Fragment key={`${item.label}-${i}`}>
          {i > 0 ? <span aria-hidden="true"> / </span> : null}
          {item.href ? (
            <Link href={item.href} className={styles.crumb}>
              {item.href === routes.home ? <HomeIcon size={15} aria-hidden="true" /> : null}
              {item.label}
            </Link>
          ) : (
            <span aria-current="page">{item.label}</span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
