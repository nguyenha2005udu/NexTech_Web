# NexTech Web (Next.js) — image chạy production.
# Cần `output: "standalone"` trong next.config.ts.

# ── 1. Cài dependency (tận dụng cache khi chỉ sửa code) ─────────
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ── 2. Build ────────────────────────────────────────────────────
FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# rewrites() trong next.config.ts đọc API_BASE_URL LÚC BUILD → phải có ở đây, không chỉ lúc chạy.
# Lúc build không gọi được gateway: src/lib/build-safe.ts trả dữ liệu dự phòng, build vẫn qua.
ARG API_BASE_URL=http://api-gateway:8080
ARG SITE_URL=http://localhost:3000
ENV API_BASE_URL=$API_BASE_URL \
    SITE_URL=$SITE_URL \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ── 3. Runtime (chỉ server standalone, không kèm toàn bộ node_modules) ──
# API_BASE_URL và SITE_URL lúc chạy do docker compose truyền vào.
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.status<500?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
