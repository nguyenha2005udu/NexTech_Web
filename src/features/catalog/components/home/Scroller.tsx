"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/ui/icons";
import styles from "./Scroller.module.css";

type Props = {
  label: string;
  /** Các `<li>`; có thể là Server Component. */
  children: ReactNode;
  className?: string;
  /** Tự chuyển sau mỗi N mili giây; dừng hẳn khi người dùng đã tự bấm/vuốt, tạm dừng khi rê chuột hoặc focus. */
  autoPlayMs?: number;
};

/** Dải cuộn ngang có nút trước/sau: cuộn bằng trình duyệt (scroll-snap) nên vuốt được trên điện thoại. */
export function Scroller({ label, children, className, autoPlayMs }: Props) {
  const listRef = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const [paused, setPaused] = useState(false);
  const [touched, setTouched] = useState(false);

  const measure = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const start = el.scrollLeft <= 4;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setEdge((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure]);

  const move = useCallback((direction: 1 | -1) => {
    const el = listRef.current;
    if (!el) return;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    const left = direction === 1 && atEnd ? 0 : el.scrollLeft + direction * el.clientWidth;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left, behavior: reduced ? "auto" : "smooth" });
  }, []);

  useEffect(() => {
    if (!autoPlayMs || paused || touched) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (!document.hidden) move(1);
    }, autoPlayMs);
    return () => clearInterval(timer);
  }, [autoPlayMs, paused, touched, move]);

  const onArrow = (direction: 1 | -1) => {
    setTouched(true);
    move(direction);
  };

  return (
    <div
      className={styles.wrap}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <ul
        ref={listRef}
        aria-label={label}
        className={className ? `${styles.list} ${className}` : styles.list}
        onScroll={measure}
        onTouchStart={() => setTouched(true)}
      >
        {children}
      </ul>
      <button
        type="button"
        className={`${styles.arrow} ${styles.prev}`}
        aria-label={`${label}: xem phần trước`}
        disabled={edge.start}
        onClick={() => onArrow(-1)}
      >
        <ArrowLeftIcon />
      </button>
      <button
        type="button"
        className={`${styles.arrow} ${styles.next}`}
        aria-label={`${label}: xem phần sau`}
        disabled={edge.end}
        onClick={() => onArrow(1)}
      >
        <ArrowRightIcon />
      </button>
    </div>
  );
}
