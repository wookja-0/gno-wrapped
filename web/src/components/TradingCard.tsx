import type { CSSProperties, ReactNode } from 'react';
import { achievementIcon, achievementIconRows, artSvg, exportStars, PERSONA_IDS, personaBadge, personaBadgeRows, pix, type PersonaColors } from '@/lib/art';
import { RARITY_COLORS, type AchievementId, type Rarity } from '@/lib/wrapped';
import { Pixel, PixelFoil, PixelImg, Wordmark } from './pixel';

/** Display-ready strings for the 1080x1350 trading card ("Download card"), in the visitor's language. */
export interface CardVM {
  seasonTag: string; // "SEASON 1" / "SEASON 1 · FINAL"
  seasonCode: string; // "S1", for the rarity mark
  persona: { id: string; title: string; line: string };
  colors: PersonaColors;
  rarity?: Rarity; // the persona's, by its share of addresses: the frame and the mark
  personaNote?: string; // "4.5% of addresses got this persona"
  rankNote?: string; // "Top 6% of Realm Hoppers"
  stats: { label: string; value: string }[]; // three
  achievements: { id: AchievementId; rarity?: Rarity }[];
  achievementsLabel: string;
  site: string; // the public host
  dataAsOf: string;
}

/** The card itself, without the starry margin of the download: 992x1262, corners of 44. */
export const CARD_W = 992, CARD_H = 1262, CARD_R = 44;
const FRAME = 12; // the frame around the face, in its rarity's metal

// pixel metals: hard-edged bands, so the frame reads as pixel art rather than a smooth gradient
const METAL: Record<Exclude<Rarity, 'common'>, string[]> = {
  legendary: ['#FFF3C4', '#FFD166', '#C98A12', '#FFD166'],
  epic: ['#EDE4FF', '#B48CFF', '#6B4DFF', '#B48CFF'],
  rare: ['#EEF5FF', '#9CC2FF', '#4A78C8', '#9CC2FF'],
};
const bands = (cs: string[]) => {
  const all = [...cs, ...cs, cs[0]];
  return `linear-gradient(135deg, ${all.map((c, i) => `${c} ${(i * 100) / all.length}% ${((i + 1) * 100) / all.length}%`).join(', ')})`;
};
const frameFill = (r: Rarity | undefined, c: PersonaColors) => (r && r !== 'common' ? bands(METAL[r]) : c.mid);

// the rarity mark's gem, 7x7: light, mid and dark facets
const GEM = ['...a...', '..aab..', '.aabbb.', 'abbbbbc', '.bbbbc.', '..bcc..', '...c...'];
const GEM_COLORS: Record<Rarity, Record<string, string>> = {
  legendary: { a: '#FFF3C4', b: '#FFD166', c: '#C98A12' },
  epic: { a: '#EDE4FF', b: '#B48CFF', c: '#6B4DFF' },
  rare: { a: '#EEF5FF', b: '#5AA2FF', c: '#2F5FB0' },
  common: { a: '#E3E9FF', b: '#8A95C2', c: '#4C5584' },
};

/** "S1 · EPIC" with its gem, in the card's corner, like a set mark. */
function RarityMark({ code, r, lite }: { code: string; r: Rarity; lite?: boolean }) {
  const gem = pix(GEM, GEM_COLORS[r], 5);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 18px 8px 12px', borderRadius: 14, background: '#0A1030', border: `3px solid ${RARITY_COLORS[r]}` }}>
      {lite ? <PixelImg art={gem} /> : <Pixel art={gem} />}
      <span style={{ fontFamily: "'Silkscreen', monospace", fontSize: 24, letterSpacing: '0.06em', color: RARITY_COLORS[r] }}>{code} · {r.toUpperCase()}</span>
    </div>
  );
}

// the back's weave: all nine persona badges, three by three, every other row shifted half a step.
// A lite back reads it from --gw-weave, set once by whatever holds many cards (the intro's ring).
export const WEAVE = (() => {
  const step = 120, arts = PERSONA_IDS.map((id, i) => ({ art: personaBadge(id, 3), x: (i % 3) * step + (Math.floor(i / 3) % 2 ? step / 2 : 0) + 24, y: Math.floor(i / 3) * step + 24 }));
  return `url("${artSvg(arts, step * 3, step * 3)}")`;
})();

