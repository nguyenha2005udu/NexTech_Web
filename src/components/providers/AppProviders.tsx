"use client";

import type { ReactNode } from "react";
import { App, ConfigProvider } from "antd";
import viVN from "antd/locale/vi_VN";
import { antdDarkTheme, antdTheme } from "@/config/theme";
import { StoreProvider } from "./StoreProvider";
import { ThemeProvider, useTheme } from "./ThemeProvider";

/** antd đổi theme theo chế độ sáng/tối hiện tại (ConfigProvider phải nằm trong ThemeProvider để đọc được). */
function ThemedAntd({ children }: Readonly<{ children: ReactNode }>) {
  const { mode } = useTheme();
  return (
    <ConfigProvider theme={mode === "dark" ? antdDarkTheme : antdTheme} locale={viVN}>
      <App>{children}</App>
    </ConfigProvider>
  );
}

export function AppProviders({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <StoreProvider>
      <ThemeProvider>
        <ThemedAntd>{children}</ThemedAntd>
      </ThemeProvider>
    </StoreProvider>
  );
}
