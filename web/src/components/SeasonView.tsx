'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { seasonPill } from '@/lib/summary';
import { addDays, daySeries, fmt, fmtGas, gasPerTx, gnoscanRealm, peakIndex, type SeasonData } from '@/lib/wrapped';
import { DailyChart } from './DailyChart';
import { useSpotlight } from './Spotlight';
import { useCopy } from './useLocale';
import { SeasonCountdown } from './SeasonCountdown';
import { Card, ExtLink, Footer, Nav, PathText, Reveal, Backdrop, Pill } from './web';
import { MiniBars } from './StatViz';
import { MetricIcon } from './PersonaIcon';

/** /season: the whole chain's Mainnet Season, from the batch's season.json. No address in it. */
export function SeasonView({ data, loading }: { data: SeasonData | null; loading?: boolean }) {
  const main = useRef<HTMLElement>(null);
  useSpotlight(main);
  const c = useCopy();
  const l = c.seasonStats;
  // the days so far (each series keeps a slot for every day of the season)
  const soFar = (xs: number[]) => (data ? daySeries(xs, data.season, data.dataAsOf).filter((d) => !d.future).map((d) => d.value) : []);
  const stats = data ? [
    { label: l.addresses, value: fmt(data.addresses), icon: 'addresses' as const, viz: <MiniBars values={soFar(data.dailyArrivals)} /> },
    { label: l.transactions, value: fmt(data.transactions), icon: 'transactions' as const, viz: <MiniBars values={soFar(data.dailyTxs)} /> },
    { label: l.swaps, value: fmt(data.swaps), icon: 'swaps' as const, viz: <p className="gw-stat-note">{c.seasonSwapsNote(fmt(Math.round(data.swaps / Math.max(1, soFar(data.dailyTxs).length))))}</p> },
    { label: l.deployed, value: fmt(data.realmsDeployed), icon: 'realms' as const, viz: <p className="gw-stat-note">{c.numCalledNote(data.realmsCalled)}</p> },
    { label: l.gas, value: fmtGas(data.gasGnot), icon: 'gas' as const, viz: <p className="gw-stat-note">{c.statGasPer(gasPerTx(data.gasGnot, data.transactions))}</p> },
  ] : [];
  const newcomers = data ? peakIndex(data.dailyArrivals) : -1; // the day the most addresses arrived
  return (
    <div className="gw-page">
      <Backdrop />
      <Nav />
      <main className="gw-main gw-personas" ref={main}>
        <Reveal delay={80}><h1 className="gw-h1">{c.seasonTitle(data?.season ?? { id: 's1', start: '', end: '' })}</h1></Reveal>
        <Reveal delay={160}>
          <p className="gw-lede">{c.seasonLede(!!data?.final)}</p>
        </Reveal>
        <Reveal delay={200}>
          <div className="gw-pills gw-pills-meta">
            <Pill>{data ? seasonPill(data.season) : 'MAINNET SEASON'}</Pill>
            {data?.final && <Pill style={{ background: 'var(--c-coral)', color: '#0A0F2E' }}>FINAL</Pill>}
            {data && <SeasonCountdown season={data.season} final={data.final} />}
          </div>
        </Reveal>
        {loading && <p className="gw-lede">{c.loadingShort}</p>}
        {!loading && !data && <p className="gw-lede">{c.seasonUnavailable}</p>}

        {data && (
          <>
            <section className="gw-stats" aria-label={c.inNumbers} data-n={stats.length} style={{ ['--cols' as string]: 3, marginTop: 32 }}>
              {stats.map((s, i) => (
                <Reveal key={s.label} className="gw-stat" delay={i * 70}>
                  <MetricIcon id={s.icon} />
                  <div className={`gw-stat-value ${s.value.length > 9 ? 'gw-stat-long' : ''}`}>{s.value}</div>
                  {s.viz}
                  <div className="gw-stat-label">{s.label}</div>
                </Reveal>
              ))}
            </section>

            <div className="gw-grid" style={{ marginTop: 20 }}>
              <Card label={c.perDay} className="gw-span-12">
                <MetricIcon id="transactions" size={48} />
                <p className="gw-kicker">{c.perDay}</p>
                {data.busiestDay && (
                  <p className="gw-body-strong">
                    {c.busiestDay}<span style={{ color: 'var(--c-coral)' }}>{c.date(data.busiestDay.date)}</span> · {c.transactions(data.busiestDay.txs)}
                  </p>
                )}
                <DailyChart label={c.perDay} values={data.dailyTxs} season={data.season} dataAsOf={data.dataAsOf} unit={c.unitTx} />
              </Card>

              <Card label={c.newAddresses} className="gw-span-12">
                <MetricIcon id="addresses" size={48} />
                <p className="gw-kicker">{c.newAddresses}</p>
                <p className="gw-body-strong">
                  {c.arrivalsLine(data.addresses, !!data.final)}
                  {newcomers >= 0 && <>{c.mostArrived}<span style={{ color: 'var(--c-coral)' }}>{c.short_(addDays(data.season.start, newcomers))}</span> ({fmt(data.dailyArrivals[newcomers])})</>}.
                </p>
                <DailyChart label={c.newAddresses} values={data.dailyArrivals} season={data.season} dataAsOf={data.dataAsOf} unit={c.unitNewAddress} />
              </Card>

              {data.topRealms.length > 0 && (
                <Card label={c.mostUsedRealms(data.realmsCalled)} className="gw-span-12">
                  <MetricIcon id="realms" size={48} />
                  <p className="gw-kicker">{c.mostUsedRealms(data.realmsCalled)}</p>
                  <ol className="gw-list" style={{ marginTop: 12 }}>
                    {data.topRealms.map((r, i) => (
                      <li key={r.path} className="gw-row">
                        <span className="gw-pixel-label" style={{ width: 24, fontSize: 14, color: i === 0 ? 'var(--c-coral)' : 'var(--link)' }}>{String(i + 1).padStart(2, '0')}</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="gw-path-line">
                            <PathText path={r.path} max={48} narrowMax={26} className="gw-path-row" />
                            <ExtLink href={gnoscanRealm(r.path)} className="gw-ext gw-ext-icon" label={c.openOnGnoscan(r.path)} />
                          </div>
                          <div style={{ marginTop: 2, fontSize: 14, color: 'var(--ink-2)' }}>{c.callsCount(r.calls)}</div>
                        </div>
                        <span style={{ textAlign: 'right' }}>
                          <span style={{ display: 'block', fontSize: 18, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{fmt(r.addresses)}</span>
                          <span style={{ fontSize: 12, color: 'var(--ink-3)' }}>{c.addressesWord}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </Card>
              )}
            </div>

            <p className="gw-hint" style={{ marginTop: 24 }}>{c.seasonNote(data.dataAsOf)}</p>
          </>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20, marginTop: 28 }}>
          <Link href="/" className="gw-btn gw-btn-primary gw-btn-lg">{c.findRecap}</Link>
          <Link href="/personas" className="gw-ext" style={{ margin: 0 }}>{c.personasAndAchievements}</Link>
        </div>
      </main>
      <Footer final={data?.final} />
    </div>
  );
}
