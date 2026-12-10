'use client';

import Link from 'next/link';
import { personaColors } from '@/lib/art';
import { setCardVm } from '@/lib/summary';
import {
  ACHIEVEMENT_ORDER, bucketLabel, chronotype, fmt, hourLabel, localHours, rarityOf, sharePct, tzLabel, tzShift, type AchievementId, type PersonasData,
} from '@/lib/wrapped';
import { LiveCard } from './LiveCard';
import { AchievementIcon, MetricIcon } from './PersonaIcon';
import { useCopy } from './useLocale';
import { useNarrow, useTzOffset } from './useReducedMotion';
import { PathText, Pill } from './web';

/**
 * One persona in detail, as the /personas/<id> page: its card from the season's set beside its rule
 * and how many have it, then how the addresses with it used the season (aggregates from the batch):
 * the medians, the hours they were on chain, the realms they called, the achievements they hold and
 * where they rank.
 */
export function PersonaDetail({ data, id }: { data: PersonasData; id: string }) {
  const c = useCopy();
  const offset = useTzOffset();
  const narrow = useNarrow();
  const list = data.personas;
  const i = list.findIndex((p) => p.id === id);
  const p = list[i];
  if (!p) return null;
  const col = personaColors(id);
  const title = c.personaTitle(id, p.title);
  const share = data.addresses ? p.count / data.addresses : 0;
  const tier = rarityOf(share);
  const s = p.stats;
  const hours = s ? localHours(s.hours, tzShift(offset)) : [];
  const clock = s ? chronotype(hours) : null;
  const maxHour = Math.max(1, ...hours);
  const held = s?.achievements
    ? ACHIEVEMENT_ORDER.filter((a) => s.achievements![a]).map((a) => ({ id: a as AchievementId, n: s.achievements![a]! })).sort((x, y) => y.n - x.n)
    : [];
  const maxBucket = Math.max(1, ...(s?.rank?.buckets.map((b) => b.count) ?? [1]));
  const prev = list[(i - 1 + list.length) % list.length], next = list[(i + 1) % list.length];

  return (
    <article className="gw-pd" style={{ ['--ph' as string]: col.hi, ['--pm' as string]: col.mid, ['--pd' as string]: col.deep, ['--pe' as string]: col.edge }}>
      <div className="gw-pd-top">
        <Link href="/personas" className="gw-ext" style={{ margin: 0 }}>{c.allPersonas}</Link>
        <span className="gw-pd-order">{c.personaOf(i + 1, list.length)}</span>
      </div>

      <header className="gw-pd-head">
        <div className="gw-pd-intro">
          <h1 className="gw-pd-title">{title}</h1>
          <p className="gw-pd-line">{c.personaLine(id, p.line)}</p>
          <div className="gw-pd-rule">{c.personaRule(p.rule)}</div>
          <p className="gw-pd-meta">
            {c.personaOrder(i)} {p.rankBy ? c.rankedByFull(p.rankBy) : c.noRanking(id)}
          </p>
          <p className="gw-pd-share">
            <Pill>{c.rarity(tier)}</Pill>
            <span>{c.shareOfAddresses(share * 100, p.count)}</span>
          </p>
        </div>
        <div className="gw-pd-card">
          <LiveCard vm={setCardVm(c, data, p)} label={c.setCardOpen(title)} title={c.setCardTitle} width={narrow ? 240 : 280} />
        </div>
      </header>

      {s ? (
        <section className="gw-pd-section" aria-labelledby="gw-pd-stats">
          <h2 className="gw-h2 gw-pd-h2" id="gw-pd-stats">{c.statsTitle(id, p.title)}</h2>
          <div className="gw-pd-tiles">
            <div className="gw-stat"><MetricIcon id="addresses" /><div className="gw-stat-value">{fmt(p.count)}</div><div className="gw-stat-label">{c.setAddresses}</div></div>
            <div className="gw-stat"><MetricIcon id="transactions" /><div className="gw-stat-value">{fmt(s.medianTxs)}</div><div className="gw-stat-label">{c.medianTxs}</div></div>
            <div className="gw-stat"><MetricIcon id="days" /><div className="gw-stat-value">{fmt(s.medianDays)}</div><div className="gw-stat-label">{c.medianDays}</div></div>
            {clock && <div className="gw-stat"><MetricIcon id="time" /><div className="gw-stat-value gw-stat-long">{c.chronotype(clock.id)}</div><div className="gw-stat-label">{c.busiestTime}</div></div>}
          </div>

          <div className="gw-pd-grid">
            {hours.some((h) => h > 0) && (
              <div className="gw-pd-panel">
                <h3 className="gw-pd-sub">{c.pdHours(tzLabel(offset))}</h3>
                <ol className="gw-pd-hours" aria-label={c.pdHours(tzLabel(offset))}>
                  {hours.map((n, h) => (
                    <li key={h} title={c.hourText(h, n)}>
                      <i style={{ height: `${Math.max(2, (n / maxHour) * 100)}%` }} />
                      <span className="gw-sr">{c.hourText(h, n)}</span>
                    </li>
                  ))}
                </ol>
                <div className="gw-pd-hours-axis" aria-hidden="true">
                  {[0, 6, 12, 18, 23].map((h) => <span key={h}>{hourLabel(h)}</span>)}
                </div>
              </div>
            )}

            {s.topRealms && s.topRealms.length > 0 && (
              <div className="gw-pd-panel">
                <h3 className="gw-pd-sub">{c.realmsTheyUsed}</h3>
                <ol className="gw-pd-realms">
                  {s.topRealms.map((r, k) => (
                    <li key={r.path}>
                      <span className="gw-pd-rank">{k + 1}</span>
                      <PathText path={r.path} max={34} narrowMax={22} className="gw-path-row" />
                      <span className="gw-pd-count">{c.ofThem(r.addresses)}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>

          {held.length > 0 && (
            <div className="gw-pd-block">
              <h3 className="gw-pd-sub">{c.achievementsTheyHold}</h3>
              <ul className="gw-pd-held">
                {held.map((a) => (
                  <li key={a.id}>
                    <AchievementIcon id={a.id} size={44} />
                    <div className="gw-pd-held-text">
                      <span className="gw-pd-held-name">{c.achievement(a.id).title}</span>
                      <span className="gw-pd-held-rule">{c.achievement(a.id).rule}</span>
                    </div>
                    <span className="gw-pd-bar"><i style={{ width: `${(a.n / s.addresses) * 100}%` }} /></span>
                    <span className="gw-pd-count">{c.heldBy(sharePct(a.n / s.addresses))}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {s.rank && p.rankBy && (
            <div className="gw-pd-block">
              <h3 className="gw-pd-sub">{c.rankedByFull(p.rankBy)}</h3>
              <ul className="gw-pd-spread" aria-label={c.rankedByFull(p.rankBy)}>
                {s.rank.buckets.map((b) => (
                  <li key={b.from}>
                    <span className="gw-mono gw-pd-bucket">{bucketLabel(b)}</span>
                    <span className="gw-pd-bar"><i style={{ width: b.few ? '2%' : `${(b.count / maxBucket) * 100}%` }} /></span>
                    <span className="gw-pd-count">{b.few ? c.fewerThan5 : c.ofThem(b.count)}</span>
                  </li>
                ))}
              </ul>
              <p className="gw-body-strong gw-pd-top10">{c.top10Line(s.rank.top10, p.rankBy)}</p>
            </div>
          )}
          <p className="gw-hint" style={{ marginTop: 20 }}>{c.smallGroups}</p>
        </section>
      ) : <p className="gw-hint">{c.personaStatsNone}</p>}

      <nav className="gw-pd-nav" aria-label={c.allPersonas}>
        <Link href={`/personas/${prev.id}`} className="gw-btn" aria-label={`${c.prevPersona}: ${c.personaTitle(prev.id, prev.title)}`}>← {c.personaTitle(prev.id, prev.title)}</Link>
        <Link href="/" className="gw-btn gw-btn-primary">{c.introPickCta}</Link>
        <Link href={`/personas/${next.id}`} className="gw-btn" aria-label={`${c.nextPersona}: ${c.personaTitle(next.id, next.title)}`}>{c.personaTitle(next.id, next.title)} →</Link>
      </nav>
    </article>
  );
}

/** The page while the persona's numbers load. */
export function PersonaDetailLoading() {
  const c = useCopy();
  return (
    <div className="gw-pd-loading" role="status" aria-live="polite">
      <div className="gw-pd-loading-lines"><i /><i /><i /></div>
      <span className="gw-pd-loading-card" />
      <span className="gw-sr">{c.loadingShort}</span>
    </div>
  );
}
