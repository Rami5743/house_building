// The clock of the film. The caption track decides every time: a chapter is a
// list of beats, a beat is one caption cue (possibly empty) plus an optional
// silent hold, and animations are anchored to the beats by name.
//
// No DOM and no three.js in here, so the tools can import it from node.

export const RATE = 5.05;        // syllables per second
export const MIN_CUE = 1.8;      // seconds
export const MAX_CUE = 7.1;      // seconds — a longer cue must be split
export const FIRST_CUE = 3.0;    // the first cue of a chapter is held this long
export const LEAD = 0.8;         // silence before the first cue of a chapter
export const TAIL = 0.8;         // and after the last
export const MAX_LINE = 42;      // characters per caption line, two lines at most

// Extend verified narration captions into existing gaps without moving animation beats.
const CAPTION_TAIL_MS = {
  "systems.lift2": 246,
  "systems.ground": 220,
  "systems.lift": 140,
  "foundations.trim": 40,
  "finish.lay": 248,
  "foundations.seal": 160,
  "stripping.start": 247,
  "groundslab.compact": 130,
  "rise.again": 160,
  "rise.follow": 220,
  "blocks.all": 160,
  "exterior.heat2": 160,
  "systems.ac": 246,
  "exterior.apart": 100,
};

const WORD = /[\u05D0-\u05EA]+(?:["״׳'][\u05D0-\u05EA]+)?|\d+(?:[.,]\d+)?|[A-Za-z]+/g;

/** Caption text without the *emphasis* marks. */
export function plain(text) {
  return text.replace(/\*/g, '');
}

/** Estimated number of spoken syllables of a Hebrew caption. */
export function syllables(text) {
  let n = 0;
  for (const w of plain(text).match(WORD) || []) {
    if (/\d/.test(w)) {
      n += Math.max(2, Math.round(2.2 * w.replace(/\D/g, '').length));
    } else if (/[A-Za-z]/.test(w)) {
      n += Math.max(1, (w.toLowerCase().match(/[aeiouy]+/g) || []).length);
    } else {
      const letters = w.replace(/[^\u05D0-\u05EA]/g, '').length;
      n += Math.max(1, Math.floor(0.55 * letters + 0.5));
    }
  }
  return n;
}

const up = (x) => Math.ceil(x * 10 - 1e-9) / 10;

/** How long a cue stays on screen, in seconds. */
export function cueDuration(text) {
  const body = plain(text).trim();
  const inner = body.slice(0, -1);
  const stops = (inner.match(/[.?!:]/g) || []).length;
  const commas = (inner.match(/[,،]/g) || []).length;
  return up(Math.max(MIN_CUE, syllables(body) / RATE) + 0.35 * stops + 0.2 * commas);
}

/** The pause after a cue, by the punctuation it ends with. */
export function gapAfter(text) {
  const last = plain(text).trim().slice(-1);
  if ('.?!:'.includes(last)) return 0.45;
  if (',،'.includes(last)) return 0.25;
  return 0.15;
}

/**
 * Lay the chapters on one time axis.
 *
 * A chapter is { id, title, beats } and a beat is [id, text, opts]:
 *   text       the caption ('' for a silent beat)
 *   opts.hold  silence added after the cue, for an animation that outlasts it
 *   opts.min   the least length of the whole beat
 *
 * Returns { chapters, cues, total }. Each chapter gets t0, t1 and T, where
 * T[beatId] = { t0, t1, end, d }: the cue runs from t0 to t1 and the beat (with
 * its hold and the pause after it) ends at `end`.
 */
export function layout(chapters) {
  const cues = [];
  let t = 0;
  const out = chapters.map((ch, index) => {
    const t0 = t;
    const T = {};
    t += LEAD;
    ch.beats.forEach(([id, text, opts = {}], i) => {
      const start = t;
      let d = text ? cueDuration(text) : 0;
      if (i === 0 && text) d = Math.max(d, FIRST_CUE);
      let end = start + d + (text ? gapAfter(text) : 0) + (opts.hold || 0);
      if (opts.min) end = Math.max(end, start + opts.min);
      end = up(end);
      if (T[id]) throw new Error(`chapter ${ch.id}: beat "${id}" defined twice`);
      T[id] = { t0: start, t1: start + d, end, d: end - start };
      if (text) {
        const cueId = `${ch.id}.${id}`;
        const extraMs = CAPTION_TAIL_MS[cueId] ?? 0;
        const captionEnd = start + d + extraMs / 1000;
        if (!Number.isInteger(extraMs) || extraMs < 0 || extraMs >= 250 || captionEnd > end + 1e-9) {
          throw new Error(`Invalid narration caption extension for ${cueId}`);
        }
        cues.push({ t0: start, t1: captionEnd, text, chapter: index, id: cueId });
      }
      t = end;
    });
    t += TAIL;
    T.$ = { t0, t1: t, end: t, d: t - t0 };
    return { ...ch, index, t0, t1: t, T };
  });
  return { chapters: out, cues, total: t };
}

/** Break a cue into at most two balanced lines. Returns null if it cannot fit. */
export function lines(text) {
  const s = plain(text).trim();
  if (s.length <= MAX_LINE) return [s];
  const words = s.split(/\s+/);
  let best = null;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    if (a.length > MAX_LINE || b.length > MAX_LINE) continue;
    // prefer a break after punctuation, then even lines
    const score = Math.abs(a.length - b.length) - (/[,.:?!]$/.test(a) ? 12 : 0);
    if (!best || score < best.score) best = { score, v: [a, b] };
  }
  return best ? best.v : null;
}
