'use client';

import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { personaBadge, personaColors, type MetricId } from '@/lib/art';
import { cardVm, exportVm, seasonPill, summaryStats, validSeason } from '@/lib/summary';
import {
  ACHIEVEMENT_ORDER, builderCards, nextUp, timeline, downloadFilename, fmt, fmtGas, gasPerTx,
  gnoscanAccount, gnoscanRealm, gnoscanTx, rarityOf, realmShortName, seasonDays, shareLink, type SeasonShares, shortAddress, slideIds, validate, xIntentUrl, type WrappedData,
} from '@/lib/wrapped';
import { personaIn } from '@/lib/i18n';
import Link from 'next/link';
import { ActivityCalendar } from './ActivityCalendar';
import { CompareForm } from './CompareForm';
import { DiscordIcon, XIcon } from './BrandIcons';
import { Tilt } from './Tilt';
import { Flip } from './Flip';
import { LiveCard } from './LiveCard';
import { MiniBars, MiniTrack } from './StatViz';
import { PixelImg } from './pixel';
import { TradingCard } from './TradingCard';
import { useSpotlight } from './Spotlight';
import { ClockCard } from './HourlyChart';
import { SeasonCountdown } from './SeasonCountdown';
import { StoryMode } from './StoryMode';
import { SinceLastVisit } from './SinceLastVisit';
import { SummaryExport } from './SummaryExport';
import { WalletForm } from './WalletForm';
import { YearbookCard } from './YearbookCard';
import { AchievementIcon, MetricIcon, PersonaMedal } from './PersonaIcon';
import { useCopy } from './useLocale';
import { useHydrated } from './useReducedMotion';
import { CONFIG } from '@/lib/config';
import { track } from '@/lib/track';
import { Card, CountUp, DataErrorBanner, EXT, ExtLink, Footer, Icon, Nav, PathText, Reveal, SlashWrap, Backdrop, Pill } from './web';

const ORANGE = 'var(--c-coral)';
const noop = () => () => {};
const LINK = ['M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1', 'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'];

// the share card: one width for every screen, so the server's render already fits a phone
const SHARE_CARD_W = 280;

/**
 * Season recap as a scrolling web page. Sections follow the handoff's hide rules (slideIds).
 * Two views: the owner's (/<season>/<address>) and a shared one (/<season>/s/<id>, data.shared), which
 * has no address in any form — no address chip, no Gnoscan account or tx links, no links to realm
 * paths the batch masked — and offers "unwrap your own" instead of the share tools.
 */
