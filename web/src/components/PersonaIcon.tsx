import { achievementIcon, metricIcon, personaBadge, type MetricId } from '@/lib/art';
import { PixelImg } from './pixel';

/**
 * An achievement's pixel icon on a dark tile (the icons are drawn for one); `locked` greys it out.
 * `size` is the tile. Decorative: the title sits beside it.
 */
export function AchievementIcon({ id, size = 48, locked = false }: { id: string; size?: number; locked?: boolean }) {
  const p = Math.max(2, Math.floor((size * 0.6) / 8));
  return (
    <span aria-hidden="true" className={`gw-aicon gw-aicon-px${locked ? ' gw-aicon-locked' : ''}`} style={{ width: size, height: size }}>
      <PixelImg art={achievementIcon(id, p)} />
    </span>
  );
}

/** A number's pixel icon on a dark tile, like the achievements'; `size` is the tile. Decorative: the label says it. */
export function MetricIcon({ id, size = 40 }: { id: MetricId; size?: number }) {
  const p = Math.max(2, Math.floor((size * 0.6) / 8));
  return (
    <span aria-hidden="true" className="gw-aicon gw-aicon-px gw-sicon" style={{ width: size, height: size }}>
      <PixelImg art={metricIcon(id, p)} />
    </span>
  );
}

/**
 * The persona's pixel badge on screens, drawn at a whole number of pixels per cell (so it stays
 * crisp) inside a `size` box; `rings` adds the soft halo used in the recap hero. Without a `label`
 * it's decorative, for where the persona's name sits beside it.
 */
export function PersonaMedal({ id, size, label, rings = false }: { id: string; size: number; label?: string; rings?: boolean }) {
  const p = Math.max(2, Math.floor(size / 24));
  return (
    <span role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={`gw-medal${rings ? ' gw-medal-rings' : ''}`} style={{ width: size, height: size, ['--px' as string]: `${Math.max(2, Math.round(p * 0.75))}px` }}>
      <PixelImg art={personaBadge(id, p)} />
    </span>
  );
}
