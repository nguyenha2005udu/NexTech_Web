"use client";

// Backend sổ B47 — Người mua bấm "Đã nhận hàng": đơn `shipped` → `completed`. Có hộp xác nhận vì không hoàn tác được.
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { App, Button } from "antd";
import { confirmReceived } from "../actions";

export function ConfirmReceivedButton({ orderId }: { orderId: string }) {
  const [pending, startTransition] = useTransition();
  const { message, modal } = App.useApp();
  const router = useRouter();

  function confirm() {
    modal.confirm({
      title: "Xác nhận đã nhận hàng?",
      content: "Chỉ xác nhận khi bạn đã nhận đủ hàng. Sau khi xác nhận, đơn hàng sẽ hoàn tất.",
      okText: "Đã nhận hàng",
      cancelText: "Để sau",
      onOk: () =>
        new Promise<void>((resolve) => {
          startTransition(async () => {
            const result = await confirmReceived({ orderId });
            if (result.ok) {
              message.success("Cảm ơn bạn đã xác nhận nhận hàng");
            } else {
              message.error(result.message);
            }
            // Lỗi 400 thường là admin vừa xác nhận thay: tải lại để hiện trạng thái mới.
            router.refresh();
            resolve();
          });
        }),
    });
  }

  return (
    <Button type="primary" loading={pending} onClick={confirm}>
      Đã nhận hàng
    </Button>
  );
}
