"use client";

import { useCallback, useState } from "react";

type Options<T> = {
  /** Có truyền → controlled: component cha giữ giá trị. */
  value?: T;
  /** Giá trị ban đầu khi uncontrolled (không truyền `value`). */
  defaultValue: T;
  onChange?: (next: T) => void;
};

/**
 * State dùng được theo cả hai kiểu: cha truyền `value` thì cha giữ (controlled),
 * không truyền thì hook tự giữ từ `defaultValue` (uncontrolled). Dùng cho component UI
 * dùng chung như `Tabs`, để nơi gọi tự chọn có cần điều khiển từ ngoài hay không.
 */
export function useControllableState<T>({ value, defaultValue, onChange }: Options<T>): [T, (next: T) => void] {
  const [inner, setInner] = useState<T>(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;

  // useCallback: setter đi vào value của Context (Tabs) — giữ ổn định để không render lại các Tab con thừa.
  const setValue = useCallback(
    (next: T) => {
      if (Object.is(next, current)) return;
      if (!controlled) setInner(next);
      onChange?.(next);
    },
    [controlled, current, onChange],
  );

  return [current, setValue];
}
