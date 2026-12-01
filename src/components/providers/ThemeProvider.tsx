"use client";

// Chế độ sáng/tối (kiểu AI-SHOPPING-ASSISTANT). Nguồn sự thật là thuộc tính `data-theme` trên <html>:
// script trong <head> (xem theme-script.ts) đặt nó TRƯỚC khi React chạy nên không nháy trắng; CSS đổi bảng màu
// theo thuộc tính đó; React chỉ đọc lại để đổi theme của antd. Không dùng useState + effect để tránh render thừa
// và lệch hydration.
import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { THEME_STORAGE_KEY, type ThemeMode } from "@/config/theme-mode";

type ThemeContextValue = { mode: ThemeMode; toggle: () => void };

const ThemeContext = createContext<ThemeContextValue | null>(null);

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

const readMode = (): ThemeMode => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
/** Server không biết chế độ của người dùng: luôn "light", client sửa lại ngay khi hydrate. */
const readServerMode = (): ThemeMode => "light";

export function ThemeProvider({ children }: Readonly<{ children: ReactNode }>) {
  const mode = useSyncExternalStore(subscribe, readMode, readServerMode);

  const toggle = useCallback(() => {
    const next: ThemeMode = readMode() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Chế độ riêng tư / chặn lưu trữ: vẫn đổi được trong phiên này.
    }
  }, []);

  const value = useMemo(() => ({ mode, toggle }), [mode, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within <ThemeProvider>");
  return ctx;
}
