"use client";

// FDD 1.2.1 — Sau khi đăng nhập, hỏi "Bạn thuộc nhóm nào?" một lần để lưu `user_segment`.
// Chỉ hỏi người dùng vai trò `user` (khách và admin không thấy). Đã chọn hoặc bấm "Bỏ qua" thì đánh dấu
// trong localStorage theo từng tài khoản, nên trình duyệt đó không hỏi lại. Người đã có nhóm trên server
// (chọn ở trang Hồ sơ hoặc máy khác) cũng không bị hỏi.
// Nằm ở layout công khai nên hỏi phiên sau khi trang tải, không đọc cookie khi render (giữ SSG/ISR).
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { USER_SEGMENTS, USER_SEGMENT_LABEL, type UserSegment } from "@/entities/user";
import { baseApi } from "@/lib/api/baseApi";
import { fetchSession } from "@/lib/auth/session-client";
import { useAppDispatch } from "@/lib/hooks";
import { saveUserSegment } from "../actions";
import styles from "./SegmentPrompt.module.css";

type SegmentBody = { segment: string | null };

export const segmentAskedKey = (userId: string) => `nt:segment-asked:${userId}`;

function wasAsked(userId: string): boolean {
  try {
    return localStorage.getItem(segmentAskedKey(userId)) !== null;
  } catch {
    return false;
  }
}

function markAsked(userId: string) {
  try {
    localStorage.setItem(segmentAskedKey(userId), "1");
  } catch {
    // Trình duyệt chặn localStorage: lần sau hỏi lại, không sao
  }
}

async function getJson<T>(url: string, signal: AbortSignal): Promise<T | null> {
  const res = await fetch(url, { signal, cache: "no-store" });
  return res.ok ? ((await res.json()) as T) : null;
}

export function SegmentPrompt() {
  const dispatch = useAppDispatch();
  const [userId, setUserId] = useState<string | null>(null);
  const [choice, setChoice] = useState<UserSegment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      // Dùng chung request /api/session với header (UserMenu, chuông thông báo)
      const { user } = await fetchSession();
      if (controller.signal.aborted) return;
      if (!user || user.role !== "user" || wasAsked(user.id)) return;
      const profile = await getJson<SegmentBody>("/api/profile/segment", controller.signal);
      if (!profile) return;
      if (profile.segment) markAsked(user.id);
      else setUserId(user.id);
    })().catch(() => {
      // Huỷ khi rời trang hoặc lỗi mạng: bỏ qua, lần tải trang sau hỏi lại
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (userId) dialogRef.current?.focus();
  }, [userId]);

  if (!userId) return null;
  const currentUserId = userId;

  function close() {
    markAsked(currentUserId);
    setUserId(null);
  }

  function submit() {
    if (!choice) return;
    setError(null);
    startTransition(async () => {
      const result = await saveUserSegment(choice);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      close();
      // Trang chủ đang mở thì hiện luôn sản phẩm của nhóm vừa chọn
      dispatch(baseApi.util.invalidateTags(["Segment"]));
    });
  }

  return (
    <div className={styles.backdrop}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={styles.dialog}
        onKeyDown={(e) => e.key === "Escape" && !pending && close()}
      >
        <h2 id={titleId} className={styles.title}>
          Bạn thuộc nhóm nào?
        </h2>
        <p className={styles.hint}>Chọn nhóm gần với bạn nhất để NexTech gợi ý sản phẩm phù hợp hơn.</p>

        <fieldset className={styles.options}>
          <legend className={styles.srOnly}>Nhóm khách hàng</legend>
          {USER_SEGMENTS.map((segment) => (
            <label key={segment} className={styles.option} data-checked={choice === segment}>
              <input
                type="radio"
                name="user-segment"
                value={segment}
                checked={choice === segment}
                onChange={() => setChoice(segment)}
                className={styles.radio}
              />
              {USER_SEGMENT_LABEL[segment]}
            </label>
          ))}
        </fieldset>

        {error ? (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        ) : null}

        <div className={styles.actions}>
          <button type="button" className={styles.skip} onClick={close} disabled={pending}>
            Bỏ qua
          </button>
          <button type="button" className={styles.submit} onClick={submit} disabled={!choice || pending}>
            {pending ? "Đang lưu…" : "Tiếp tục"}
          </button>
        </div>
      </div>
    </div>
  );
}
