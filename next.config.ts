import type { NextConfig } from "next";
import { REMOTE_IMAGE_HOSTS } from "./src/config/images";

const apiBaseUrl = process.env.API_BASE_URL;

const nextConfig: NextConfig = {
  // [DEPLOY] Đóng gói server tối giản cho Docker (Dockerfile chạy .next/standalone/server.js).
  // Không ảnh hưởng `npm run dev`.
  output: "standalone",
  devIndicators: false,
  // Ảnh sản phẩm do backend lưu trên Cloudinary (next/image cần khai báo host ngoài). Danh sách ở src/config/images.ts.
  images: { remotePatterns: REMOTE_IMAGE_HOSTS.map((hostname) => ({ protocol: "https", hostname })) },
  experimental: {
    serverActions: {
      // Upload ảnh sản phẩm qua Server Action (FDD 7.2): backend nhận tối đa 5MB, Next mặc định chỉ 1MB.
      // Dư 1MB cho phần multipart bao quanh file.
      bodySizeLimit: "6mb",
    },
  },
  // Đăng nhập Google/Facebook (FDD 1.1.3–1.1.4): trình duyệt đi qua đường dẫn của web, Next chuyển tiếp
  // sang API Gateway. Backend chạy OAuth và ghi cookie phiên.
  async rewrites() {
    if (!apiBaseUrl) return [];
    return [
      { source: "/api/auth/:provider(google|facebook)", destination: `${apiBaseUrl}/api/auth/:provider` },
      {
        source: "/api/auth/:provider(google|facebook)/callback",
        destination: `${apiBaseUrl}/api/auth/:provider/callback`,
      },
    ];
  },
};

export default nextConfig;
