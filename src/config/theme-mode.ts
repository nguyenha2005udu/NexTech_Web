export type ThemeMode = "light" | "dark";

export const THEME_STORAGE_KEY = "nextech_theme";

/**
 * Script chạy trong <head> trước khi React dựng cây: đặt `data-theme` theo lựa chọn đã lưu, không có thì theo
 * `prefers-color-scheme`. Chạy sớm để trang tối không nháy sáng một khung hình.
 */
export const themeInitScript = `(function(){try{var m=localStorage.getItem('${THEME_STORAGE_KEY}');if(m!=='light'&&m!=='dark'){m=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=m;}catch(e){document.documentElement.dataset.theme='light';}})();`;
