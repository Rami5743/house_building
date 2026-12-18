// The player: the page around the film. Playback, the seek bar, captions,
// labels, the chapter list.

import * as THREE from './vendor/three.module.js';
import { Film } from './film.js';
import { MAX_LINE } from './engine/timing.js';
import { narrationClock } from './engine/narration-clock.mjs';

const $ = (s) => document.querySelector(s);
const app = $('#app');
const params = new URLSearchParams(location.search);
const SHOT = params.has('shot');

const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

// ---- captions --------------------------------------------------------------------

/** A cue as HTML: *marked* words emphasised, broken into at most two even lines. */
function cueHTML(text) {
  const words = [];
  let em = false;
  for (const raw of text.trim().split(/\s+/)) {
    let html = '';
    let plain = '';
    let open = false;
    const start = () => {
      if (em && !open) {
        html += '<em>';
        open = true;
      }
    };
    for (const ch of raw) {
      if (ch === '*') {
        if (open) {
          html += '</em>';
          open = false;
        }
        em = !em;
      } else {
        start();
        html += esc(ch);
        plain += ch;
      }
    }
    if (open) html += '</em>';
    words.push({ html, n: plain.length, end: plain.slice(-1) });
  }
  const len = (a, b) => words.slice(a, b).reduce((s, w) => s + w.n, 0) + (b - a - 1);
  const join = (a, b) => words.slice(a, b).map((w) => w.html).join(' ');
  if (len(0, words.length) <= MAX_LINE) return join(0, words.length);
  let best = null;
  for (let i = 1; i < words.length; i++) {
    const a = len(0, i);
    const b = len(i, words.length);
    const over = Math.max(0, a - MAX_LINE) + Math.max(0, b - MAX_LINE);
    const score = Math.abs(a - b) + over * 50 - (/[,.:?!]/.test(words[i - 1].end) ? 12 : 0);
    if (!best || score < best.score) best = { score, i };
  }
  return `${join(0, best.i)}<br>${join(best.i, words.length)}`;
}

// ---- start -----------------------------------------------------------------------

const canvas = $('#view');
let film;
try {
  film = new Film(canvas, { shadows: SHOT || matchMedia('(min-width: 900px)').matches ? 4096 : 2048 });
} catch (e) {
  $('#loading').textContent = 'הדפדפן הזה לא מצליח להציג את האנימציה התלת־ממדית.';
  throw e;
}

const state = {
  t: Math.min(Number(params.get('t')) || 0, film.total),
  playing: false,
  speed: 1,
  cc: true,
  cue: undefined,
  chapter: undefined,
  dirty: true,
  last: 0,
};

const narration = SHOT ? null : narrationClock($('#narration'), film.total);

// captions
const capEl = $('#cap span');
function showCue(t) {
  const cue = film.cueAt(t);
  if (cue === state.cue) return;
  state.cue = cue;
  if (cue) {
    capEl.innerHTML = cueHTML(cue.text);
    capEl.classList.add('on');
  } else {
    capEl.classList.remove('on');
  }
}

// the stage chip and the card that opens a chapter
const chip = $('#chip');
const card = $('#card');
function showChapter(t) {
  const ch = film.chapterAt(t);
  if (ch !== state.chapter) {
    state.chapter = ch;
    const num = ch.number ? String(ch.number) : '';
    chip.querySelector('.num').textContent = num;
    chip.querySelector('.ttl').textContent = ch.title;
    card.querySelector('.num').textContent = num ? `שלב ${num}` : '';
    card.querySelector('.ttl').textContent = ch.title;
    for (const li of document.querySelectorAll('#chapters li')) li.classList.toggle('now', Number(li.dataset.i) === ch.index);
  }
  const dt = t - ch.t0;
  const cardOn = ch.card !== false && dt >= 0.15 && dt < 2.6;
  card.classList.toggle('on', cardOn);
  chip.classList.toggle('on', !cardOn && dt >= 2.6);
}

