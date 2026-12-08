"use client";

import type { ReactNode } from "react";
import { Tabs } from "@/components/ui/Tabs";

export type ShelfTab = { value: string; label: string; content: ReactNode };

/** Vỏ client cho Tabs (Tabs.List… không đọc được từ Server Component); nội dung tab vẫn render ở server. */
export function ShelfTabs({ label, items, className }: { label: string; items: ShelfTab[]; className?: string }) {
  return (
    <Tabs defaultValue={items[0]?.value ?? ""} className={className}>
      <Tabs.List label={label}>
        {items.map((t) => (
          <Tabs.Tab key={t.value} value={t.value}>
            {t.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {items.map((t) => (
        <Tabs.Panel key={t.value} value={t.value}>
          {t.content}
        </Tabs.Panel>
      ))}
    </Tabs>
  );
}
