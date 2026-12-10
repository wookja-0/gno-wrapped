import type { CSSProperties, ReactNode } from 'react';
import { achievementIcon, achievementIconRows, artSvg, logoArt, mix, PERSONA_IDS, personaBadge, personaBadgeRows, pix, type PersonaColors } from '@/lib/art';
import { RARITY_COLORS, type AchievementId, type Rarity } from '@/lib/wrapped';
import { PixelFoil, PixelImg } from './pixel';

/** Display-ready strings for the 1080x1350 trading card ("Download card"), in the visitor's language. */
export interface CardVM {
  seasonTag: string; // "SEASON 1" / "SEASON 1 · FINAL"
  seasonCode: string; // "S1", for the set number
  final?: boolean; // the season has closed: the set mark says so
  persona: { id: string; title: string; line: string };
  colors: PersonaColors;
  rarity?: Rarity; // the persona's, by its share of addresses: the frame, the holo and the mark
  personaNote?: string; // "4.5% of addresses got this persona"
  rankNote?: string; // "Top 6% of Realm Hoppers"
  stats: { label: string; value: string }[]; // three: the first is the card's headline number
  achievements: { id: AchievementId; rarity?: Rarity }[];
  achievementsLabel: string;
  site: string; // the public host
  dataAsOf: string;
}

/** The card itself, without the margin of the download: 992x1262, corners of 44. */
export const CARD_W = 992, CARD_H = 1262, CARD_R = 44;
const FRAME = 22; // the border around the card stock
const FONT = "'Pretendard Variable', Pretendard, system-ui, sans-serif";
const MONO = "'JetBrains Mono', monospace";
const INK = '#141A33';

// the border: persona colour on common cards, a banded finish on rarer ones that suits any persona
const METAL: Record<Exclude<Rarity, 'common'>, string[]> = {
  legendary: ['#FFF3C4', '#FFD166', '#D9A12A', '#FFE7A0'],
  epic: ['#FFD9EC', '#D9C8FF', '#BFE6FF', '#C9F5DF'],
  rare: ['#F7F8FB', '#CDD3DF', '#97A0B2', '#E4E8F0'],
};
const bands = (cs: string[]) => {
  const all = [...cs, ...cs, cs[0]];
  return `linear-gradient(135deg, ${all.map((c, i) => `${c} ${(i * 100) / all.length}% ${((i + 1) * 100) / all.length}%`).join(', ')})`;
};
const border = (r: Rarity | undefined, c: PersonaColors) => (r && r !== 'common' ? bands(METAL[r]) : `linear-gradient(160deg, ${c.mid}, ${c.dark})`);
const holo = (r: Rarity | undefined) => !!r && r !== 'common';

// the set mark's gem, 7x7: light, mid and dark facets
const GEM = ['...a...', '..aab..', '.aabbb.', 'abbbbbc', '.bbbbc.', '..bcc..', '...c...'];
const GEM_COLORS: Record<Rarity, Record<string, string>> = {
  legendary: { a: '#FFF3C4', b: '#FFD166', c: '#C98A12' },
  epic: { a: '#EDE4FF', b: '#B48CFF', c: '#6B4DFF' },
  rare: { a: '#EEF5FF', b: '#5AA2FF', c: '#2F5FB0' },
  common: { a: '#FFFFFF', b: '#8A95C2', c: '#4C5584' },
};

/** "S1 · 004/009" with the rarity's gem: where the persona sits in the season's set. */
function SetMark({ vm, light = false }: { vm: CardVM; light?: boolean }) {
  const n = PERSONA_IDS.indexOf(vm.persona.id) + 1;
  const gem = pix(GEM, GEM_COLORS[vm.rarity ?? 'common'], 4);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <PixelImg art={gem} />
      <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 21, letterSpacing: '0.02em', color: light ? '#FFFFFF' : INK, whiteSpace: 'nowrap' }}>
        {vm.seasonCode}{vm.final ? ' FINAL' : ''} · {n > 0 ? String(n).padStart(3, '0') : '???'}/{String(PERSONA_IDS.length).padStart(3, '0')}{vm.rarity ? ` · ${vm.rarity.toUpperCase()}` : ''}
      </span>
    </div>
  );
}

/** The card's outline: a border in its rarity's colours around the card stock, corners of CARD_R. */
function Frame({ vm, stock, children }: { vm: CardVM; stock: string; children: ReactNode }) {
  return (
    <div style={{ position: 'relative', width: CARD_W, height: CARD_H, borderRadius: CARD_R, background: border(vm.rarity, vm.colors), overflow: 'hidden', color: INK, fontFamily: FONT, textAlign: 'left' }}>
      <div style={{ position: 'absolute', inset: FRAME, borderRadius: CARD_R - FRAME, background: stock, boxShadow: 'inset 0 0 0 2px rgba(20,26,51,0.18)', overflow: 'hidden' }}>
        {children}
      </div>
    </div>
  );
}