/** The card's outline: a frame in its rarity's metal around a dark face, corners of CARD_R. */
function Frame({ vm, background, children }: { vm: CardVM; background: string; children: ReactNode }) {
  const c = vm.colors;
  return (
    <div style={{ position: 'relative', width: CARD_W, height: CARD_H, borderRadius: CARD_R, background: frameFill(vm.rarity, c), boxShadow: '0 0 0 4px #050A24', overflow: 'hidden', color: '#F4F6FF', fontFamily: "'Archivo', system-ui, sans-serif" }}>
      <div style={{ position: 'absolute', inset: FRAME, borderRadius: CARD_R - FRAME, background, boxShadow: `inset 0 0 0 4px ${c.edge}, inset 0 0 0 7px #050A24`, overflow: 'hidden' }}>
        {children}
      </div>
    </div>
  );
}

/**
 * The recap as a collectible card, 1080x1350 (a 4:5 feed image), for "Download card". Static capture
 * target like SummaryExport: the foil is drawn still. No address and no exact arrival order: it's
 * made to be posted.
 */
export function TradingCard({ vm }: { vm: CardVM }) {
  return (
    <div style={{ position: 'relative', width: 1080, height: 1350, overflow: 'hidden', background: '#0A1030' }}>
      {exportStars.slice(0, 50).map((st, i) => (
        <div key={i} style={{ position: 'absolute', left: st.x, top: Math.round(st.y * 0.8), width: st.s, height: st.s, background: st.c, opacity: st.o }} />
      ))}
      <div style={{ position: 'absolute', left: 44, top: 44 }}><CardFace vm={vm} /></div>
    </div>
  );
}

const WIN = { top: 92, h: 540 }; // the art window, inside the frame
const WIN_STARS = exportStars.slice(50, 66).map((s) => ({ x: Math.round((s.x / 1080) * 880) + 6, y: Math.round((s.y / 1680) * (WIN.h - 40)) + 10, s: s.s * 2 }));
// a pixel ellipse under the badge, widest at the bottom
const PEDESTAL = [[200, 0], [280, 8], [328, 16], [352, 24]] as const;

/**
 * The front of the card (CARD_W x CARD_H): in the download, and on the recap as LiveCard. `live`
 * adds the pixel foils for the Tilt around it to move; the download, which can't move, has only a
 * faint sheen (its frame and mark carry the rarity). `lite` draws the pixel art as images and leaves
 * the foils out, for many cards at once (the intro's ring): a few dozen elements instead of a thousand.
 */
