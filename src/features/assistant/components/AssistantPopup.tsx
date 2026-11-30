"use client";

// FDD 3.1–3.3 — Khung chat trong thẻ nổi ở góc màn hình (mở từ AssistantLauncher).
// Layout công khai không đọc phiên ở server (giữ SSG/ISR, mục 10.1) nên hỏi /api/session khi thẻ mở.
// Phải biết người đang xem trước khi hiện ChatPanel: ChatPanel bỏ hội thoại theo phiên nếu khác chủ.
import { useEffect, useState } from "react";
import { ChatPanel } from "./ChatPanel";
import styles from "./Assistant.module.css";

const SESSION_ENDPOINT = "/api/session";

type SessionState = { status: "loading" } | { status: "ready"; userId: string | null } | { status: "failed" };

export function AssistantPopup({ onClose }: { onClose: () => void }) {
  const [session, setSession] = useState<SessionState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    fetch(SESSION_ENDPOINT, { signal: controller.signal, cache: "no-store" })
      .then((res) => res.json() as Promise<{ user: { id: string } | null }>)
      .then((data) => setSession({ status: "ready", userId: data.user?.id ?? null }))
      .catch(() => {
        if (!controller.signal.aborted) setSession({ status: "failed" });
      });
    return () => controller.abort();
  }, []);

  if (session.status === "ready") return <ChatPanel userId={session.userId} onClose={onClose} />;

  return (
    <section className={`${styles.card} ${styles.popup}`} aria-label="Trợ lý NexTech">
      <p className={styles.popupStatus} role={session.status === "failed" ? "alert" : "status"}>
        {session.status === "failed" ? "Không kết nối được trợ lý. Vui lòng thử lại sau." : "Đang mở trợ lý…"}
      </p>
    </section>
  );
}
