import type { ReactElement } from 'react';
import { achievementIcon, logoArt, personaBadge, type Art } from './art';
import { achievementsOfText, earnedIds, fmt, OG_ACH_MAX, ogPersonaSize, ogRankCard, ogValueSize, plural, type WrappedData } from './wrapped';

const INK = '#0B1020', INK_2 = '#363D54', LINE = '#E6E4F0', VIOLET = '#6E56F0';
const GRID = 'rgba(40,30,90,0.07)';
const GLOWS = 'radial-gradient(40% 60% at 6% 30%, rgba(255,170,230,0.45), transparent 70%), radial-gradient(40% 60% at 92% 45%, rgba(120,215,255,0.42), transparent 70%)';
const COLOR_CARD = 'linear-gradient(150deg, #8B74FF 0%, #6E56F0 55%, #13A2E2 120%)';

/**
 * ShareCardOG (1200x630) for Satori, in the site's light world: a faint grid with soft pink and sky
 * glows, the persona in ink beside its pixel badge, three numbers with the first in colour.
 * Satori rules: every container is display:flex, no grid / filter / blend modes, no font shorthand.
 * Sized for ~500px display, so no text under 22px.
 * No address in any form: the card is what share links preview (the short form alone identifies an address).
 */
export function ShareCardOG({ d }: { d: WrappedData }): ReactElement {
  const stats = [
    { value: fmt(d.txCount), label: plural(d.txCount, 'transaction', 'transactions') },
    ogRankCard(d),
    { value: 'Day ' + (d.firstTx ? d.firstTx.mainnetDay : '?'), label: 'arrived on mainnet' },
  ];
  const title = d.persona?.title ?? '';
  const ach = earnedIds(d);
  const at = ach.length ? { title: 136, stats: 330, statH: 160 } : { title: 152, stats: 300, statH: 190 };
  const season = d.season.id.replace(/^s/i, '').toUpperCase();
  return (
    <div style={{ display: 'flex', position: 'relative', width: 1200, height: 630, overflow: 'hidden', background: '#FFFFFF', color: INK, fontFamily: 'Pretendard' }}>
      {/* the grid, a line every 75px, under the glows */}
      {Array.from({ length: 16 }, (_, i) => <div key={`v${i}`} style={{ display: 'flex', position: 'absolute', left: i * 75, top: 0, width: 1, height: 630, background: GRID }} />)}
      {Array.from({ length: 9 }, (_, i) => <div key={`h${i}`} style={{ display: 'flex', position: 'absolute', top: i * 75, left: 0, width: 1200, height: 1, background: GRID }} />)}
      <div style={{ display: 'flex', position: 'absolute', top: 0, left: 0, width: 1200, height: 630, backgroundImage: GLOWS }} />

      {/* the badge on its rings, right */}
      <div style={{ display: 'flex', position: 'absolute', right: -35, top: 40, width: 470, height: 470, borderRadius: 999, border: `2px solid ${LINE}` }} />
      <div style={{ display: 'flex', position: 'absolute', right: 15, top: 90, width: 370, height: 370, borderRadius: 999, border: '2px solid #D2CEE6' }} />
      <Grid art={personaBadge(d.persona?.id ?? '', 12)} style={{ position: 'absolute', right: 56, top: 131 }} />

      <div style={{ display: 'flex', position: 'absolute', top: 40, left: 64, right: 64, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Grid art={logoArt(2)} />
          <div style={{ display: 'flex', fontSize: 34, fontWeight: 800, letterSpacing: '-0.03em' }}>Realm Wrapped</div>
        </div>
        {/* the final recap says so, in the same spot */}
        <div style={{ display: 'flex', marginRight: 380, padding: '10px 20px', borderRadius: 999, ...(d.final ? { background: VIOLET, color: '#FFFFFF' } : { background: '#FFFFFF', color: VIOLET, border: `2px solid ${LINE}` }), fontSize: 24, fontWeight: 800, letterSpacing: '0.05em' }}>
          {d.final ? `SEASON ${season} · FINAL` : `MAINNET SEASON ${season}`}
        </div>
      </div>

      <div style={{ display: 'flex', position: 'absolute', top: at.title, left: 64, right: 400, fontSize: ogPersonaSize(title) + 8, lineHeight: 1, fontWeight: 800, letterSpacing: '-0.04em', whiteSpace: 'nowrap' }}>{title}</div>

      {ach.length > 0 && (
        <div style={{ display: 'flex', position: 'absolute', top: 236, left: 64, right: 400, alignItems: 'center', gap: 10 }}>
          {ach.slice(0, OG_ACH_MAX).map((id) => (
            <div key={id} style={{ display: 'flex', padding: 6, borderRadius: 10, background: '#0C1230' }}>
              <Grid art={achievementIcon(id, 4)} />
            </div>
          ))}
          {ach.length > OG_ACH_MAX && <div style={{ display: 'flex', fontSize: 26, fontWeight: 800 }}>{`+${ach.length - OG_ACH_MAX}`}</div>}
          <div style={{ display: 'flex', marginLeft: 8, fontSize: 24, fontWeight: 600, color: INK_2, whiteSpace: 'nowrap' }}>{achievementsOfText(ach.length)}</div>
        </div>
      )}

      <div style={{ display: 'flex', position: 'absolute', top: at.stats, left: 64, right: 380, gap: 14 }}>
        {stats.map((s, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, flexBasis: 0, minWidth: 0, height: at.statH, padding: '22px 20px', borderRadius: 24, ...(i === 0 ? { backgroundImage: COLOR_CARD, color: '#FFFFFF' } : { background: '#FFFFFF', border: `2px solid ${LINE}` }) }}>
            <div style={{ display: 'flex', fontSize: ogValueSize(s.value) - 24, lineHeight: 1, fontWeight: 800, letterSpacing: '-0.04em', whiteSpace: 'nowrap', color: i === 0 ? '#FFFFFF' : i === 1 ? VIOLET : '#0E93D3' }}>{s.value}</div>
            <div style={{ display: 'flex', marginTop: 'auto', fontSize: 22, lineHeight: 1.1, fontWeight: 600, color: i === 0 ? '#FFFFFF' : INK_2, whiteSpace: 'nowrap' }}>{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Pixel art as rows of divs: Satori draws neither grid nor SVG data images reliably. */
function Grid({ art, style }: { art: Art; style?: React.CSSProperties }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', ...style }}>
      {art.rows.map((row, ri) => (
        <div key={ri} style={{ display: 'flex' }}>
          {row.map((bg, ci) => <div key={ci} style={{ display: 'flex', width: art.p, height: art.p, background: bg }} />)}
        </div>
      ))}
    </div>
  );
}
