// The live film follows media time whenever a narration track is configured.
// An unavailable track falls back to the silent player without changing position.
export function narrationClock(media, total) {
  if (!media?.getAttribute('src')) return null;

  const clip = t => Math.max(0, Math.min(total, t));
  let unavailable = false;
  let target = 0;
  let pending = null;
  let generation = 0;

  function fail() {
    unavailable = true;
    media.pause();
  }
  media.addEventListener('error', fail);
  function onMetadata() {
    if (!Number.isFinite(media.duration) || Math.abs(media.duration - total) > 0.1) {
      fail();
    } else if (pending !== null && !unavailable) {
      media.currentTime = pending;
      pending = null;
    }
  }
  media.addEventListener('loadedmetadata', onMetadata);
  if (media.readyState >= 1) onMetadata();

  function seek(t) {
    target = clip(t);
    if (unavailable) return;
    if (media.readyState < 1) pending = target;
    else media.currentTime = target;
  }

  return {
    seek,
    rate(speed) {
      if (!unavailable) media.playbackRate = speed;
    },
    play(t, speed) {
      if (unavailable) return;
      const attempt = ++generation;
      seek(t);
      media.playbackRate = speed;
      media.play().catch(error => {
        if (attempt === generation && error.name !== 'AbortError') fail();
      });
    },
    pause() {
      generation++;
      media.pause();
    },
    time() {
      if (unavailable) return null;
      if (media.ended) return total;
      if (pending !== null || media.seeking) return target;
      return clip(media.currentTime);
    },
  };
}
