"use client";

// FDD 6.2 — Chuông thông báo ở header: badge số chưa đọc, polling 30s, bấm mở dropdown vài thông báo mới nhất.
// Khách thì chỉ là link tới trang thông báo (sẽ chuyển về /login), không gọi API: hỏi phiên trước (dùng chung
// request /api/session với UserMenu), chỉ người đã đăng nhập mới lấy thông báo. 401 (phiên vừa hết hạn) cũng coi là khách.
import { useState } from "react";
import Link from "next/link";
import { Dropdown } from "antd";
import { BellIcon } from "@/components/ui/icons";
import { routes } from "@/config/routes";
import { useSessionUser } from "@/lib/auth/session-client";
import { NOTIFICATION_POLL_MS, useGetNotificationsQuery } from "../api/notificationsApi";
import { NotificationPreview } from "./NotificationPreview";
import styles from "./Notifications.module.css";

/** Số thông báo hiện trong dropdown */
const PREVIEW_SIZE = 5;
const PREVIEW_QUERY = { page: 1, limit: PREVIEW_SIZE };

type Props = {
  className?: string;
  /** Header kiểu AI-SHOPPING-ASSISTANT: chỉ icon chuông + chấm số chưa đọc phủ góc, chữ "Thông báo" ẩn cho trình đọc màn hình. */
  iconOnly?: boolean;
};

export function NotificationBell({ className, iconOnly = false }: Props) {
  const [stopped, setStopped] = useState(false);
  const [open, setOpen] = useState(false);
  const sessionUser = useSessionUser();
  const { data, error } = useGetNotificationsQuery(PREVIEW_QUERY, {
    skip: !sessionUser,
    pollingInterval: stopped ? 0 : NOTIFICATION_POLL_MS,
    refetchOnFocus: !stopped,
  });
  const unauthorized = error !== undefined && "status" in error && error.status === 401;
  // Phiên hết hạn giữa chừng: ngừng polling (đổi state ngay trong lúc render, không cần effect).
  if (unauthorized && !stopped) setStopped(true);
  const isGuest = !sessionUser || unauthorized;
  const unread = isGuest ? 0 : (data?.unread ?? 0);

  const label = (
    <>
      <BellIcon />
      {iconOnly ? <span className="sr-only">Thông báo</span> : " Thông báo"}
      {unread > 0 ? (
        <span className={`${styles.badge} ${iconOnly ? styles.badgeOverlay : ""}`}>
          <span aria-hidden="true">{unread > 99 ? "99+" : unread}</span>
          <span className="sr-only">({unread} chưa đọc)</span>
        </span>
      ) : null}
    </>
  );

  if (isGuest) {
    return (
      <Link href={routes.notifications} className={className}>
        {label}
      </Link>
    );
  }

  return (
    <Dropdown
      open={open}
      onOpenChange={setOpen}
      trigger={["click"]}
      placement="bottomRight"
      popupRender={() => <NotificationPreview data={data} onNavigate={() => setOpen(false)} />}
    >
      <button type="button" className={`${styles.bellButton} ${className ?? ""}`} aria-haspopup="true" aria-expanded={open}>
        {label}
      </button>
    </Dropdown>
  );
}
