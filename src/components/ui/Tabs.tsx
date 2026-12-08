"use client";

// Compound Component (mục 8): <Tabs> giữ tab đang mở; <Tabs.List>, <Tabs.Tab>, <Tabs.Panel> đọc chung
// qua Context nội bộ nên nơi dùng chỉ việc xếp JSX, không phải truyền value/onChange xuống từng phần.
//
// Vì sao không dùng `items` của antd Tabs: nội dung panel là JSX tự do (có thể là Server Component
// truyền qua children), panel nào cần có trong HTML cho SEO thì bật `forceMount`, và trang công khai
// không phải tải phần Tabs của antd.
import {
  createContext,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useControllableState } from "@/hooks/useControllableState";
import styles from "./Tabs.module.css";

type TabsContextValue = {
  value: string;
  select: (value: string) => void;
  idFor: (part: "tab" | "panel", value: string) => string;
};

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext(part: string): TabsContextValue {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error(`<Tabs.${part}> phải nằm trong <Tabs>`);
  return ctx;
}

type TabsProps = {
  /** Tab mở sẵn khi không điều khiển từ ngoài. */
  defaultValue: string;
  /** Truyền để điều khiển từ ngoài (controlled), đi kèm `onValueChange`. */
  value?: string;
  onValueChange?: (value: string) => void;
  className?: string;
  children: ReactNode;
};

function TabsRoot({ defaultValue, value, onValueChange, className, children }: TabsProps) {
  const [current, select] = useControllableState({ value, defaultValue, onChange: onValueChange });
  const baseId = useId();
  const ctx = useMemo<TabsContextValue>(
    () => ({ value: current, select, idFor: (part, v) => `${baseId}-${part}-${v}` }),
    [current, select, baseId],
  );
  return (
    <TabsContext.Provider value={ctx}>
      <div className={className}>{children}</div>
    </TabsContext.Provider>
  );
}

const NAV_KEYS = new Set(["ArrowRight", "ArrowLeft", "Home", "End"]);

function TabsList({ label, children }: { label: string; children: ReactNode }) {
  const listRef = useRef<HTMLDivElement>(null);

  // Bàn phím theo mẫu WAI-ARIA Tabs: mũi tên trái/phải chuyển tab, Home/End về đầu/cuối.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!NAV_KEYS.has(e.key) || !listRef.current) return;
    const tabs = Array.from(listRef.current.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)'));
    const index = tabs.findIndex((tab) => tab === document.activeElement);
    if (index === -1) return;
    e.preventDefault();
    const last = tabs.length - 1;
    const next =
      e.key === "Home" ? 0 : e.key === "End" ? last : (index + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next]?.focus();
    tabs[next]?.click();
  };

  return (
    <div ref={listRef} role="tablist" aria-label={label} className={styles.list} onKeyDown={onKeyDown}>
      {children}
    </div>
  );
}

function Tab({ value, disabled = false, children }: { value: string; disabled?: boolean; children: ReactNode }) {
  const ctx = useTabsContext("Tab");
  const selected = ctx.value === value;
  return (
    <button
      type="button"
      role="tab"
      id={ctx.idFor("tab", value)}
      aria-selected={selected}
      aria-controls={ctx.idFor("panel", value)}
      tabIndex={selected ? 0 : -1}
      disabled={disabled}
      className={styles.tab}
      onClick={() => ctx.select(value)}
    >
      {children}
    </button>
  );
}

type PanelProps = {
  value: string;
  /** Render nội dung ngay cả khi tab chưa mở (để nội dung có trong HTML cho SEO). Mặc định: chỉ render khi mở lần đầu. */
  forceMount?: boolean;
  className?: string;
  children: ReactNode;
};

function Panel({ value, forceMount = false, className, children }: PanelProps) {
  const ctx = useTabsContext("Panel");
  const selected = ctx.value === value;
  // Panel đã mở một lần thì giữ lại, quay về không phải render/tải lại.
  const [mounted, setMounted] = useState(selected || forceMount);
  if (selected && !mounted) setMounted(true);

  return (
    <div
      role="tabpanel"
      id={ctx.idFor("panel", value)}
      aria-labelledby={ctx.idFor("tab", value)}
      hidden={!selected}
      tabIndex={0}
      className={className ? `${styles.panel} ${className}` : styles.panel}
    >
      {mounted ? children : null}
    </div>
  );
}

export const Tabs = Object.assign(TabsRoot, { List: TabsList, Tab, Panel });
