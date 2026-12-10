/**
 * Small pictures of a number's own data for the stat cards: bars of a series (weekly transactions,
 * daily arrivals) or a mark on a track (a percentile, a day of the season). Decorative: the number
 * and its label say it in words.
 */
export function MiniBars({ values }: { values: number[] }) {
  const peak = Math.max(1, ...values);
  return (
    <span className="gw-mini gw-mini-bars" aria-hidden="true">
      {values.map((v, i) => <i key={i} style={{ height: `${v ? Math.max(8, (v / peak) * 100) : 4}%` }} data-zero={v ? undefined : true} />)}
    </span>
  );
}

/** A track from 0 to 1 with a mark at `at`, filled up to it. */
export function MiniTrack({ at }: { at: number }) {
  const x = Math.max(0, Math.min(1, at)) * 100;
  return (
    <span className="gw-mini gw-mini-track" aria-hidden="true">
      <i style={{ width: `${x}%` }} />
      <b style={{ left: `${x}%` }} />
    </span>
  );
}