export function WrappedPage({ data, ogSrc, shares }: { data: WrappedData; ogSrc: string; shares?: SeasonShares }) {
  const hydrated = useHydrated();
  const c = useCopy();
  const [toast, setToast] = useState('');
  const [newAch, setNewAch] = useState<string[]>([]); // earned since the last visit (SinceLastVisit)
  // story mode: from the hero button, or straight away with ?story in the link (read after hydration)
  const storyInUrl = useSyncExternalStore(noop, () => new URLSearchParams(window.location.search).has('story'), () => false);
  const [story, setStory] = useState<boolean | null>(null); // null = not opened or closed yet
  const errors = useMemo(() => validate(data), [data]);
  const main = useRef<HTMLElement>(null);
  useSpotlight(main, data.persona ? personaColors(data.persona.id).hi : undefined, data.persona ? personaColors(data.persona.id).mid : undefined);
  const season = validSeason(data);
  const show = useMemo(() => new Set(slideIds(data)), [data]);
  const shared = !!data.shared || !data.address;
  const short = shared ? '' : shortAddress(data.address);
  const masked = (path: string) => path.includes('…'); // the batch masks the owner's address in paths
  const persona = personaIn(c, data.persona) ?? { id: '', title: '', line: '' };
  const pc = personaColors(persona.id);
  const personaShare = data.persona ? shares?.personas[data.persona.id] : undefined;
  const link = season ? shareLink(data) : '';
  const pct = data.percentile || 0;

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((t) => (t === msg ? '' : t)), 2200);
  };
  const copy = (text: string, msg: string) => {
    navigator.clipboard?.writeText(text).then(() => flash(msg), () => flash(c.copyFailed));
  };
  // "Download image" (1080x1920) or "Download card" (1080x1350): a hidden frame captured as a PNG
  const download = async (frame: 'summary' | 'card' = 'summary') => {
    const node = document.querySelector<HTMLElement>(`#gw-${frame}-export > div`);
    if (!node || !season) return;
    try {
      await document.fonts.ready;
      const { toPng } = await import('html-to-image');
      const a = document.createElement('a');
      a.href = await toPng(node, { width: 1080, height: frame === 'card' ? 1350 : 1920, pixelRatio: 1, cacheBust: true });
      a.download = frame === 'card' ? downloadFilename(data).replace(/\.png$/, '-card.png') : downloadFilename(data);
      a.click();
      track(frame === 'card' ? 'card' : 'image');
      flash(c.saved(a.download));
    } catch (e) {
      console.error('[Gno Wrapped] download failed', e);
      flash(c.saveFailed);
    }
  };
  const scrollToShare = () => document.getElementById('share')?.scrollIntoView({ behavior: 'smooth' });

  const weekly = data.swaps?.weekly ?? [];
  const busiestIdx = weekly.indexOf(Math.max(...weekly));
  const gas = data.gasFeeGnot || 0;
  const top = data.topRealms?.[0];
  // most-called first when the batch sent the report
  const builder = builderCards(data.builder?.map((r) => r.path) ?? data.deployedRealms ?? []);
  const reportOf = new Map((data.builder ?? []).map((r) => [r.path, r]));
  const defi = c.defiLines(data);
  const pair = c.topPairText(data);
  const gov = c.governanceLines(data);
  const stats = summaryStats(data, c);
  // each headline number's own data, drawn small under it
  const txWeeks = (data.calendar?.daily ?? []).reduce<number[]>((w, n, k) => { w[Math.floor(k / 7)] = (w[Math.floor(k / 7)] ?? 0) + n; return w; }, []);
  // under the number, on every card: a line of context, from copy each language already has
  const statNote = (icon: MetricId) => {
    const t = icon === 'transactions' ? (data.calendar ? `${c.statActiveDays} ${fmt(data.calendar.activeDays)}` : null)
      : icon === 'rank' ? (c.personaRankText(data) ?? (data.persona && ['first-steps', 'validator'].includes(data.persona.id) ? c.noRanking(data.persona.id) : null))
      : icon === 'arrival' ? (c.arrivalText(data) ?? (data.firstTx ? c.arrivedOn(data.firstTx.date, shared) : null))
      : icon === 'swaps' ? (weekly.some(Boolean) && season ? `${c.busiestWeek}${c.week(busiestIdx, season.start)} · ${c.swapsShort(weekly[busiestIdx] ?? 0)}` : null)
      : icon === 'gas' ? c.statGasPer(gasPerTx(data.gasFeeGnot, data.txCount))
      : icon === 'realms' && data.deployedRealms?.length ? realmShortName(data.deployedRealms[0])
      : null;
    return t ? <p className={`gw-stat-note${icon === 'realms' ? ' gw-mono' : ''}`}>{t}</p> : null;
  };
  // beside the number: its own data, small
  const statViz = (icon: MetricId) => {
    if (icon === 'transactions' && txWeeks.some(Boolean)) return <MiniBars values={txWeeks} />;
    if (icon === 'rank') return <MiniTrack at={(data.percentile || 0) / 100} />;
    if (icon === 'arrival' && data.firstTx && season) return <MiniTrack at={data.firstTx.mainnetDay / seasonDays(season)} />;
    if (icon === 'swaps' && data.swaps?.weekly?.some(Boolean)) return <MiniBars values={data.swaps.weekly} />;
    return null;
  };
  const steps = timeline(data, (id) => c.milestone(id), c.firstTransaction);
  const [activePre, activePct, activePost] = c.moreActiveThan(pct);
  const [perTxPre, perTxValue, perTxPost] = c.perTx(gasPerTx(gas, data.txCount));
  const next = nextUp(data); // owner view of a live season only: the batch leaves it out otherwise
  const earned = new Map((data.achievements ?? []).map((a) => [a.id, a]));

  return (
    <div className="gw-page" data-hydrated={hydrated || undefined}>
      <Backdrop />
      {/* hero: persona + headline stats, on the colour card */}
      <Nav short={short || undefined} onShare={scrollToShare} explorer={shared ? undefined : gnoscanAccount(data.address)} />
      <div className="gw-hero-card gw-recap-card">
        <div className="gw-hero">
          <div className="gw-hero-text">
            <Reveal>
              <div className="gw-pills">
                <span className="gw-glass-pill">{seasonPill(season)}</span>
                {data.final && <span className="gw-glass-pill gw-glass-pill-on">FINAL</span>}
                {season && <SeasonCountdown season={season} final={data.final} />}
              </div>
            </Reveal>
            <Reveal delay={80}>
              <h1 className="gw-recap-h">
                <span className="gw-hero-top">{c.seasonPersona(shared)}</span>
                <span className="gw-persona-title">{persona.title}</span>
              </h1>
            </Reveal>
            <Reveal delay={160}><p className="gw-lede">{persona.line}</p></Reveal>
            <Reveal delay={220}>
              <p className="gw-why">
                <span>{c.personaWhy(data)}</span>
                <Link href={persona.id ? `/personas/${persona.id}` : '/personas'} target="_blank" rel="noopener" className="gw-ext">{c.howPersonasWork}</Link>
              </p>
            </Reveal>
            {data.personaRank && (
              <Reveal delay={280}>
                <p className="gw-rank" aria-label="Persona rank">
                  <span className="gw-rank-pos">{c.personaRankText(data)}</span>
                  <span className="gw-rank-top">{c.topPct(data.personaRank)}</span>
                  <span className="gw-rank-by">{c.rankedBy(data.personaRank.metric)}</span>
                </p>
              </Reveal>
            )}
            {season && (
              <Reveal delay={340}>
                <button type="button" className="gw-btn gw-btn-dark gw-story-play" onClick={() => { setStory(true); track('story'); }}>
                  <Icon d={['M7 4.5v15l12-7.5-12-7.5Z']} size={16} />{c.playStory(shared).replace(/^▶\s*/, '')}
                </button>
              </Reveal>
            )}
          </div>
          <Reveal className="gw-hero-badge" delay={200}>
            <Flip
              label={c.flipLabel(persona.title)}
              front={(
                <Tilt shape="orbit" max={14} touch>
                  <PersonaMedal id={persona.id} size={220} label={c.badge(persona.title)} rings />
                </Tilt>
              )}
              back={(
                // the badge's back, like a card's: the persona and its rarity, where this address ranks in it, how many got it
                <div className="gw-badge-back" style={{ ['--ph' as string]: pc.hi, ['--pm' as string]: pc.mid, ['--pd' as string]: pc.dark }}>
                  <div className="gw-bb-head">
                    <PixelImg art={personaBadge(persona.id, 2)} />
                    <strong>{persona.title}</strong>
                    {personaShare !== undefined && <Pill>{c.rarity(rarityOf(personaShare))}</Pill>}
                  </div>
                  {data.personaRank ? (
                    <div className="gw-bb-rank">
                      <span className="gw-bb-pos">{c.rankBig(data.personaRank.rank)}</span>
                      <span className="gw-bb-of">{c.rankOf(data.personaRank.of, persona.id, persona.title)}</span>
                      <MiniTrack at={1 - (data.personaRank.rank - 1) / Math.max(1, data.personaRank.of - 1)} />
                      <span className="gw-bb-note">{c.topPct(data.personaRank)} · {c.rankedBy(data.personaRank.metric)}</span>
                    </div>
                  ) : <p className="gw-bb-note gw-bb-none">{c.noRanking(persona.id)}</p>}
                  {personaShare !== undefined && <p className="gw-bb-share">{c.personaShare(personaShare)}</p>}
                  <span className="gw-bb-flip" aria-hidden="true">↺ {c.flipBack}</span>
                </div>
              )}
            />
            <p className="gw-hint gw-flip-hint">{c.flipHint}</p>
          </Reveal>
        </div>
      </div>

      <main className="gw-main gw-recap" ref={main}>
        {!shared && <SinceLastVisit data={data} onNewAchievements={setNewAch} />}

        <section className="gw-stats" aria-label={c.glance} data-n={stats.length} style={{ ['--cols' as string]: stats.length <= 4 ? stats.length : 3 }}>
          {stats.map((s, i) => (
            <Reveal key={s.label} className="gw-stat" delay={i * 70}>
              <div className="gw-stat-head"><MetricIcon id={s.icon} size={32} /><div className="gw-stat-label">{s.label}</div></div>
              <div className="gw-stat-body">
                <div className={`gw-stat-value ${s.value.length > 9 ? 'gw-stat-long' : ''}`}>{s.value}</div>
                {statViz(s.icon)}
              </div>
              {statNote(s.icon)}
            </Reveal>
          ))}
        </section>

        {season && (
          // the whole collection: earned ones in colour, the rest as grey silhouettes with their rule
          <Reveal as="section" className="gw-achievements" label={c.achievementsTitle}>
            <div className="gw-achievements-head">
              <h2 className="gw-h3">
                {c.achievementsTitle}
                <span className="gw-ach-count">{c.collected(earned.size, ACHIEVEMENT_ORDER.length)}</span>
              </h2>
              <Link href="/personas#achievements" target="_blank" rel="noopener" className="gw-ext" style={{ margin: 0 }}>{c.allAchievements}</Link>
            </div>
            <ul className="gw-ach-list">
              {ACHIEVEMENT_ORDER.map((id, i) => {
                const a = earned.get(id);
                const isNew = newAch.includes(id);
                const share = shares?.achievements[id];
                const tier = share === undefined ? undefined : rarityOf(share);
                const tag = tier && <div className={`gw-rarity gw-rarity-${tier}`}>{c.rarity(tier)} · {c.rarityShare(share!)}</div>;
                if (!a) {
                  return (
                    <Reveal as="li" key={id} className="gw-ach gw-ach-locked" delay={i * 40}>
                      <AchievementIcon id={id} locked />
                      <div style={{ minWidth: 0 }}>
                        <div className="gw-ach-title">{c.achievement(id).title}<span className="gw-sr"> ({c.notEarned})</span></div>
                        <div className="gw-ach-text">{c.achievement(id).rule}</div>
                        {tag}
                      </div>
                    </Reveal>
                  );
                }
                const legendary = tier === 'legendary';
                const holo = tier === 'rare' || tier === 'epic' || legendary; // rare and up tilt with their rarity's foil
                const body = (
                  <>
                    <AchievementIcon id={id} />
                    <div style={{ minWidth: 0 }}>
                      <div className="gw-ach-title">
                        {c.achievement(id)?.title ?? id}
                        {isNew && <span className="gw-ach-newtag">{c.newTag}</span>}
                      </div>
                      <div className="gw-ach-text">{c.achievement(id)?.text(a.value, a.realms)}</div>
                      {tag}
                    </div>
                  </>
                );
                return (
                  <Reveal as="li" key={id} className={['gw-ach', tier ? `gw-ach-${tier}` : '', isNew ? 'gw-ach-new' : ''].join(' ')} delay={i * 40}>
                    {holo ? <Tilt max={8} touch holo={tier} className="gw-ach-tilt">{body}</Tilt> : body}
                    {isNew && <span className="gw-ach-shine" aria-hidden="true" />}
                  </Reveal>
                );
              })}
            </ul>
          </Reveal>
        )}

        {next.length > 0 && (
          <Reveal as="section" className="gw-achievements" label={c.nextUpTitle}>
            <h2 className="gw-h3">{c.nextUpTitle}</h2>
            <p className="gw-next-lede">{c.nextUpLede}</p>
            <ul className="gw-ach-list">
              {next.map((p, i) => (
                <Reveal as="li" key={p.id} className="gw-ach gw-ach-next" delay={i * 70}>
                  <AchievementIcon id={p.id} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="gw-ach-title">{c.achievement(p.id).title}</div>
                    <div className="gw-ach-text">{c.progressText(p)}</div>
                    <div className="gw-progress" role="progressbar" aria-label={c.achievement(p.id).title} aria-valuemin={0} aria-valuemax={p.need} aria-valuenow={p.have}>
                      <i style={{ width: `${(p.have / p.need) * 100}%` }} />
                    </div>
                  </div>
                </Reveal>
              ))}
            </ul>
          </Reveal>
        )}

        <div className="gw-grid">
          {show.has('ArrivalSlide') && data.firstTx && (
            <Card label="Arrival" className="gw-span-6">
              <MetricIcon id="arrival" size={48} />
              <p className="gw-kicker">{c.arrivedOn(data.firstTx.date, shared)}</p>
              <div>
                <div className="gw-pixel-label" style={{ fontSize: 24, color: 'var(--link)' }}>{c.day}</div>
                <CountUp className="gw-hero-num" value={data.firstTx.mainnetDay} format={fmt} />
              </div>
              <p className="gw-big-line" style={{ color: data.firstTx.mainnetDay === 1 ? ORANGE : undefined }}>{c.arrivalSub(data.firstTx.mainnetDay)}</p>
              {c.arrivalText(data) && <p className="gw-body-strong" style={{ color: 'var(--ink-2)' }}>{c.arrivalText(data)}</p>}
              {!shared && data.firstTx.hash && <ExtLink href={gnoscanTx(data.firstTx.hash)}>{c.viewFirstTx}</ExtLink>}
              {steps.length > 1 && (
                <ol className="gw-timeline" aria-label={c.timelineLabel}>
                  {steps.map((t) => (
                    <li key={t.label}><span className="gw-mono">{c.short_(t.date)}</span><span>{t.label}</span></li>
                  ))}
                </ol>
              )}
            </Card>
          )}

          {show.has('ActivitySlide') && (
            <Card label="Activity" className="gw-span-6" delay={120}>
              <MetricIcon id="transactions" size={48} />
              <p className="gw-kicker">{c.sentThisSeason}</p>
              <div><CountUp className="gw-hero-num" value={data.txCount} format={fmt} /></div>
              <p className="gw-big-line">{c.txPlural(data.txCount)}</p>
              <div role="img" aria-label={activePre + activePct + activePost} style={{ display: 'flex', gap: 3, marginTop: 18 }}>
                {Array.from({ length: 20 }, (_, i) => {
                  const filled = Math.round(pct / 5);
                  return <div key={i} style={{ flex: 1, height: 16, background: i < filled ? (i === filled - 1 ? ORANGE : 'var(--accent)') : 'var(--surface-3)' }} />;
                })}
              </div>
              <div className="gw-axis"><span>{c.leastActive}</span><span>{c.mostActive}</span></div>
              <p className="gw-body-strong">{c.activityLead(pct)}{activePre}<span style={{ color: ORANGE }}>{activePct}</span>{activePost}</p>
            </Card>
          )}

          {(data.calendar?.daily?.length || data.calendar?.weeks?.length) ? (
            <Card label="Calendar" className="gw-span-12 gw-card-soft">
              <MetricIcon id="days" size={48} />
              <p className="gw-kicker">{c.calendarKicker(shared)}</p>
              <ActivityCalendar data={data} />
            </Card>
          ) : null}

          <ClockCard data={data} />

          {show.has('RealmSlide') && top && (
            <Card label="Top realms" className="gw-span-12 gw-card-dark">
              <MetricIcon id="realms" size={48} />
              <div className="gw-realms">
                <div>
                  <p className="gw-kicker">{c.mostCalledRealm}</p>
                  <div className="gw-path-line">
                    <PathText path={top.path} max={48} narrowMax={30} className="gw-path-hero" />
                    {!masked(top.path) && <ExtLink href={gnoscanRealm(top.path)} className="gw-ext gw-ext-icon" label={c.openOnGnoscan(top.path)} />}
                  </div>
                  <p className="gw-func">{top.topFunc}</p>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <CountUp className="gw-hero-num" value={top.calls} format={fmt} />
                    <span className="gw-big-line">{c.callPlural(top.calls)}</span>
                  </div>
                  {c.realmOrderLine(top) && <p className="gw-body-strong" style={{ color: 'var(--ink-2)' }}>{c.realmOrderLine(top)}</p>}
                </div>
                <ol className="gw-list">
                  {data.topRealms.slice(0, 3).map((r, i) => (
                    <Reveal as="li" key={r.path} className="gw-row" delay={200 + i * 90}>
                      <span className="gw-pixel-label" style={{ width: 24, fontSize: 14, color: i === 0 ? ORANGE : 'var(--link)' }}>{String(i + 1).padStart(2, '0')}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="gw-path-line">
                          <PathText path={r.path} max={40} narrowMax={26} className="gw-path-row" />
                          {!masked(r.path) && <ExtLink href={gnoscanRealm(r.path)} className="gw-ext gw-ext-icon" label={c.openOnGnoscan(r.path)} />}
                        </div>
                        <div style={{ marginTop: 2, fontSize: 15, fontWeight: 700 }}>
                          {r.topFunc}
                          {c.realmOrderText(r) && <span className="gw-realm-order"> · {c.realmOrderText(r)}</span>}
                        </div>
                      </div>
                      <span style={{ fontSize: 18, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{fmt(r.calls)}</span>
                    </Reveal>
                  ))}
                </ol>
              </div>
              {data.topRealms.some((r) => r.callers) && <p className="gw-hint" style={{ marginTop: 14 }}>{c.callersNote}</p>}
            </Card>
          )}

          {show.has('DefiSlide') && (
            <Card label="DeFi" className="gw-span-7">
              <MetricIcon id="swaps" size={48} />
              <p className="gw-kicker">{c.madeThisSeason}</p>
              <div><CountUp className="gw-hero-num" value={data.swaps.count} format={fmt} /></div>
              <p className="gw-big-line">{c.swapPlural(data.swaps.count)}</p>
              <div role="img" aria-label={c.weeklySwapsLabel(weekly.length, season ? c.week(busiestIdx, season.start) : '—', weekly[busiestIdx] ?? 0)} className="gw-chart">
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 104 }}>
                  {weekly.map((v, i) => (
                    <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column-reverse', gap: 3 }}>
                      {Array.from({ length: Math.round((v / Math.max(1, ...weekly)) * 8) }, (_, j) => (
                        <div key={j} style={{ height: 10, background: i === busiestIdx ? ORANGE : 'var(--accent)' }} />
                      ))}
                    </div>
                  ))}
                </div>
                <div style={{ height: 2, marginTop: 4, background: 'var(--line)' }} />
                <div className="gw-axis gw-mono" style={{ fontSize: 11 }}>
                  <span>{season ? c.short_(season.start) : '—'}</span><span>{c.weeklySwaps}</span><span>{season ? c.short_(season.end) : '—'}</span>
                </div>
              </div>
              <p className="gw-body-strong">
                {c.busiestWeek}<span style={{ color: ORANGE }}>{season ? c.week(busiestIdx, season.start) : '—'}</span> · {c.swapsShort(weekly[busiestIdx] ?? 0)}
              </p>
              {(defi.length > 0 || pair) && (
                <div className="gw-defi-more">
                  {pair && <p className="gw-body-strong" style={{ margin: 0 }}>{c.favoritePair}<span style={{ color: ORANGE }}>{pair}</span></p>}
                  {defi.length > 0 && (
                    <ul className="gw-chips" aria-label={c.moreOnGnoSwap}>
                      {defi.map((l) => <li key={l.label}><strong>{l.value}</strong> {l.label}</li>)}
                    </ul>
                  )}
                </div>
              )}
              {!shared && (
                <>
                  <ExtLink href={CONFIG.GNOSWAP_PORTFOLIO_URL}>{c.portfolio}</ExtLink>
                  <p className="gw-hint">{c.portfolioHint}</p>
                </>
              )}
            </Card>
          )}

          {show.has('FuelSlide') && (
            <Card label="Fuel" className={`${show.has('DefiSlide') ? 'gw-span-5' : 'gw-span-6'} gw-card-color`} delay={120}>
              <MetricIcon id="gas" size={48} />
              <p className="gw-kicker">{c.burned}</p>
              <div><CountUp className="gw-hero-num" value={gas} format={(n) => fmtGas(gas, n)} /></div>
              <p className="gw-big-line">{c.gasSpent}</p>
              <p className="gw-note">{perTxPre}<span style={{ color: ORANGE, fontWeight: 700 }}>{perTxValue}</span>{perTxPost}{c.fuelLine(gas)}</p>
              {c.successText(data) && <p className="gw-hint" style={{ marginTop: 10 }}>{c.successText(data)}</p>}
            </Card>
          )}

          {show.has('BuilderSlide') && (
            <Card label="Builder" className={show.has('FuelSlide') && !show.has('DefiSlide') ? 'gw-span-6' : 'gw-span-12'}>
              <MetricIcon id="code" size={48} />
              <p className="gw-kicker">{c.deployed}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 14 }}>
                <CountUp className="gw-hero-num" value={data.deployedRealms.length} format={fmt} />
                <span className="gw-big-line">{c.realmPlural(data.deployedRealms.length)}</span>
              </div>
              {c.builderHeadline(data) && <p className="gw-body-strong" style={{ color: 'var(--ink-2)' }}>{c.builderHeadline(data)}</p>}
              <div className="gw-builder-cards">
                {builder.cards.map((b, i) => {
                  const body = (
                    <>
                      <MetricIcon id="realms" size={36} />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div className="gw-mono" style={{ fontSize: 13, overflowWrap: 'anywhere' }}>
                          <span style={{ color: 'var(--ink-3)' }}><SlashWrap text={b.prefix} /></span><span style={{ fontWeight: 600 }}>{b.name}</span>
                        </div>
                        {reportOf.has(b.full) && <div className="gw-realm-use">{c.realmUseText(reportOf.get(b.full)!)}</div>}
                      </div>
                    </>
                  );
                  return (
                    <Reveal key={b.full} delay={200 + i * 90}>
                      {masked(b.full) ? <div className="gw-row">{body}</div> : (
                        <a href={gnoscanRealm(b.full)} target="_blank" rel="noopener noreferrer" title={c.openOnGnoscan(b.full)} className="gw-row gw-row-link">
                          {body}<Icon d={EXT} size={14} />
                        </a>
                      )}
                    </Reveal>
                  );
                })}
              </div>
              {builder.more > 0 && <p className="gw-body-strong" style={{ color: 'var(--ink-2)' }}>{c.moreRealms(builder.more)}</p>}
            </Card>
          )}

          {gov.length > 0 && (
            <Card label="Governance" className="gw-span-12">
              <MetricIcon id="log" size={48} />
              <p className="gw-kicker">{c.govKicker}</p>
              <ul className="gw-chips gw-chips-lg" aria-label="Governance">
                {gov.map((l) => <li key={l.label}><strong>{l.value}</strong> {l.label}</li>)}
              </ul>
            </Card>
          )}
        </div>

        {!shared && season && (
          <Reveal as="section" className="gw-card" label={c.moreWallets} style={{ marginTop: 20 }}>
            <h2 className="gw-h3">{c.moreWallets}</h2>
            <p className="gw-hint">{c.moreWalletsHint}</p>
            <WalletForm season={season.id} current={[data.address]} />
          </Reveal>
        )}

        {!shared && season && (
          <YearbookCard season={season.id} address={data.address}
            titleOf={(id) => (id === persona.id ? persona.title : c.personaTitle(id, id))} />
        )}

        {/* share (owner) / get your own (shared view), each around the season's trading card */}
        {shared ? (
          <Reveal as="section" id="share" className="gw-share" label={c.getYourOwn}>
            {season && <div className="gw-share-stage" style={{ ['--pc-hi' as string]: pc.hi, ['--pc-mid' as string]: pc.mid, ['--pc-deep' as string]: pc.deep }}><LiveCard vm={cardVm(data, c, shares)} label={c.sharedCardOpen} title={c.sharedCardTitle} width={SHARE_CARD_W} /></div>}
            <div className="gw-share-text">
              <h2 className="gw-h2">{c.getYourOwn}</h2>
              <p className="gw-lede">{season ? c.sharedLede(season) : ''}</p>
              <div className="gw-share-actions">
                <Link className="gw-btn gw-btn-primary" href="/">{c.unwrapOwn}</Link>
                <button type="button" className="gw-btn" onClick={() => { copy(window.location.href, c.linkCopied); track('copy'); }}>
                  <Icon d={LINK} size={16} /> {c.copyLink}
                </button>
              </div>
              {season && data.shareId && (
                <CompareForm season={season.id} pair={(mine) => [mine, data.shareId!]} label={c.compareMine} placeholder={c.yourLink} />
              )}
            </div>
          </Reveal>
        ) : (
          <Reveal as="section" id="share" className="gw-share" label={c.shareTitle}>
            {season && <div className="gw-share-stage" style={{ ['--pc-hi' as string]: pc.hi, ['--pc-mid' as string]: pc.mid, ['--pc-deep' as string]: pc.deep }}><LiveCard vm={cardVm(data, c, shares)} label={c.cardOpen} title={c.cardTitle} width={SHARE_CARD_W} /></div>}
            <div className="gw-share-text">
              <h2 className="gw-h2">{c.shareTitle}</h2>
              <p className="gw-lede">{persona.title} · {c.transactions(data.txCount)}</p>
              <span className="gw-share-label">{c.shareGroup}</span>
              <div className="gw-share-actions">
                <a className="gw-btn gw-btn-x" href={season ? xIntentUrl(data, c.sharePost) : undefined} target="_blank" rel="noopener" onClick={() => track('x')}>
                  <XIcon size={16} /> {c.shareToX}
                </a>
                <button type="button" className="gw-btn gw-btn-discord" onClick={() => { copy(c.sharePost(data), c.copied); track('discord'); }}>
                  <DiscordIcon size={18} /> {c.copyDiscord}
                </button>
                <button type="button" className="gw-btn" onClick={() => { copy(link, c.linkCopied); track('copy'); }}>
                  <Icon d={LINK} size={16} /> {c.copyLink}
                </button>
              </div>
              <span className="gw-share-label">{c.saveGroup}</span>
              <div className="gw-share-actions">
                <button type="button" className="gw-btn" onClick={() => download('summary')}>
                  <Icon d={['M12 4v11', 'M7 10l5 5 5-5', 'M5 20h14']} size={16} /> {c.downloadImage}
                </button>
                {season && (
                  <button type="button" className="gw-btn" onClick={() => download('card')}>
                    <Icon d={['M6 3h12v18H6z', 'M9 7h6', 'M9 17h6']} size={16} /> {c.downloadCard}
                  </button>
                )}
              </div>
              <p className="gw-hint" style={{ marginTop: 14 }}>{c.shareHint}</p>
              {season && (
                // what X and Discord show for the link
                <figure className="gw-og-row">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="gw-og-preview" src={ogSrc} width={1200} height={630} decoding="async" alt={c.shareCardAlt(persona.title, data.txCount)} />
                  <figcaption className="gw-hint">{c.linkPreview}</figcaption>
                </figure>
              )}
              {season && data.shareId && (
                <CompareForm season={season.id} pair={(theirs) => [data.shareId!, theirs]} label={c.compareFriend} placeholder={c.theirLink} />
              )}
            </div>
          </Reveal>
        )}

        {!shared && (
          <Reveal as="section" className="gw-again" label={c.againTitle}>
            <div>
              <h2 className="gw-h3">{c.againTitle}</h2>
              <p className="gw-again-text">{c.againText}</p>
            </div>
            <Link className="gw-btn gw-btn-dark gw-btn-lg" href="/">{c.unwrapAnother}</Link>
          </Reveal>
        )}
      </main>

      <Footer dataAsOf={data.dataAsOf} final={data.final} />

      {/* hidden 1080x1920 capture target for "Download image" (offscreen, not display:none) */}
      {!shared && (
        <div id="gw-summary-export" aria-hidden="true" style={{ position: 'absolute', left: -20000, top: 0, width: 1080, height: 1920, pointerEvents: 'none' }}>
          <SummaryExport vm={exportVm(data, c)} />
        </div>
      )}
      {!shared && season && (
        <div id="gw-card-export" aria-hidden="true" style={{ position: 'absolute', left: -20000, top: 0, width: 1080, height: 1350, pointerEvents: 'none' }}>
          <TradingCard vm={cardVm(data, c, shares)} />
        </div>
      )}

      {(story ?? storyInUrl) && season && <StoryMode data={data} onClose={() => setStory(false)} onDownload={shared ? undefined : () => download('summary')} />}
      {toast && <div role="status" className="gw-toast">{toast}</div>}
      {errors.length > 0 && <DataErrorBanner errors={errors} />}
    </div>
  );
}
