"use client";

import { MoonIcon, SunIcon } from "@/components/ui/icons";
import { useTheme } from "@/components/providers/ThemeProvider";

/** Nút đổi sáng/tối ở header. Nhãn cho trình đọc màn hình mô tả hành động sẽ xảy ra. */
export function ThemeToggle({ className }: { className?: string }) {
  const { mode, toggle } = useTheme();
  const label = mode === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối";
  return (
    <button type="button" className={className} onClick={toggle} aria-label={label} title={label}>
      {mode === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
