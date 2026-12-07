/** Buttons whose presses are counted (api/stats.go keeps the same list). */
export type TrackEvent = 'card' | 'image' | 'x' | 'discord' | 'copy' | 'adena' | 'story';

/**
 * Counts one button press: the name alone goes to this site's /api/e, which adds it to the day's
 * total. No cookie, no identifier, nothing about who pressed it.
 */
export function track(name: TrackEvent) {
  try {
    navigator.sendBeacon?.('/api/e', name);
  } catch {}
}
