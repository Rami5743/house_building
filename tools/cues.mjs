// Check the captions and print the timeline.
//
//   node tools/cues.mjs            the chapters with their lengths, and any problem
//   node tools/cues.mjs --list     every cue with its times
//   node tools/cues.mjs --srt f    write the subtitle file

import { writeFileSync } from 'node:fs';
import { layout, lines, plain, MAX_CUE, cueDuration, syllables } from '../js/engine/timing.js';
import { CHAPTERS } from '../js/chapters/index.js';

const plan = layout(CHAPTERS.map(({ id, title, beats }) => ({ id, title, beats })));
const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
let bad = 0;
for (const c of plan.cues) {
  const d = cueDuration(c.text);
  if (d > MAX_CUE) {
    console.log(`TOO LONG (${d}s): ${c.id}: ${plain(c.text)}`);
    bad++;
  }
  if (!lines(c.text)) {
    console.log(`DOES NOT FIT TWO LINES (${plain(c.text).length} chars): ${c.id}: ${plain(c.text)}`);
    bad++;
  }
  if (/;/.test(c.text)) {
    console.log(`SEMICOLON: ${c.id}`);
    bad++;
  }
}
if (process.argv.includes('--list')) {
  for (const c of plan.cues) console.log(`${fmt(c.t0)}  ${(c.t1 - c.t0).toFixed(1)}s  ${String(syllables(c.text)).padStart(2)}syl  ${c.id.padEnd(24)} ${plain(c.text)}`);
}
for (const ch of plan.chapters) console.log(`${fmt(ch.t0)}  ${fmt(ch.t1 - ch.t0)}  ${ch.id.padEnd(14)} ${ch.title}  (${ch.beats.length} beats)`);
console.log(`total ${fmt(plan.total)}   ${plan.cues.length} cues   ${bad} problem(s)`);

const i = process.argv.indexOf('--srt');
if (i > 0) {
  const ts = (t) => {
    const ms = Math.round(t * 1000);
    const p = (n, w = 2) => String(n).padStart(w, '0');
    return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
  };
  const srt = plan.cues.map((c, k) => `${k + 1}\n${ts(c.t0)} --> ${ts(c.t1)}\n${lines(c.text).join('\n')}\n`).join('\n');
  writeFileSync(process.argv[i + 1], srt);
  console.log(`wrote ${process.argv[i + 1]}`);
}
process.exit(bad ? 1 : 0);