/**
 * The recap as a collectible card, 1080x1350 (a 4:5 feed image), for "Download card". Static capture
 * target: the holo is drawn still. No address and no exact arrival order: it's made to be posted.
 */
export function TradingCard({ vm }: { vm: CardVM }) {
  const c = vm.colors;
  return (
    <div style={{ position: 'relative', width: 1080, height: 1350, overflow: 'hidden', background: [
      `radial-gradient(60% 45% at 50% 45%, ${mix(c.hi, '#FFFFFF', 0.3)}, transparent 75%)`,
      'linear-gradient(rgba(40,30,90,0.06) 1px, transparent 1px) 0 0 / 72px 72px',
      'linear-gradient(90deg, rgba(40,30,90,0.06) 1px, transparent 1px) 0 0 / 72px 72px',
      '#FAFAFD',
    ].join(', ') }}>
      <div style={{ position: 'absolute', left: 44, top: 44, borderRadius: CARD_R, boxShadow: `0 40px 70px -30px ${c.deep}99` }}><CardFace vm={vm} /></div>
    </div>
  );
}

const WIN = { top: 108, h: 580 }; // the art window, inside the stock
const P = 18; // the badge's pixel size in the window: 432 px

/**
 * The front of the card (CARD_W x CARD_H), laid out like a collectible card: name and headline number,
 * the art window, a caption strip, two stat rows, the achievements, flavour text and the set mark.
 * In the download, and on the recap as LiveCard. `live` adds the pixel foil for the Tilt around it to
 * move; `lite` leaves the foil out, for many cards at once. The art is drawn as images (one per
 * piece), which stay seamless when the card is scaled down.
 */
export function CardFace({ vm, live = false, lite = false }: { vm: CardVM; live?: boolean; lite?: boolean }) {
  const c = vm.colors;
  const [head, ...rows] = vm.stats;
  const titleSize = vm.persona.title.length > 14 ? 54 : 64;
  const stock = `linear-gradient(175deg, ${mix(c.hi, '#FFFFFF', 0.55)} 0%, ${mix(c.hi, '#FFFFFF', 0.25)} 100%)`;
  const rule = `2px solid ${c.dark}33`;
  const caption = vm.rankNote ?? vm.personaNote;
  return (
    <Frame vm={vm} stock={stock}>
      {/* name bar: the persona's name, the headline number on the right */}
      <div style={{ position: 'absolute', top: 18, left: 34, right: 34, height: 74, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 20 }}>
        <span style={{ fontSize: titleSize, lineHeight: 1, fontWeight: 800, letterSpacing: '-0.035em', whiteSpace: 'nowrap' }}>{vm.persona.title}</span>
        {head && (
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, whiteSpace: 'nowrap' }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: c.dark }}>{head.label}</span>
            <span style={{ fontSize: 60, lineHeight: 1, fontWeight: 800, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>{head.value}</span>
          </div>
        )}
      </div>

      {/* the art window: the persona's colour, rays and a floor under the badge */}
      <div style={{
        position: 'absolute', top: WIN.top, left: 32, right: 32, height: WIN.h, overflow: 'hidden',
        border: `6px solid ${c.dark}`, boxShadow: `inset 0 0 0 3px ${mix(c.hi, '#FFFFFF', 0.5)}`,
        background: [
          `radial-gradient(circle at 50% 44%, ${c.hi}CC 0%, ${c.hi}00 42%)`,
          `repeating-conic-gradient(from 0deg at 50% 44%, ${c.hi}33 0deg 7deg, ${c.hi}00 7deg 18deg)`,
          `linear-gradient(180deg, ${c.mid} 0%, ${c.dark} 100%)`,
        ].join(', '),
      }}>
        {/* holo cards shine behind the art, like the real thing */}
        {holo(vm.rarity) && <div style={{ position: 'absolute', inset: 0, opacity: 0.22, mixBlendMode: 'screen', background: 'repeating-linear-gradient(115deg, #FF5FA2 0 36px, #FFD166 36px 72px, #5BD15B 72px 108px, #3DD6FF 108px 144px, #9B6BFF 144px 180px)' }} />}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 108, background: `repeating-linear-gradient(90deg, ${c.deep}55 0 24px, ${c.deep}33 24px 48px)`, borderTop: `6px solid ${c.deep}66` }} />
        {/* a stepped shadow on the floor */}
        {[[252, 0], [360, 9], [288, 18]].map(([w, dy]) => <div key={dy} style={{ position: 'absolute', left: '50%', top: 54 + 24 * P - 12 + dy, width: w, height: 9, marginLeft: -w / 2, background: c.deep, opacity: 0.5 }} />)}
        <div style={{ position: 'absolute', left: '50%', top: 54, marginLeft: -(24 * P) / 2 }}>
          <PixelImg art={personaBadge(vm.persona.id, P)} />
          {live && !lite && <PixelFoil rows={personaBadgeRows(vm.persona.id)} p={P} />}
        </div>
      </div>

      {/* caption strip under the window */}
      {caption && (
        <div style={{ position: 'absolute', top: WIN.top + WIN.h + 10, left: 72, right: 72, height: 42, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 6, background: border(vm.rarity, c), fontSize: 21, fontWeight: 700, color: holo(vm.rarity) ? INK : '#FFFFFF', whiteSpace: 'nowrap' }}>
          {caption}
        </div>
      )}

      {/* the lower half flows, so a longer flavour line pushes the rest down instead of under */}
      <div style={{ position: 'absolute', top: WIN.top + WIN.h + 70, left: 40, right: 40, bottom: 22, display: 'flex', flexDirection: 'column' }}>
        {rows.map((s) => (
          <div key={s.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '18px 0', borderBottom: rule }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 30, fontWeight: 700 }}>
              <span style={{ width: 22, height: 22, borderRadius: 99, background: c.mid, boxShadow: `inset 0 0 0 3px ${c.dark}` }} />
              {s.label}
            </span>
            <span style={{ fontSize: 46, lineHeight: 1, fontWeight: 800, letterSpacing: '-0.03em', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{s.value}</span>
          </div>
        ))}

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '16px 0', borderBottom: rule, minHeight: 56 }}>
          {vm.achievements.map((a) => (
            <div key={a.id} style={{ position: 'relative', padding: 6, borderRadius: 10, background: '#0C1230', boxShadow: `inset 0 0 0 3px ${a.rarity && a.rarity !== 'common' ? RARITY_COLORS[a.rarity] : '#0C1230'}` }}>
              <div style={{ position: 'relative' }}>
                <PixelImg art={achievementIcon(a.id, 5)} />
                {live && !lite && a.rarity === 'legendary' && <PixelFoil rows={achievementIconRows(a.id)} p={5} />}
              </div>
            </div>
          ))}
          <span style={{ marginLeft: vm.achievements.length ? 'auto' : 0, fontSize: 22, fontWeight: 600, color: c.dark, whiteSpace: 'nowrap' }}>{vm.achievementsLabel}</span>
        </div>

        <div style={{ marginTop: 18, fontSize: vm.persona.line.length > 46 ? 25 : 28, lineHeight: 1.4, fontWeight: 500, color: mix(INK, c.dark, 0.35) }}>{vm.persona.line}</div>

        <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ fontSize: 18, lineHeight: 1.45, color: mix(INK, c.dark, 0.5) }}>
            <div style={{ fontFamily: MONO, fontWeight: 700 }}>{vm.site}</div>
            <div>{vm.dataAsOf}</div>
          </div>
          <SetMark vm={vm} />
        </div>
      </div>
    </Frame>
  );
}

