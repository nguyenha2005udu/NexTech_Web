"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { routes } from "@/config/routes";
import { ArrowLeftIcon } from "./icons";
import styles from "./PageBack.module.css";

/**
 * Hàng "nút quay lại + đường dẫn" ở đầu trang (kiểu AI-SHOPPING-ASSISTANT). Quay lại trang trước nếu có lịch sử,
 * không thì về trang chủ (mở trang bằng link trực tiếp thì history.length = 1).
 */
export function PageBack({ children }: Readonly<{ children: ReactNode }>) {
  const router = useRouter();
  return (
    <div className={styles.row}>
      <button
        type="button"
        className={styles.button}
        aria-label="Quay lại trang trước"
        onClick={() => (window.history.length > 1 ? router.back() : router.push(routes.home))}
      >
        <ArrowLeftIcon size={18} />
      </button>
      {children}
    </div>
  );
}