export function CardFace({ vm, live = false, lite = false }: { vm: CardVM; live?: boolean; lite?: boolean }) {
  const Px = lite ? PixelImg : Pixel;
  const c = vm.colors;
  const titleSize = vm.persona.title.length > 14 ? 78 : 96;
  const card = `linear-gradient(160deg, ${c.deep} 0%, #0D1440 58%, #0A1030 100%)`;
  return (
    <Frame vm={vm} background={card}>
      {!live && <div style={{ position: 'absolute', inset: 0, opacity: 0.1, mixBlendMode: 'screen', background: 'repeating-linear-gradient(115deg, #FF5FA2 0 40px, #FFD166 40px 80px, #5BD15B 80px 120px, #3D8BFF 120px 160px, #9B6BFF 160px 200px)' }} />}

      <div style={{ position: 'absolute', top: 26, left: 40, right: 40, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontFamily: "'Silkscreen', monospace", fontSize: 30, letterSpacing: '0.06em', color: c.hi }}>GNO WRAPPED</span>
        <span style={{ padding: '10px 20px', borderRadius: 999, background: c.mid, color: '#0A0F2E', fontFamily: "'Silkscreen', monospace", fontSize: 24, letterSpacing: '0.04em' }}>{vm.seasonTag}</span>
      </div>

      {/* the art window: rays, stars and a pedestal behind the badge */}
      <div style={{
        position: 'absolute', top: WIN.top, left: 40, right: 40, height: WIN.h, borderRadius: 28, border: `4px solid ${c.edge}`, overflow: 'hidden',
        background: [
          `radial-gradient(circle at 50% 46%, ${c.mid}70 0%, ${c.mid}00 48%)`,
          `repeating-conic-gradient(from 0deg at 50% 46%, ${c.mid}24 0deg 6deg, ${c.mid}00 6deg 15deg)`,
          `linear-gradient(180deg, ${c.deep} 0%, #0A1030 100%)`,
        ].join(', '),
      }}>
        {WIN_STARS.map((s, i) => <div key={i} style={{ position: 'absolute', left: s.x, top: s.y, width: s.s, height: s.s, background: i % 3 ? '#F4F6FF' : c.hi, opacity: i % 2 ? 0.5 : 0.85 }} />)}
        {PEDESTAL.map(([w, dy]) => <div key={w} style={{ position: 'absolute', left: '50%', bottom: 44 - dy, width: w, height: 8, marginLeft: -w / 2, background: c.dark, opacity: 0.55 }} />)}
        <div style={{ position: 'absolute', left: '50%', top: 34, marginLeft: -216, filter: 'drop-shadow(12px 12px 0 #050A24)' }}>
          <Px art={personaBadge(vm.persona.id, 18)} />
          {live && !lite && <PixelFoil rows={personaBadgeRows(vm.persona.id)} p={18} />}
        </div>
      </div>

      {/* the lower half flows, so a two-line persona line pushes the rest down instead of under */}
      <div style={{ position: 'absolute', top: WIN.top + WIN.h + 24, left: 40, right: 40, bottom: 22, display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: titleSize, lineHeight: 1, fontWeight: 900, letterSpacing: '-0.03em', color: '#FF8A3D' }}>{vm.persona.title}</div>
        <div style={{ marginTop: 12, fontSize: vm.persona.line.length > 46 ? 30 : 36, lineHeight: 1.25, color: '#D3DBF7' }}>{vm.persona.line}</div>
        {vm.rankNote && <div style={{ marginTop: 10, fontSize: 30, fontWeight: 700, color: c.hi }}>{vm.rankNote}</div>}

        <div style={{ marginTop: 22, display: 'flex', gap: 16 }}>
          {vm.stats.map((s) => (
            <div key={s.label} style={{ flex: 1, minWidth: 0, padding: '18px 22px', borderRadius: 22, background: 'rgba(10,16,48,0.72)', border: `2px solid ${c.edge}` }}>
              <div style={{ fontSize: s.value.length > 7 ? 50 : 62, lineHeight: 1, fontWeight: 900, letterSpacing: '-0.03em', whiteSpace: 'nowrap' }}>{s.value}</div>
              <div style={{ marginTop: 8, fontSize: 26, color: '#A3AED6', whiteSpace: 'nowrap' }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 20, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          {vm.achievements.map((a) => (
            <div key={a.id} style={{ padding: 8, borderRadius: 12, background: '#0A1030', border: `3px solid ${a.rarity ? RARITY_COLORS[a.rarity] : '#2A3566'}` }}>
              <div style={{ position: 'relative' }}>
                <Px art={achievementIcon(a.id, 6)} />
                {live && !lite && a.rarity === 'legendary' && <PixelFoil rows={achievementIconRows(a.id)} p={6} />}
              </div>
            </div>
          ))}
          <span style={{ marginLeft: vm.achievements.length ? 6 : 0, fontSize: 24, color: '#C9D3F5' }}>{vm.achievementsLabel}</span>
        </div>

        <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ fontSize: 20, lineHeight: 1.4, color: '#A3AED6' }}>
            <div style={{ fontFamily: "'JetBrains Mono', monospace" }}>{vm.site}</div>
            <div>{vm.dataAsOf}</div>
          </div>
          {vm.rarity && <RarityMark code={vm.seasonCode} r={vm.rarity} lite={lite} />}
        </div>
      </div>
    </Frame>
  );
}

/** The back of the card (CARD_W x CARD_H), for LiveCard: the nine personas woven in their colours. `lite`: as CardFace's. */
export function CardBack({ vm, lite = false }: { vm: CardVM; lite?: boolean }) {
  const c = vm.colors;
  const weave: CSSProperties = { position: 'absolute', inset: 0, backgroundImage: lite ? 'var(--gw-weave)' : WEAVE, backgroundSize: '360px 360px', backgroundPosition: 'center', imageRendering: 'pixelated', opacity: 0.22 };
  return (
    <Frame vm={vm} background={`linear-gradient(160deg, ${c.deep} 0%, #0A1030 100%)`}>
      <div style={weave} />
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 46%, #0A1030f2 0%, #0A1030cc 34%, #0A103000 70%)` }} />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 40, textAlign: 'center', padding: '0 64px' }}>
        <Wordmark p={14} twoLines lite={lite} />
        <span style={{ padding: '12px 26px', borderRadius: 999, background: c.mid, color: '#0A0F2E', fontFamily: "'Silkscreen', monospace", fontSize: 28, letterSpacing: '0.04em' }}>{vm.seasonTag}</span>
        {(vm.rankNote || vm.personaNote) && (
          <div style={{ fontSize: 34, lineHeight: 1.4, color: c.hi }}>
            {vm.rankNote && <div style={{ fontWeight: 800, color: '#F4F6FF' }}>{vm.rankNote}</div>}
            {vm.personaNote && <div>{vm.personaNote}</div>}
          </div>
        )}
        {vm.rarity && <RarityMark code={vm.seasonCode} r={vm.rarity} />}
      </div>
      <div style={{ position: 'absolute', bottom: 40, left: 0, right: 0, textAlign: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: 24, color: '#A3AED6' }}>{vm.site}</div>
    </Frame>
  );
}
