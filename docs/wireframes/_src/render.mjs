// Render mọi file _src/*.html thành PNG (chụp toàn trang) vào docs/wireframes/.
// Dùng Edge/Chrome headless qua DevTools Protocol, không cần cài thêm thư viện.
// Chạy: node docs/wireframes/_src/render.mjs [tên-file-lọc]
import { spawn } from 'node:child_process';
import { readdirSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SRC = dirname(fileURLToPath(import.meta.url));
const OUT = dirname(SRC);
const filter = process.argv[2] ?? '';
const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
];
const exe = BROWSERS.find((p) => existsSync(p));
if (!exe) throw new Error('Không tìm thấy Edge/Chrome');

const port = 9333;
const profile = mkdtempSync(join(tmpdir(), 'wf-'));
const proc = spawn(exe, [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  '--hide-scrollbars', '--no-first-run', '--disable-gpu', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function target() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* chưa sẵn sàng */ }
    await sleep(200);
  }
  throw new Error('Trình duyệt không mở cổng DevTools');
}

const ws = new WebSocket(await target());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let seq = 0;
const pending = new Map();
const waiters = [];
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  if (msg.method) for (const w of [...waiters]) if (w.m === msg.method) { w.r(msg); waiters.splice(waiters.indexOf(w), 1); }
});
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq;
  pending.set(id, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
const once = (m) => new Promise((r) => waiters.push({ m, r }));

await send('Page.enable');
const files = readdirSync(SRC).filter((f) => f.endsWith('.html') && f.includes(filter)).sort();
for (const f of files) {
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  const loaded = once('Page.loadEventFired');
  await send('Page.navigate', { url: pathToFileURL(join(SRC, f)).href });
  await loaded;
  await send('Runtime.evaluate', { expression: 'window.__wfReady || document.fonts.ready', awaitPromise: true });
  const { result } = await send('Runtime.evaluate', { expression: 'Math.ceil(document.documentElement.scrollHeight)' });
  const height = Number(result.value);
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height, deviceScaleFactor: 1, mobile: false });
  const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  const out = join(OUT, basename(f, '.html') + '.png');
  writeFileSync(out, Buffer.from(data, 'base64'));
  console.log(`✓ ${basename(out)} (1280×${height})`);
}
ws.close();
proc.kill();
