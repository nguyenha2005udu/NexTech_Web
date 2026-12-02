// Host ảnh ngoài mà next/image được phép tải. next.config.ts (images.remotePatterns) dùng chung danh sách này.
// Ảnh sản phẩm do backend lưu trên Cloudinary; URL ở host khác (vd. ảnh dán từ tse1.mm.bing.net) làm next/image
// ném lỗi "hostname is not configured" và sập cả trang → lọc bỏ trước khi render (xem entities/product/service.ts).
export const REMOTE_IMAGE_HOSTS: readonly string[] = ["res.cloudinary.com"];

/** Ảnh nội bộ (`/…`) hoặc https từ host đã khai báo. */
export function isAllowedImageSrc(src: string): boolean {
  if (src.startsWith("/") && !src.startsWith("//")) return true;
  try {
    const url = new URL(src);
    return url.protocol === "https:" && REMOTE_IMAGE_HOSTS.includes(url.hostname);
  } catch {
    return false;
  }
}
