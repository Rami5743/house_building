import { test } from 'node:test';
import assert from 'node:assert/strict';
import { narrationClock } from '../js/engine/narration-clock.mjs';

class Media extends EventTarget {
  src = 'narration.mp3';
  duration = 1581.024;
  currentTime = 0;
  playbackRate = 1;
  readyState = 0;
  ended = false;
  seeking = false;
  playing = false;
  rejection = null;
  getAttribute(name) { return name === 'src' ? this.src : null; }
  play() {
    this.playing = true;
    return this.rejection ? Promise.reject(this.rejection) : Promise.resolve();
  }
  pause() { this.playing = false; }
  loadMetadata() {
    this.readyState = 1;
    this.dispatchEvent(new Event('loadedmetadata'));
  }
}

test('without a source, silent playback is unchanged', () => {
  const m = new Media();
  m.src = null;
  assert.equal(narrationClock(m, 1581), null);
});

test('follows media time even when render callbacks are slow', () => {
  const m = new Media();
  const c = narrationClock(m, 1581);
  c.play(45, 1);
  assert.equal(c.time(), 45);
  m.loadMetadata();
  for (let step = 1; step <= 5; step++) {
    m.currentTime = 45 + step / 5;
    assert.equal(c.time(), m.currentTime);
  }
  assert.equal(c.time(), 46);
});

test('seek, pause, speed change, and reset follow the same media', () => {
  const m = new Media();
  const c = narrationClock(m, 1581);
  m.loadMetadata();
  c.seek(160);
  m.seeking = true;
  m.currentTime = 0;
  assert.equal(c.time(), 160);
  m.seeking = false;
  c.play(160, 1.5);
  assert.equal(m.currentTime, 160);
  assert.equal(m.playbackRate, 1.5);
  c.rate(2);
  assert.equal(m.playbackRate, 2);
  c.pause();
  assert.equal(m.playing, false);
  c.play(0, 1);
  assert.equal(m.currentTime, 0);
  m.ended = true;
  assert.equal(c.time(), 1581);
});

test('short or unusable tracks fall back, rather than cutting the film off', async () => {
  const m = new Media();
  const c = narrationClock(m, 1581);
  m.duration = 1556.9;
  m.loadMetadata();
  assert.equal(c.time(), null);
  const n = new Media();
  n.rejection = new Error('unavailable');
  const d = narrationClock(n, 1581);
  d.play(64, 1);
  await Promise.resolve();
  assert.equal(d.time(), null);
  assert.equal(n.playing, false);
});
