// Capture frames of the film for review.
//
//   node tools/shots.mjs --t 1,5.5,chapterId:beatId --out /path/dir [--w 960 --h 540] [--sheet]
//
// A time is seconds from the start of the film, or chapter:beat (the start of
// that beat, optionally +offset: excavation:dig+2). --every N captures the
// whole film (or --from/--to) every N seconds. --sheet tiles the frames into
// contact sheets. Serves the repository on a local port while it runs.

import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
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
const W = Number(arg('w', 960));
const H = Number(arg('h', 540));
const out = resolve(arg('out', '.'));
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
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', (e) => console.error('PAGE ERROR:', e.message));
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') {
    const s = m.text();
    if (!/GPU stall|GL Driver Message/.test(s)) console.error(`console ${m.type()}:`, s);
  }
});
await page.goto(`http://127.0.0.1:${port}/index.html?shot`);
await page.waitForFunction('window.__ready', null, { timeout: 180000 });
const film = await page.evaluate('({ total: window.film.total, chapters: window.film.chapters })');

function parseTime(s) {
  if (/^[\d.]+$/.test(s)) return Number(s);
  const m = s.match(/^([\w-]+):([\w$]+)([+-][\d.]+)?$/);
  if (!m) throw new Error(`bad time: ${s}`);
  const ch = film.chapters.find((c) => c.id === m[1]);
  if (!ch) throw new Error(`no chapter ${m[1]}`);
  if (!ch.T[m[2]]) throw new Error(`no beat ${m[2]} in ${m[1]}`);
  return ch.T[m[2]].t0 + Number(m[3] || 0);
}

let times = [];
if (arg('every')) {
  const step = Number(arg('every'));
  let from = 0;
  let to = film.total;
  if (arg('chapter')) {
    const ch = film.chapters.find((c) => c.id === arg('chapter'));
    from = ch.t0;
    to = ch.t1;
  }
  from = Number(arg('from', from));
  to = Number(arg('to', to));
  for (let t = from; t <= to + 1e-6; t += step) times.push(t);
} else {
  times = String(arg('t', '0')).split(',').map(parseTime);
}

await mkdir(out, { recursive: true });
const files = [];
for (const t of times) {
  await page.evaluate((x) => window.film.seek(x), t);
  const f = join(out, `f${t.toFixed(2).padStart(8, '0')}.png`);
  await page.screenshot({ path: f });
  files.push(f);
}
if (arg('info')) console.log(JSON.stringify(await page.evaluate('window.film.info()')));
await browser.close();
server.close();

if (arg('sheet')) {
  const per = 12; // 4 x 3 tiles a sheet
  for (let i = 0; i < files.length; i += per) {
    const part = files.slice(i, i + per);
    const sheet = join(out, `sheet-${String(i / per).padStart(2, '0')}.jpg`);
    const inputs = part.flatMap((f) => ['-i', f]);
    const labels = part
      .map((f, k) => `[${k}:v]scale=480:-1,drawtext=text='${times[i + k].toFixed(1)}s':x=8:y=8:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.6[v${k}]`)
      .join(';');
    const cols = 4;
    const layout = part.map((_, k) => `${(k % cols) * 480}_${Math.floor(k / cols) * Math.round((480 * H) / W)}`).join('|');
    const filter = `${labels};${part.map((_, k) => `[v${k}]`).join('')}xstack=inputs=${part.length}:layout=${layout}:fill=black`;
    if (part.length === 1) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', part[0], sheet]);
    else execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter, '-q:v', '3', sheet]);
    console.log(sheet);
  }
} else {
  for (const f of files) console.log(f);
}
console.log(`total ${film.total.toFixed(1)}s, ${film.chapters.length} chapter(s)`);
