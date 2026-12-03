// SEO (mục 11) — Ảnh chia sẻ 1200×630 cho trang chủ (FDD 2.1, R-2). Trang con của khu bán hàng chưa có ảnh riêng
// cũng dùng ảnh này; trang sản phẩm và danh mục có opengraph-image của riêng chúng.
import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";
import { OG_SIZE, OgCard } from "@/lib/og";

export const alt = `${siteConfig.name} — Công nghệ thế hệ mới`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <OgCard eyebrow="Cửa hàng công nghệ" title="Công nghệ thế hệ mới" subtitle={siteConfig.description} />,
    size,
  );
}