// the back's weave: all nine persona badges, three by three, every other row shifted half a step
const WEAVE = (() => {
  const step = 120, arts = PERSONA_IDS.map((id, i) => ({ art: personaBadge(id, 3), x: (i % 3) * step + (Math.floor(i / 3) % 2 ? step / 2 : 0) + 24, y: Math.floor(i / 3) * step + 24 }));
  return `url("${artSvg(arts, step * 3, step * 3)}")`;
})();

/** The back of the card (CARD_W x CARD_H), for LiveCard: the nine personas woven in the card's colour, the name in the middle. */
export function CardBack({ vm }: { vm: CardVM; lite?: boolean }) {
  const c = vm.colors;
  const weave: CSSProperties = { position: 'absolute', inset: 0, backgroundImage: WEAVE, backgroundSize: '360px 360px', backgroundPosition: 'center', imageRendering: 'pixelated', opacity: 0.3 };
  return (
    <Frame vm={vm} stock={`linear-gradient(160deg, ${c.mid} 0%, ${c.dark} 60%, ${c.deep} 100%)`}>
      <div style={weave} />
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 48%, ${c.deep}F2 0%, ${c.deep}CC 30%, ${c.deep}00 68%)` }} />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 30, textAlign: 'center', padding: '0 72px', color: '#FFFFFF' }}>
        <PixelImg art={logoArt(8, true)} />
        <span style={{ fontSize: 80, lineHeight: 0.95, fontWeight: 800, letterSpacing: '-0.04em' }}>Realm Wrapped</span>
        <span style={{ padding: '10px 24px', borderRadius: 999, background: '#FFFFFF', color: c.dark, fontSize: 26, fontWeight: 800, letterSpacing: '0.06em' }}>{vm.seasonTag}</span>
        {(vm.rankNote || vm.personaNote) && (
          <div style={{ fontSize: 32, lineHeight: 1.4, color: mix(c.hi, '#FFFFFF', 0.4) }}>
            {vm.rankNote && <div style={{ fontWeight: 800, color: '#FFFFFF' }}>{vm.rankNote}</div>}
            {vm.personaNote && <div>{vm.personaNote}</div>}
          </div>
        )}
        <SetMark vm={vm} light />
      </div>
      <div style={{ position: 'absolute', bottom: 40, left: 0, right: 0, textAlign: 'center', fontFamily: MONO, fontSize: 22, color: mix(c.hi, '#FFFFFF', 0.3) }}>{vm.site}</div>
    </Frame>
  );
}
