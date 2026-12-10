import type { CSSProperties } from 'react';
import { type Art, artSvg } from '@/lib/art';

/** Pixel art as a single image: one element instead of a div per pixel. */
export function PixelImg({ art, style, className }: { art: Art; style?: CSSProperties; className?: string }) {
  const w = art.cols * art.p, h = art.rows.length * art.p;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={artSvg([{ art, x: 0, y: 0 }], w, h)} width={w} height={h} alt="" aria-hidden="true" className={className} style={{ display: 'block', imageRendering: 'pixelated', ...style }} />;
}

/** Pixel art as a grid of divs: for the cards, which captures and the foil read cell by cell. */
export function Pixel({ art, style }: { art: Art; style?: CSSProperties }) {
  return (
    <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: `repeat(${art.cols}, ${art.p}px)`, gridAutoRows: `${art.p}px`, ...style }}>
      {art.rows.flat().map((bg, i) => <div key={i} style={{ background: bg }} />)}
    </div>
  );
}

/**
 * Holographic foil over pixel art (a badge's or an achievement icon's rows), one cell per lit pixel:
 * a rainbow band across the diagonals that slides as a surrounding Tilt moves (its --fx), so the
 * sheen stays in the art's own pixels. Hidden until tilted (globals.css .gw-foil); `fx` instead
 * fixes it in place and shows it, for still images.
 */
export function PixelFoil({ rows, p, fx }: { rows: string[]; p: number; fx?: number }) {
  const style = { gridTemplateColumns: `repeat(${rows[0].length}, ${p}px)`, gridAutoRows: `${p}px`, '--span': rows.length + rows[0].length - 2, ...(fx === undefined ? {} : { '--fx': fx }) } as CSSProperties;
  return (
    <div className={fx === undefined ? 'gw-foil' : 'gw-foil gw-foil-still'} aria-hidden="true" style={style}>
      {rows.flatMap((row, y) => [...row].map((ch, x) => (
        <i key={y * row.length + x} className={ch === '.' ? undefined : 'on'} style={ch === '.' ? undefined : ({ '--d': x + y } as CSSProperties)} />
      )))}
    </div>
  );
}
