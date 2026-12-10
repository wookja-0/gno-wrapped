import { achievementIcon, logoArt, metricIcon, personaBadge, personaColors, type MetricId } from '@/lib/art';
import type { AchievementId, Persona } from '@/lib/wrapped';
import { PixelImg } from './pixel';

/** Display-ready strings for the 1080x1920 "Download image" frame (built like SummaryCard's). */
export interface SummaryVM {
  seasonPill: string;
  final?: boolean;
  copy?: { persona: string; topRealm: string; footer: string }; // in the visitor's language
  persona: Persona;
  stats: { label: string; value: string; icon?: MetricId }[];
  topRealm: { path: string; detail: string } | null;
  dataAsOf: string;
  achievements?: { ids: AchievementId[]; label: string }; // earned, in collection order
}

const FONT = "'Pretendard Variable', Pretendard, system-ui, sans-serif";
const MONO = "'JetBrains Mono', monospace";
const INK = '#0B1020', INK_2 = '#363D54', LINE = '#E6E4F0', VIOLET = '#6E56F0';
// the site's hero: a faint grid with soft pink and sky glows on white
const HERO = [
  'radial-gradient(45% 30% at 8% 40%, rgba(255,170,230,0.45), transparent 70%)',
  'radial-gradient(45% 30% at 92% 30%, rgba(120,215,255,0.42), transparent 70%)',
  'linear-gradient(rgba(40,30,90,0.06) 1px, transparent 1px) 0 0 / 80px 80px',
  'linear-gradient(90deg, rgba(40,30,90,0.06) 1px, transparent 1px) 0 0 / 80px 80px',
  '#FFFFFF',
].join(', ');
const NUM = ['#FFFFFF', VIOLET, '#0E93D3', '#E2457A', INK];

/** Static capture target: no animation, final values only. No address: it's made to be shared. */
export function SummaryExport({ vm }: { vm: SummaryVM }) {
  const titleSize = vm.persona.title.length > 14 ? 92 : 116;
  const col = personaColors(vm.persona.id);
  const ach = vm.achievements?.ids ?? [];
  return (
    <div style={{ position: 'relative', width: 1080, height: 1920, overflow: 'hidden', background: '#FAFAFD', color: INK, fontFamily: FONT }}>
      {/* the hero: brand, season, badge, persona */}
      <div style={{ position: 'absolute', left: 24, right: 24, top: 24, height: 960, borderRadius: 56, background: HERO, border: `2px solid ${LINE}`, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 56, left: 64, right: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <PixelImg art={logoArt(2)} />
            <span style={{ fontSize: 40, fontWeight: 800, letterSpacing: '-0.03em' }}>Realm Wrapped</span>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <span style={{ padding: '12px 22px', borderRadius: 999, background: '#FFFFFF', border: `2px solid ${LINE}`, color: VIOLET, fontSize: 24, fontWeight: 800, letterSpacing: '0.05em' }}>{vm.seasonPill}</span>
            {vm.final && <span style={{ padding: '12px 22px', borderRadius: 999, background: VIOLET, color: '#FFFFFF', fontSize: 24, fontWeight: 800, letterSpacing: '0.05em' }}>FINAL</span>}
          </div>
        </div>

        <div style={{ position: 'absolute', top: 150, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
          {[480, 400].map((d, i) => (
            <div key={d} style={{ position: 'absolute', top: 210 - d / 2, left: '50%', marginLeft: -d / 2, width: d, height: d, borderRadius: 999, border: `2px solid ${i ? '#D2CEE6' : LINE}` }} />
          ))}
          <div style={{ position: 'relative', marginTop: 66, filter: `drop-shadow(10px 10px 0 ${col.hi})` }}><PixelImg art={personaBadge(vm.persona.id, 12)} /></div>
        </div>

        <div style={{ position: 'absolute', top: 604, left: 48, right: 48, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <p style={{ margin: 0, fontSize: 36, fontWeight: 700, color: INK_2 }}>{vm.copy?.persona ?? 'Your season persona'}</p>
          <p style={{ margin: '6px 0 0', fontSize: titleSize, lineHeight: 1, fontWeight: 800, letterSpacing: '-0.04em' }}>{vm.persona.title}</p>
          <p style={{ margin: '20px 0 0', maxWidth: 860, fontSize: 36, lineHeight: 1.35, color: INK_2 }}>{vm.persona.line}</p>
          {ach.length > 0 && (
            <div style={{ marginTop: 28, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 10 }}>
              {ach.map((id) => (
                <div key={id} style={{ display: 'flex', padding: 7, borderRadius: 12, background: '#0C1230' }}>
                  <PixelImg art={achievementIcon(id, 5)} />
                </div>
              ))}
              <span style={{ marginLeft: 6, fontSize: 28, fontWeight: 600, color: INK_2, whiteSpace: 'nowrap' }}>{vm.achievements!.label}</span>
            </div>
          )}
        </div>
      </div>

      {/* the numbers: the first card in colour, the rest with coloured numbers */}
      <div style={{ position: 'absolute', top: 1012, left: 64, right: 64, display: 'flex', flexWrap: 'wrap', gap: 20 }}>
        {vm.stats.map((s, i) => (
          // an odd last card takes the whole row
          <div key={i} style={{
            position: 'relative', width: i === vm.stats.length - 1 && vm.stats.length % 2 ? '100%' : 466, height: 150, boxSizing: 'border-box', padding: '24px 30px', borderRadius: 30, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
            ...(i === 0
              ? { background: 'radial-gradient(80% 80% at 100% 0%, rgba(255,255,255,0.3), transparent 60%), linear-gradient(150deg, #8B74FF 0%, #6E56F0 55%, #13A2E2 120%)', color: '#FFFFFF' }
              : { background: '#FFFFFF', border: `2px solid ${LINE}`, boxShadow: '0 12px 32px -12px rgba(40,30,90,0.16)' }),
          }}>
            {s.icon && <div style={{ position: 'absolute', top: 22, right: 22, display: 'flex', padding: 8, borderRadius: 14, background: i === 0 ? 'rgba(255,255,255,0.2)' : '#0C1230' }}><PixelImg art={metricIcon(s.icon, 4)} /></div>}
            <div style={{ fontSize: s.value.length <= 7 ? 62 : s.value.length <= 10 ? 52 : 42, lineHeight: 1, fontWeight: 800, letterSpacing: '-0.035em', whiteSpace: 'nowrap', color: NUM[Math.min(i, NUM.length - 1)] }}>{s.value}</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: i === 0 ? '#FFFFFF' : INK }}>{s.label}</div>
          </div>
        ))}
        {vm.topRealm && (
          <div style={{ width: '100%', boxSizing: 'border-box', padding: '26px 30px', borderRadius: 30, background: '#0B0B18', color: '#F3F5FB', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 26, color: '#B9B4D6' }}>{vm.copy?.topRealm ?? 'Top realm'}</div>
            <div style={{ fontFamily: MONO, fontWeight: 600, fontSize: 30, color: '#C9BEFF', wordBreak: 'break-all' }}>{vm.topRealm.path}</div>
            <div style={{ fontSize: 30, fontWeight: 700 }}>{vm.topRealm.detail}</div>
          </div>
        )}
      </div>

      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 52, textAlign: 'center', fontSize: 24, color: '#5C6580' }}>
        {vm.copy?.footer ?? `Data as of ${vm.dataAsOf} · Built from public on-chain data`}
      </div>
    </div>
  );
}
