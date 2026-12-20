"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

type Options = {
  /** false = dừng hẳn (không chạy timer), ví dụ khi bong bóng đang ẩn. */
  enabled?: boolean;
  typeMs?: number;
  deleteMs?: number;
  holdMs?: number;
};

type Phase = { index: number; length: number; deleting: boolean };

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const mql = window.matchMedia(REDUCED_MOTION);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

/** true khi người dùng bật "giảm chuyển động" trong hệ điều hành. Server luôn trả false. */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
}

/**
 * Chữ chạy kiểu gõ phím: gõ từng ký tự → dừng → xoá → sang câu tiếp, lặp vòng.
 * Khi người dùng bật giảm chuyển động: hiện nguyên câu, chỉ đổi câu sau mỗi `holdMs * 2`.
 */
export function useTypewriter(texts: readonly string[], options: Options = {}) {
  const { enabled = true, typeMs = 55, deleteMs = 25, holdMs = 1800 } = options;
  const reducedMotion = usePrefersReducedMotion();
  const [phase, setPhase] = useState<Phase>({ index: 0, length: 0, deleting: false });

  const count = texts.length;
  const current = texts[phase.index % Math.max(count, 1)] ?? "";

  useEffect(() => {
    if (!enabled || count === 0) return;

    if (reducedMotion) {
      const id = setTimeout(() => {
        setPhase((p) => ({ index: (p.index + 1) % count, length: 0, deleting: false }));
      }, holdMs * 2);
      return () => clearTimeout(id);
    }

    const full = current.length;
    let delay: number;
    let next: (p: Phase) => Phase;

    if (!phase.deleting && phase.length < full) {
      delay = typeMs;
      next = (p) => ({ ...p, length: p.length + 1 });
    } else if (!phase.deleting) {
      delay = holdMs;
      next = (p) => ({ ...p, deleting: true });
    } else if (phase.length > 0) {
      delay = deleteMs;
      next = (p) => ({ ...p, length: p.length - 1 });
    } else {
      delay = typeMs * 6;
      next = (p) => ({ index: (p.index + 1) % count, length: 0, deleting: false });
    }

    const id = setTimeout(() => setPhase(next), delay);
    return () => clearTimeout(id);
  }, [enabled, count, current, phase, reducedMotion, typeMs, deleteMs, holdMs]);

  return {
    text: reducedMotion ? current : current.slice(0, phase.length),
    fullText: current,
  };
}