// labels
const labelsEl = $('#labels');
const v3 = new THREE.Vector3();
for (const L of film.labels) {
  L.el = document.createElement('div');
  L.el.className = 'label';
  L.el.innerHTML = `<b>${esc(L.text)}</b>`;
  L.el.style.display = 'none';
  labelsEl.appendChild(L.el);
  L.shown = false;
}
function showLabels(t) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  for (const L of film.labels) {
    const on = t >= L.t0 && t < L.t1;
    if (!on) {
      if (L.shown) {
        L.el.style.display = 'none';
        L.shown = false;
      }
      continue;
    }
    if (typeof L.pos === 'function') v3.copy(L.pos(t));
    else if (L.pos.isObject3D) L.pos.getWorldPosition(v3);
    else v3.copy(L.pos);
    v3.project(film.camera);
    if (v3.z > 1) {
      L.el.style.display = 'none';
      L.shown = false;
      continue;
    }
    const a = Math.min(1, (t - L.t0) / 0.3, (L.t1 - t) / 0.3);
    L.el.style.display = '';
    L.el.style.opacity = a.toFixed(3);
    L.el.style.transform = `translate(${((v3.x + 1) / 2) * w}px, ${((1 - v3.y) / 2) * h}px) translate(-50%, -100%)`;
    L.shown = true;
  }
}

// ---- drawing ---------------------------------------------------------------------

let dpr = SHOT ? Number(params.get('dpr')) || 1 : Math.min(window.devicePixelRatio || 1, 2);

function resize() {
  film.resize(canvas.clientWidth, canvas.clientHeight, dpr);
  state.dirty = true;
}

function draw() {
  film.draw(state.t);
  showCue(state.t);
  showChapter(state.t);
  showLabels(state.t);
  updateBar();
  state.dirty = false;
}

let slow = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - state.last) / 1000);
  state.last = now;
  if (state.playing) {
    const mediaTime = narration?.time();
    state.t = mediaTime ?? (state.t + dt * state.speed);
    if (state.t >= film.total) {
      state.t = film.total;
      setPlaying(false);
    }
    state.dirty = true;
    // a machine that cannot keep up gets a lighter picture
    slow = dt > 0.045 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40 && dpr > 1) {
      dpr = Math.max(1, dpr - 0.5);
      slow = 0;
      resize();
    }
  }
  if (state.dirty) draw();
}

// ---- controls --------------------------------------------------------------------

const seek = $('#seek');
const fill = seek.querySelector('.fill');
const knob = seek.querySelector('.knob');
const tip = seek.querySelector('.tip');
const timeEl = $('#time');

function updateBar() {
  const p = film.total ? state.t / film.total : 0;
  fill.style.width = `${p * 100}%`;
  knob.style.left = `${p * 100}%`;
  timeEl.textContent = `${fmt(state.t)} / ${fmt(film.total)}`;
  seek.setAttribute('aria-valuenow', Math.round(state.t));
}

function setPlaying(on) {
  if (on && (state.t >= film.total - 0.05 || (app.classList.contains('idle') && !params.has('t')))) state.t = 0;
  if (on) narration?.play(state.t, state.speed);
  else narration?.pause();
  state.playing = on;
  app.classList.toggle('playing', on);
  app.classList.remove('idle');
  wake();
}

function seekTo(t) {
  state.t = Math.max(0, Math.min(film.total, t));
  narration?.seek(state.t);
  state.dirty = true;
}

let hideTimer = 0;
function wake() {
  app.classList.add('controls');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    if (state.playing && $('#chapters').hidden) app.classList.remove('controls');
  }, 2600);
}

