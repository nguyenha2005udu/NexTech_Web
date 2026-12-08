"use client";

import { useEffect, useRef } from "react";
import { landDots, toVector, type Vec3 } from "./globe-land";

const SIZE = 520;
const RADIUS = 162;
const TILT = 0.32;
const HANOI = toVector(105.8, 21);
const HUBS: readonly Vec3[] = [
  [139.7, 35.7], [103.8, 1.3], [77.2, 28.6], [2.3, 48.9], [-74, 40.7], [151.2, -33.9], [55.3, 25.2], [28, -26.2],
].map(([lon = 0, lat = 0]) => toVector(lon, lat));

function rotate([x, y, z]: Vec3, spin: number): Vec3 {
  const x1 = x * Math.cos(spin) + z * Math.sin(spin);
  const z1 = z * Math.cos(spin) - x * Math.sin(spin);
  return [x1, y * Math.cos(TILT) - z1 * Math.sin(TILT), y * Math.sin(TILT) + z1 * Math.cos(TILT)];
}

/** Điểm trên cung nối hai nơi, phồng ra ngoài mặt cầu ở giữa cung. */
function arcPoint(a: Vec3, b: Vec3, t: number): Vec3 {
  const mix = [0, 1, 2].map((i) => (a[i] ?? 0) * (1 - t) + (b[i] ?? 0) * t);
  const length = Math.hypot(...mix) || 1;
  const lift = (1 + Math.sin(Math.PI * t) * 0.32) / length;
  return [(mix[0] ?? 0) * lift, (mix[1] ?? 0) * lift, (mix[2] ?? 0) * lift];
}

function draw(ctx: CanvasRenderingContext2D, dots: readonly Vec3[], time: number) {
  const c = SIZE / 2;
  // Bắt đầu với Việt Nam quay về phía người xem
  const spin = -1.85 + time * 0.00016;
  ctx.clearRect(0, 0, SIZE, SIZE);

  const body = ctx.createRadialGradient(c - 30, c - 10, 10, c, c, RADIUS);
  body.addColorStop(0, "rgba(206,122,40,0.95)");
  body.addColorStop(0.55, "rgba(168,104,128,0.92)");
  body.addColorStop(1, "rgba(104,88,190,0.95)");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(c, c, RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,214,190,0.55)";
  ctx.stroke();

  for (const dot of dots) {
    const [x, y, z] = rotate(dot, spin);
    if (z < 0) continue;
    ctx.fillStyle = z < 0.35 ? "rgba(255,214,90,0.95)" : "rgba(255,240,214,0.8)";
    ctx.fillRect(c + x * RADIUS * 1.05, c - y * RADIUS * 1.05, 1.5, 1.5);
  }

  ctx.lineWidth = 1;
  HUBS.forEach((hub, i) => {
    const progress = ((time * 0.00035 + i * 0.13) % 1) * 1.6;
    ctx.strokeStyle = "rgba(255,92,60,0.85)";
    ctx.beginPath();
    let drawing = false;
    for (let t = Math.max(0, progress - 0.6); t <= Math.min(1, progress); t += 0.03) {
      const [x, y, z] = rotate(arcPoint(HANOI, hub, t), spin);
      if (z < -0.1) {
        drawing = false;
        continue;
      }
      if (drawing) ctx.lineTo(c + x * RADIUS * 1.05, c - y * RADIUS * 1.05);
      else ctx.moveTo(c + x * RADIUS * 1.05, c - y * RADIUS * 1.05);
      drawing = true;
    }
    ctx.stroke();
  });

  ctx.fillStyle = "#ff7a4d";
  for (const hub of [HANOI, ...HUBS]) {
    const [x, y, z] = rotate(hub, spin);
    if (z < 0) continue;
    ctx.beginPath();
    ctx.arc(c + x * RADIUS * 1.05, c - y * RADIUS * 1.05, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Quả cầu chấm sáng (trang trí). Cuộn khỏi màn hình thì ngừng vẽ; người dùng tắt chuyển động thì vẽ đúng một khung hình. */
export function DotGlobe({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = SIZE * ratio;
    canvas.height = SIZE * ratio;
    ctx.scale(ratio, ratio);
    const dots = landDots(2.6);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      draw(ctx, dots, 0);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const loop = (now: number) => {
      draw(ctx, dots, now - start);
      frame = requestAnimationFrame(loop);
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry?.isIntersecting) frame = requestAnimationFrame(loop);
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={ref} width={SIZE} height={SIZE} className={className} aria-hidden="true" />;
}
