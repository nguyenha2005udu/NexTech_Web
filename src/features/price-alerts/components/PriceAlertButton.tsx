"use client";

// FDD 6.1.1 — Đặt giá mục tiêu ở trang chi tiết sản phẩm. Trang là ISR nên không đọc phiên khi render:
// bấm "Theo dõi giá" mới hỏi /api/session. Khách được chuyển tới /login?callbackUrl=<trang này> trước khi nhập giá
// (giống "Mua ngay"), đăng nhập xong quay lại đúng sản phẩm. Server Action vẫn tự chặn khách (mục 10.3 lớp 3).
import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { App, Button, InputNumber, Modal } from "antd";
import { BellIcon } from "@/components/ui/icons";
import { routes } from "@/config/routes";
import { formatNumber, formatVND } from "@/lib/format";
import { createPriceAlert } from "../actions";
import styles from "./PriceAlerts.module.css";

type Props = { productId: string; productName: string; price: number };

/** Giá mục tiêu nhỏ hơn mức này (đơn vị đồng) là nhập nhầm, không có ý nghĩa với thiết bị điện tử. */
export const MIN_TARGET_PRICE = 1_000;

export function PriceAlertButton({ productId, productName, price }: Props) {
  const { message } = App.useApp();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [checkingSession, setCheckingSession] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  async function openDialog() {
    setCheckingSession(true);
    try {
      const res = await fetch("/api/session", { cache: "no-store" });
      const { user } = (await res.json()) as { user: unknown };
      if (!user) {
        router.push(routes.loginWithCallback(pathname));
        return;
      }
    } catch {
      // Lỗi mạng: vẫn mở hộp thoại, Server Action chặn nếu là khách
    } finally {
      setCheckingSession(false);
    }
    setOpen(true);
  }

  // Đóng hộp thoại (đặt xong, hoặc bấm Huỷ/✕) thì xoá luôn giá đã nhập: state nằm ở nút nên không tự mất khi Modal
  // huỷ nội dung. Nếu giữ lại, mở lần sau thấy giá cũ và gõ thêm bị nối vào ("150.000" + "140000").
  function close() {
    setOpen(false);
    setTarget(null);
    setError(null);
  }

  function submit() {
    if (!target) {
      setError("Nhập giá mục tiêu");
      return;
    }
    if (target < MIN_TARGET_PRICE) {
      setError(`Giá mục tiêu tối thiểu ${formatVND(MIN_TARGET_PRICE)}`);
      return;
    }
    if (target >= price) {
      setError(`Giá mục tiêu phải thấp hơn giá hiện tại (${formatVND(price)})`);
      return;
    }
    startTransition(async () => {
      const result = await createPriceAlert({ productId, targetPrice: target });
      if (!result.ok) {
        setError(result.fieldErrors?.targetPrice ?? result.message);
        return;
      }
      message.success(
        <span>
          Đã theo dõi giá {productName}.{" "}
          <Link href={routes.priceAlerts} className={styles.link}>
            Xem cảnh báo giá
          </Link>
        </span>,
      );
      close();
    });
  }

  return (
    <>
      <Button icon={<BellIcon />} loading={checkingSession} onClick={openDialog}>
        Theo dõi giá
      </Button>
      <Modal
        open={open}
        title="Cảnh báo giá"
        okText="Đặt cảnh báo"
        cancelText="Huỷ"
        confirmLoading={pending}
        onOk={submit}
        onCancel={close}
        destroyOnHidden
      >
        <p className={styles.hint}>
          Giá hiện tại của {productName} là {formatVND(price)}. Chúng tôi sẽ thông báo khi giá giảm tới mức bạn đặt.
        </p>
        <label htmlFor="price-alert-target" className={styles.strong}>
          Giá mục tiêu (₫)
        </label>
        <InputNumber<number>
          id="price-alert-target"
          className={styles.field}
          step={100_000}
          value={target}
          onChange={(v) => {
            setTarget(v);
            setError(null);
          }}
          formatter={(v) => (v ? formatNumber(Number(v)) : "")}
          // Giữ dấu "-" để số âm bị báo lỗi (K-1): bỏ hết ký tự không phải số thì "-5000000" thành 5.000.000 hợp lệ
          parser={(v) => Number((v ?? "").replace(/[^\d-]/g, ""))}
          status={error ? "error" : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "price-alert-error" : undefined}
        />
        {error ? (
          <p id="price-alert-error" role="alert" className={styles.error}>
            {error}
          </p>
        ) : null}
      </Modal>
    </>
  );
}