function buildUI() {
  seek.setAttribute('aria-valuemax', Math.round(film.total));
  const segs = seek.querySelector('.segs');
  const ol = $('#chapters ol');
  for (const ch of film.chapters) {
    if (ch.index > 0) {
      const i = document.createElement('i');
      i.style.left = `${(ch.t0 / film.total) * 100}%`;
      segs.appendChild(i);
    }
    const li = document.createElement('li');
    li.dataset.i = ch.index;
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<span class="n">${ch.number || '•'}</span><span class="t">${esc(ch.title)}</span><span class="d">${fmt(ch.t0)}</span>`;
    b.addEventListener('click', () => {
      seekTo(ch.t0);
      setPlaying(true);
      toggleList(false);
    });
    li.appendChild(b);
    ol.appendChild(li);
  }

  const at = (e) => {
    const r = seek.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  };
  const hover = (e) => {
    const p = at(e);
    const t = p * film.total;
    tip.textContent = `${film.chapterAt(t).title} · ${fmt(t)}`;
    const r = seek.getBoundingClientRect();
    const half = tip.offsetWidth / 2;
    tip.style.left = `${Math.max(half, Math.min(r.width - half, p * r.width))}px`;
  };
  seek.addEventListener('pointerdown', (e) => {
    seek.setPointerCapture(e.pointerId);
    seek.classList.add('drag');
    seekTo(at(e) * film.total);
    hover(e);
  });
  seek.addEventListener('pointermove', (e) => {
    hover(e);
    if (seek.classList.contains('drag')) seekTo(at(e) * film.total);
  });
  const end = () => seek.classList.remove('drag');
  seek.addEventListener('pointerup', end);
  seek.addEventListener('pointercancel', end);
  seek.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') seekTo(state.t + 5);
    else if (e.key === 'ArrowLeft') seekTo(state.t - 5);
    else return;
    e.preventDefault();
    e.stopPropagation();
  });

  $('#play').addEventListener('click', () => setPlaying(!state.playing));
  $('#start').addEventListener('click', () => setPlaying(true));
  canvas.addEventListener('click', () => {
    if (!$('#chapters').hidden) return toggleList(false);
    setPlaying(!state.playing);
  });

  const speeds = [1, 1.5, 2, 0.5];
  $('#speed').addEventListener('click', (e) => {
    state.speed = speeds[(speeds.indexOf(state.speed) + 1) % speeds.length];
    narration?.rate(state.speed);
    e.currentTarget.textContent = `${state.speed}×`;
  });
  $('#cc').addEventListener('click', (e) => {
    state.cc = !state.cc;
    app.classList.toggle('no-cc', !state.cc);
    e.currentTarget.setAttribute('aria-pressed', String(state.cc));
  });
  $('#list').addEventListener('click', () => toggleList());
  $('#full').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else (app.requestFullscreen || app.webkitRequestFullscreen || (() => {})).call(app);
  });

  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('button')) return;
    if (e.key === ' ' || e.key === 'k') setPlaying(!state.playing);
    else if (e.key === 'ArrowRight') seekTo(state.t + 5);
    else if (e.key === 'ArrowLeft') seekTo(state.t - 5);
    else if (e.key === 'f') $('#full').click();
    else if (e.key === 'c') $('#cc').click();
    else return;
    e.preventDefault();
    wake();
  });
  for (const ev of ['pointermove', 'pointerdown', 'touchstart']) app.addEventListener(ev, wake, { passive: true });
}

function toggleList(force) {
  const el = $('#chapters');
  const open = force === undefined ? el.hidden : force;
  el.hidden = !open;
  $('#list').setAttribute('aria-expanded', String(open));
  wake();
}

// ---- go --------------------------------------------------------------------------

buildUI();
new ResizeObserver(resize).observe(canvas);
resize();

if (SHOT) {
  app.classList.add('shot');
  app.classList.remove('idle');
  // for the capture tools: draw any moment on demand
  window.film = {
    total: film.total,
    chapters: film.chapters.map((c) => ({ id: c.id, title: c.title, t0: c.t0, t1: c.t1, T: c.T })),
    cues: film.cues,
    seek(t) {
      state.t = t;
      draw();
      return true;
    },
    info: () => film.renderer.info.render,
    raw: film,
  };
}

(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
  // the opening screen stands over a view of the lot
  if (!params.has('t') && !SHOT) state.t = Math.min(film.total, film.chapters[0].poster || 0);
  draw();
  app.classList.add('ready');
  if (params.has('t') && !SHOT) app.classList.remove('idle');
  if (SHOT) window.__ready = true;
  requestAnimationFrame((now) => {
    state.last = now;
    frame(now);
  });
});
