"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { CloseIcon, SparkleIcon } from "@/components/ui/icons";
import { routes } from "@/config/routes";
import styles from "./AssistantLauncher.module.css";

// Khung chat chỉ tải khi bấm mở: trang công khai không phải tải trước JS của trợ lý.
const AssistantPopup = dynamic(() => import("@/features/assistant").then((m) => m.AssistantPopup), {
  ssr: false,
});

const PANEL_ID = "assistant-popup";

// Nút nổi "Hỏi trợ lý AI" (Figma 01.01, 01.05) — bấm mở thẻ chat nhỏ ở góc để hỏi ngay (FDD 3.1).
// Ẩn khi đang ở khu trợ lý: trang đó đã có khung chat đầy đủ.
export function AssistantLauncher() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (pathname === routes.assistant || pathname.startsWith(`${routes.assistant}/`)) return null;

  const label = open ? "Đóng trợ lý AI" : "Hỏi trợ lý AI";
  return (
    <>
      {open ? (
        <div id={PANEL_ID} className={styles.panel}>
          <AssistantPopup onClose={() => setOpen(false)} />
        </div>
      ) : null}
      <button
        type="button"
        className={styles.launcher}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={open ? PANEL_ID : undefined}
        aria-label={label}
        title={label}
      >
        {open ? <CloseIcon /> : <SparkleIcon />}
      </button>
    </>
  );
}
