import { isIP } from "node:net";

// Gateway giới hạn lượt gọi theo IP, nhưng mọi request đều đi từ server web nên gateway chỉ thấy một IP.
// Cloudflare ghi IP thật của khách vào CF-Connecting-IP (khách không tự đặt được khi đi qua Cloudflare);
// chuyển tiếp bằng X-Forwarded-For. Gateway chỉ tin header này khi đặt TRUST_PROXY_HOPS.

/** Header IP khách để gửi sang gateway; rỗng khi không đi qua Cloudflare (chạy local). */
export function clientIpHeaders(incoming: Pick<Headers, "get">): Record<string, string> {
  const ip = incoming.get("cf-connecting-ip")?.trim();
  return ip && isIP(ip) ? { "X-Forwarded-For": ip } : {};
}
