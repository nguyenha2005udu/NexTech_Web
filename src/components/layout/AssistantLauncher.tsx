"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { CloseIcon } from "@/components/ui/icons";
import { routes } from "@/config/routes";
import { useTypewriter } from "@/hooks/useTypewriter";
import styles from "./AssistantLauncher.module.css";

// Khung chat chỉ tải khi bấm mở: trang công khai không phải tải trước JS của trợ lý.
const AssistantPopup = dynamic(() => import("@/features/assistant").then((m) => m.AssistantPopup), {
  ssr: false,
});

const PANEL_ID = "assistant-popup";
const HINT_DISMISSED_KEY = "nt-assistant-hint-dismissed";
const HINT_DELAY_MS = 1200;

// Câu gợi ý chạy trong bong bóng cạnh nút — gợi ý đúng việc trợ lý làm được (FDD 3.1: tư vấn theo mục đích, ngân sách).
const HINT_PROMPTS = [
  "Cần laptop cho sinh viên IT?",
  "Build PC gaming dưới 20 triệu?",
  "So sánh tai nghe dưới 2 triệu?",
  "Hỏi trợ lý AI — tư vấn miễn phí!",
] as const;

// Nút nổi "Hỏi trợ lý AI" (Figma 01.01, 01.05) — bấm mở thẻ chat nhỏ ở góc để hỏi ngay (FDD 3.1).
// Bong bóng chữ chạy bên cạnh mời người dùng hỏi; tắt được và nhớ trong phiên (sessionStorage).
// Ẩn khi đang ở khu trợ lý: trang đó đã có khung chat đầy đủ.
export function AssistantLauncher() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState(false);

  const showHint = hint && !open;
  const { text } = useTypewriter(HINT_PROMPTS, { enabled: showHint });

  useEffect(() => {
    if (sessionStorage.getItem(HINT_DISMISSED_KEY) === "1") return;
    const id = setTimeout(() => setHint(true), HINT_DELAY_MS);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const dismissHint = useCallback(() => {
    setHint(false);
    sessionStorage.setItem(HINT_DISMISSED_KEY, "1");
  }, []);

  const toggle = useCallback(() => {
    setOpen((v) => !v);
    dismissHint(); // đã biết tới trợ lý thì không mời nữa trong phiên này
  }, [dismissHint]);

  if (pathname === routes.assistant || pathname.startsWith(`${routes.assistant}/`)) return null;

  const label = open ? "Đóng trợ lý AI" : "Hỏi trợ lý AI";
  return (
    <>
      {open ? (
        <div id={PANEL_ID} className={styles.panel}>
          <AssistantPopup onClose={() => setOpen(false)} />
        </div>
      ) : null}

      {showHint ? (
        <div className={styles.hint}>
          {/* Bản trùng của nút chính cho chuột; trình đọc màn hình chỉ cần nút chính */}
          <button type="button" className={styles.hintBody} onClick={toggle} tabIndex={-1} aria-hidden="true">
            <span className={styles.hintTitle}>
              <span className={styles.hintDot} />
              Trợ lý AI NexTech
            </span>
            <span className={styles.hintText}>
              {text}
              <span className={styles.caret} />
            </span>
          </button>
          <button type="button" className={styles.hintClose} onClick={dismissHint} aria-label="Ẩn lời mời trợ lý AI">
            <CloseIcon size={12} />
          </button>
        </div>
      ) : null}

      <button
        type="button"
        className={`${styles.launcher} ${open ? "" : styles.pulse}`}
        onClick={toggle}
        aria-expanded={open}
        aria-controls={open ? PANEL_ID : undefined}
        aria-label={label}
        title={label}
      >
        {open ? <CloseIcon /> : <BotIcon />}
      </button>
    </>
  );
}

// Con bot trên nút: lơ lửng, chớp mắt, đảo mắt, đèn ăng-ten nhấp nháy (chuyển động ở CSS module).
function BotIcon() {
  return (
    <svg className={styles.bot} width="34" height="34" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <line x1="16" y1="4.5" x2="16" y2="8.5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <circle className={styles.antenna} cx="16" cy="3.6" r="2.1" />
      <rect x="3.4" y="13.5" width="2.8" height="6" rx="1.4" fill="#fff" opacity="0.85" />
      <rect x="25.8" y="13.5" width="2.8" height="6" rx="1.4" fill="#fff" opacity="0.85" />
      <rect x="6" y="8.5" width="20" height="16.5" rx="6" fill="#fff" />
      <rect x="8.8" y="11.6" width="14.4" height="9.4" rx="4.2" fill="#1a1a2e" />
      <g className={styles.eyes}>
        <ellipse className={styles.eye} cx="12.9" cy="15.8" rx="1.7" ry="2" />
        <ellipse className={styles.eye} cx="19.1" cy="15.8" rx="1.7" ry="2" />
      </g>
      <path d="M13.8 18.9 Q16 20.3 18.2 18.9" stroke="#5eead4" strokeWidth="1.1" fill="none" strokeLinecap="round" />
    </svg>
  );
}
