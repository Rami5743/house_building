// Export the film as a video file: the page is drawn frame by frame, with its
// captions, and ffmpeg joins the frames.
//
//   node tools/video.mjs --out film.mp4 [--frames DIR] [--fps 24] [--w 1280 --h 720]
//                        [--workers 4] [--from 0 --to END] [--crf 24] [--keep]
//                        [--audio narrated-track.wav]
//
// Frames are written to --frames (default: a folder beside the output) and
// are reused if they are already there, so an interrupted export can go on.

import { createServer } from 'node:http';
import { readFile, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const root = resolve(fileURLToPath(import.meta.url), '../..');
const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? def : process.argv[i + 1] === undefined || process.argv[i + 1].startsWith('--') ? true : process.argv[i + 1];
};
const W = Number(arg('w', 1280));
const H = Number(arg('h', 720));
const FPS = Number(arg('fps', 24));
const WORKERS = Number(arg('workers', 4));
const out = resolve(arg('out', 'film.mp4'));
const audioArg = arg('audio', null);
if (audioArg && (typeof audioArg !== 'string' || !existsSync(resolve(audioArg)))) {
  throw new Error('--audio must name an existing narration track');
}
const audio = audioArg ? resolve(audioArg) : null;
const dir = resolve(arg('frames', out.replace(/\.\w+$/, '') + '-frames'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json' };

const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = join(root, path === '/' ? 'index.html' : path);
    if (!file.startsWith(root)) throw new Error('outside');
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/index.html?shot`;

async function open() {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => console.error('PAGE ERROR:', e.message));
  await page.goto(url);
  await page.waitForFunction('window.__ready', null, { timeout: 180000 });
  return { browser, page };
}

await mkdir(dir, { recursive: true });
const first = await open();
const total = await first.page.evaluate('window.film.total');
const from = Number(arg('from', 0));
const to = Number(arg('to', total));
const n = Math.floor((to - from) * FPS) + 1;
const name = (i) => join(dir, `f${String(i).padStart(6, '0')}.jpg`);
console.log(`${n} frames, ${W}x${H}, ${FPS} fps, ${WORKERS} workers`);

let next = 0;
let done = 0;
const started = Date.now();
async function work(w) {
  const { browser, page } = w === 0 ? first : await open();
  for (;;) {
    const i = next++;
    if (i >= n) break;
    if (!existsSync(name(i))) {
      await page.evaluate((t) => window.film.seek(t), Math.min(total, from + i / FPS));
      await page.screenshot({ path: name(i), type: 'jpeg', quality: 93 });
    }
    done++;
    if (done % 500 === 0) {
      const el = (Date.now() - started) / 1000;
      console.log(`${done}/${n}  ${(el / 60).toFixed(1)} min, about ${(((n - done) * el) / done / 60).toFixed(0)} min left`);
    }
  }
  await browser.close();
}
await Promise.all(Array.from({ length: WORKERS }, (_, w) => work(w)));
server.close();

execFileSync('ffmpeg', [
  '-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, 'f%06d.jpg'),
  ...(audio ? ['-ss', String(from), '-i', audio, '-map', '0:v:0', '-map', '1:a:0',
    '-c:a', 'aac', '-b:a', '128k', '-af', 'apad', '-shortest'] : []),
  '-c:v', 'libx264', '-preset', 'slow', '-crf', String(arg('crf', 24)), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out,
], { stdio: 'inherit' });
if (!arg('keep')) await rm(dir, { recursive: true });
console.log('wrote', out);
