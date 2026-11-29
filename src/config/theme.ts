import { theme as antdThemeApi, type ThemeConfig } from "antd";

// Token màu/typo lấy từ Figma "NexTech · User | Web App".
export const colors = {
  ink: "#1a1a2e",
  inkMuted: "#4b5565",
  primary: "#c2410c",
  primaryText: "#9a3412",
  primarySoft: "#fff1e9",
  primarySoftBorder: "#f8cdb9",
  price: "#b51e2a",
  rating: "#824313",
  border: "#e5e8ef",
  borderInput: "#d3d8e2",
  surface: "#ffffff",
  surfaceMuted: "#eef0f5",
} as const;

export const antdTheme: ThemeConfig = {
  cssVar: { key: "nextech" },
  hashed: false,
  token: {
    colorPrimary: colors.primary,
    colorLink: colors.primaryText,
    colorText: colors.ink,
    colorTextSecondary: colors.inkMuted,
    colorTextPlaceholder: colors.inkMuted,
    colorTextHeading: colors.ink,
    colorBorder: colors.borderInput,
    colorBorderSecondary: colors.border,
    colorSplit: colors.border,
    fontFamily: "var(--font-body), system-ui, sans-serif",
    fontSize: 14,
    fontSizeLG: 15,
    borderRadius: 9,
    borderRadiusLG: 13,
    controlHeight: 43,
    controlHeightLG: 49,
  },
  components: {
    Button: {
      fontWeight: 800,
      primaryShadow: "none",
      defaultShadow: "none",
      paddingInline: 16,
      paddingInlineLG: 16,
      contentFontSizeLG: 16,
      borderRadiusLG: 13,
    },
    Input: {
      activeShadow: "0 0 0 3px rgba(194, 65, 12, 0.12)",
      paddingInlineLG: 13,
      inputFontSizeLG: 15,
    },
    InputNumber: {
      activeShadow: "0 0 0 3px rgba(194, 65, 12, 0.12)",
    },
    Form: {
      labelFontSize: 15,
      labelColor: colors.ink,
      verticalLabelPadding: "0 0 7px",
      itemMarginBottom: 17,
    },
    Checkbox: {
      borderRadiusSM: 4,
    },
    Tabs: {
      itemColor: colors.inkMuted,
      itemSelectedColor: colors.primaryText,
      itemHoverColor: colors.primaryText,
      inkBarColor: colors.primary,
      titleFontSize: 14,
      horizontalItemPadding: "9px 0",
      horizontalItemGutter: 18,
    },
    Modal: {
      borderRadiusLG: 16,
    },
  },
};

/** Bảng màu chế độ tối — khớp khối `[data-theme="dark"]` trong globals.css (antd cần hex thật, không đọc được var(--...)). */
export const darkColors = {
  page: "#0e1220",
  surface: "#191f33",
  raised: "#1f2740",
  border: "#2a3350",
  borderInput: "#3b4670",
  text: "#eef1f8",
  textMuted: "#aab4cc",
  primary: "#f26d21",
  primaryText: "#fda474",
  onPrimary: "#1a0c03", // chữ tối trên cam sáng: 6.4:1 (chữ trắng trên #f26d21 chỉ 3:1)
} as const;

/** Theme antd cho chế độ tối: cùng token hình khối với chế độ sáng, đổi màu nền/chữ và dùng thuật toán tối. */
export const antdDarkTheme: ThemeConfig = {
  ...antdTheme,
  algorithm: antdThemeApi.darkAlgorithm,
  token: {
    ...antdTheme.token,
    colorPrimary: darkColors.primary,
    colorLink: darkColors.primaryText,
    colorText: darkColors.text,
    colorTextSecondary: darkColors.textMuted,
    colorTextPlaceholder: darkColors.textMuted,
    colorTextHeading: darkColors.text,
    colorBgLayout: darkColors.page,
    colorBgContainer: darkColors.surface,
    colorBgElevated: darkColors.raised,
    colorBorder: darkColors.borderInput,
    colorBorderSecondary: darkColors.border,
    colorSplit: darkColors.border,
  },
  components: {
    ...antdTheme.components,
    Button: { ...antdTheme.components?.Button, primaryColor: darkColors.onPrimary },
    Form: { ...antdTheme.components?.Form, labelColor: darkColors.text },
    Tabs: {
      ...antdTheme.components?.Tabs,
      itemColor: darkColors.textMuted,
      itemSelectedColor: darkColors.primaryText,
      itemHoverColor: darkColors.primaryText,
    },
  },
};

// Khu quản trị dùng theme riêng màu xanh theo mockup (design/admin Q-03).
// Lồng trong ConfigProvider của AppProviders: `inherit` giữ locale và các token chung (font…).
export const adminColors = {
  primary: "#1677ff",
  siderBg: "#001529",
  pageBg: "#f0f2f5",
  money: "#f5222d",
} as const;

export const adminTheme: ThemeConfig = {
  inherit: true,
  // Khu quản trị chưa có chế độ tối (màu cứng theo mockup): luôn dùng thuật toán sáng dù trang bán hàng đang tối.
  algorithm: antdThemeApi.defaultAlgorithm,
  token: {
    colorPrimary: adminColors.primary,
    colorLink: adminColors.primary,
    borderRadius: 6,
    borderRadiusLG: 8,
    controlHeight: 32,
    controlHeightLG: 40,
  },
  components: {
    Layout: {
      siderBg: adminColors.siderBg,
      headerBg: colors.surface,
      bodyBg: adminColors.pageBg,
      headerHeight: 56,
      headerPadding: "0 20px",
    },
    Menu: {
      darkItemBg: adminColors.siderBg,
      darkItemSelectedBg: adminColors.primary,
    },
    Table: {
      headerBg: "#fafafa",
      headerColor: "#8c8c8c",
      cellPaddingBlock: 10,
    },
    Button: {
      fontWeight: 500,
      paddingInline: 15,
      borderRadiusLG: 8,
    },
    Form: {
      labelFontSize: 14,
      itemMarginBottom: 16,
    },
  },
};
