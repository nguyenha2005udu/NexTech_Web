import type { ReactNode } from "react";
import { AssistantLauncher } from "@/components/layout/AssistantLauncher";
import { HomeHeader } from "@/components/layout/HomeHeader";
import { StorefrontFooter } from "@/components/layout/StorefrontFooter";
import { CartPersistence, CartServerSync } from "@/features/cart";
import { SegmentPrompt } from "@/features/profile";
import styles from "./layout.module.css";

export default function Layout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className={styles.shell}>
      <HomeHeader />
      <div className={styles.content}>{children}</div>
      <StorefrontFooter />
      <AssistantLauncher />
      {/* FDD 4.1 — nạp/lưu giỏ ở localStorage; đã đăng nhập thì đồng bộ với giỏ server */}
      <CartPersistence />
      <CartServerSync />
      {/* FDD 1.2.1 — hỏi nhóm khách một lần sau khi đăng nhập (chỉ vai trò user) */}
      <SegmentPrompt />
    </div>
  );
}
