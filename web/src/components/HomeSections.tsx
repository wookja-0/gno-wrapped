'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PERSONA_IDS, personaColors } from '@/lib/art';
import { CONFIG } from '@/lib/config';
import { setCardVm } from '@/lib/summary';
import { daySeries, fmt, gnoscanRealm, sharePct, type PersonasData, type SeasonData } from '@/lib/wrapped';
import { HomeWindow } from './HomeWindow';
import { LiveCard } from './LiveCard';
import { MiniBars } from './StatViz';
import { MetricIcon, PersonaMedal } from './PersonaIcon';
import { useCopy } from './useLocale';
import { EXT, Icon, Reveal } from './web';

/** "A first season, in numbers": three cards, the first filled with colour, each with its own data drawn small. */
export function SeasonNumbers({ season }: { season: SeasonData }) {
  const c = useCopy();
  const so = (xs: number[]) => daySeries(xs, season.season, season.dataAsOf).filter((d) => !d.future).map((d) => d.value);
  const cards = [
    { n: season.addresses, icon: 'addresses' as const, label: c.numAddresses, viz: <MiniBars values={so(season.dailyArrivals)} />, note: c.numArrivalsNote },
    { n: season.transactions, icon: 'transactions' as const, label: c.numTransactions, viz: <MiniBars values={so(season.dailyTxs)} />, note: c.numTxsNote },
    { n: season.realmsDeployed, icon: 'realms' as const, label: c.numDeployed, viz: null, note: c.numCalledNote(season.realmsCalled) },
  ];
  return (
    <section className="gw-hs" aria-labelledby="gw-num-title">
      <h2 id="gw-num-title" className="gw-hs-title">{c.numTitle}</h2>
      <div className="gw-num-row">
        {cards.map((x, i) => (
          <Reveal key={x.label} delay={i * 80} className={`gw-num gw-num-${i}`}>
            <MetricIcon id={x.icon} size={44} />
            <span className="gw-num-n">{fmt(x.n)}</span>
            <span className="gw-num-l">{x.label}</span>
            {x.viz}
            <span className="gw-num-note">{x.note}</span>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/** A realm path coloured like code: the domain dim, /r/ in violet, the namespace in sky, the name in ink. */
function PathCode({ path }: { path: string }) {
  const m = path.match(/^(gno\.land)(\/[rp]\/)(.*\/)?([^/]+)$/);
  if (!m) return <span className="gw-code-name">{path}</span>;
  return (
    <>
      <span className="gw-code-dim">{m[1]}</span><span className="gw-code-kw">{m[2]}</span>
      {m[3] && <span className="gw-code-ns">{m[3]}</span>}<span className="gw-code-name">{m[4]}</span>
    </>
  );
}

/**
 * "Top 5 realms of the season": the list on the left (ranked by callers, each row with its bar) picks the
 * realm the code window on the right shows: its import path, its most-called function, its numbers.
 */
export function TopRealms({ season }: { season: SeasonData }) {
  const c = useCopy();
  const top = season.topRealms.slice(0, 5);
  const [i, setI] = useState(0);
  const [copied, setCopied] = useState(false);
  if (!top.length) return null;
  const r = top[i];
  const short = (p: string) => p.split('/').filter(Boolean).slice(-2).join('/');
  const pkg = r.path.split('/').pop() ?? '';
  const share = season.transactions ? r.calls / season.transactions : 0;
  const most = Math.max(...top.map((t) => t.addresses)); // the list is ranked by callers, so its bars are too
  const copy = () => {
    navigator.clipboard?.writeText(r.path).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600); }, () => {});
  };
  return (
    <section className="gw-hs" aria-labelledby="gw-top-title">
      <h2 id="gw-top-title" className="gw-hs-title">{c.topTitle}</h2>
      <div className="gw-top">
        <ol className="gw-top-list">
          {top.map((t, k) => (
            <li key={t.path}>
              <button type="button" aria-pressed={k === i} onClick={() => { setI(k); setCopied(false); }}>
                <span className="gw-top-rank">{k + 1}</span>
                <span className="gw-top-name">{short(t.path)}</span>
                <span className="gw-top-calls">{c.topRowAddrs(fmt(t.addresses))}</span>
                <span className="gw-top-bar" aria-hidden="true"><i style={{ width: `${(t.addresses / most) * 100}%` }} /></span>
              </button>
            </li>
          ))}
        </ol>
        <div className="gw-code" key={r.path}>
          <div className="gw-code-bar">
            <span className="gw-code-dots" aria-hidden="true"><i /><i /><i /></span>
            <span className="gw-code-tab">{pkg}.gno</span>
            <button type="button" className="gw-code-copy" onClick={copy}>{copied ? c.codeCopied : c.codeCopy}</button>
          </div>
          <pre className="gw-code-body"><code>
            <span className="gw-code-line"><span className="gw-code-com">{c.codeRank(i + 1, fmt(r.addresses))}</span></span>
            <span className="gw-code-line"><span className="gw-code-kw">import</span> &quot;<PathCode path={r.path} />&quot;</span>
            <span className="gw-code-line" />
            {r.topFunc && (
              <span className="gw-code-line">
                <span className="gw-code-name">{pkg}</span>.<span className="gw-code-fn">{r.topFunc}</span>(…) <span className="gw-code-com">{c.codeMostCalled}</span>
              </span>
            )}
          </code></pre>
          <dl className="gw-top-stats">
            <div><dt>{c.topCalls}</dt><dd>{fmt(r.calls)}</dd></div>
            <div><dt>{c.topCallers}</dt><dd>{fmt(r.addresses)}</dd></div>
          </dl>
          <div className="gw-top-share" aria-hidden="true"><span style={{ width: `${Math.max(2, share * 100)}%` }} /></div>
          <p className="gw-top-note">{c.topShare(Math.round(share * 1000) / 10)}</p>
          <div className="gw-top-links">
            <a className="gw-ext" href={`${CONFIG.GNOLAND_URL}/${r.path.replace(/^gno\.land\//, '')}`} target="_blank" rel="noopener noreferrer">{c.codeOnGnoweb}<Icon d={EXT} size={14} /></a>
            <a className="gw-ext" href={gnoscanRealm(r.path)} target="_blank" rel="noopener noreferrer">{c.openOnGnoscan(short(r.path))}<Icon d={EXT} size={14} /></a>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * "Who showed up": the four biggest personas (First Steps aside), each with its share, its line and
 * its median, beside the season's busiest day on the season's daily chart.
 */
export function Crowd({ season, personas }: { season: SeasonData | null; personas: PersonasData }) {
  const c = useCopy();
  const big = personas.personas.filter((p) => p.id !== 'first-steps').sort((a, b) => b.count - a.count).slice(0, 4);
  // the days so far (the series keeps a slot for every day of the season)
  const days = season ? daySeries(season.dailyTxs, season.season, season.dataAsOf).filter((d) => !d.future).map((d) => d.value) : [];
  const peak = Math.max(1, ...days);
  const busiest = season?.busiestDay ? days.indexOf(season.busiestDay.txs) : -1;
  return (
    <section className="gw-hs gw-crowd" aria-labelledby="gw-crowd-title">
      <h2 id="gw-crowd-title" className="gw-hs-title">{c.crowdTitle}</h2>
      <div className="gw-crowd-grid">
        <div className="gw-crowd-small">
          {big.map((p, k) => {
            const share = personas.addresses ? p.count / personas.addresses : 0;
            return (
              <Reveal key={p.id} delay={k * 60} className="gw-crowd-card" style={{ ['--pc' as string]: personaColors(p.id).mid }}>
                <div className="gw-crowd-head">
                  <PersonaMedal id={p.id} size={48} />
                  <Link href={`/personas/${p.id}`} className="gw-crowd-name">{c.personaTitle(p.id, p.title)}</Link>
                </div>
                <p className="gw-crowd-line">{c.personaLine(p.id, p.line)}</p>
                <div className="gw-crowd-n"><strong>{fmt(p.count)}</strong><span>{sharePct(share)}</span></div>
                <span className="gw-crowd-bar" aria-hidden="true"><i style={{ width: `${Math.max(2, share * 100)}%` }} /></span>
                {p.stats && <p className="gw-crowd-med">{c.crowdMedian(p.stats.medianTxs, p.stats.medianDays)}</p>}
              </Reveal>
            );
          })}
        </div>
        {season?.busiestDay ? (
          <Reveal className="gw-crowd-big">
            <span className="gw-crowd-big-n">{fmt(season.busiestDay.txs)}</span>
            <p className="gw-crowd-big-l">{c.busiest(season.busiestDay.date)}</p>
            {days.length > 0 && (
              <div className="gw-crowd-days" aria-hidden="true">
                {days.map((n, d) => <i key={d} data-peak={d === busiest || undefined} style={{ height: `${Math.max(2, (n / peak) * 100)}%` }} />)}
              </div>
            )}
            <p className="gw-crowd-days-l">{c.crowdDays(fmt(season.transactions), days.length)}</p>
          </Reveal>
        ) : null}
      </div>
      <p className="gw-hs-more"><Link href="/personas" className="gw-ext">{c.meetPersonas}</Link></p>
    </section>
  );
}

/**
 * The season's set: the nine persona cards, in set order, fanned out like a hand on a wide screen
 * and in a row to swipe on a phone. Each is a live card: it tilts, and a tap holds it up close.
 */
export function CardSet({ personas }: { personas: PersonasData }) {
  const c = useCopy();
  const cards = PERSONA_IDS.flatMap((id) => personas.personas.filter((p) => p.id === id)).map((p) => setCardVm(c, personas, p));
  if (!cards.length) return null;
  const mid = (cards.length - 1) / 2;
  return (
    <section className="gw-hs gw-set" aria-labelledby="gw-set-title">
      <div className="gw-set-head">
        <h2 id="gw-set-title" className="gw-hs-title">{c.setTitle(personas.season.id.replace(/^s/i, ''))}</h2>
        <p className="gw-set-text">{c.setText}</p>
      </div>
      <ul className="gw-set-hand">
        {cards.map((vm, i) => (
          <li key={vm.persona.id} style={{ ['--i' as string]: i - mid, ['--a' as string]: Math.abs(i - mid) }}>
            <LiveCard vm={vm} label={c.setCardOpen(vm.persona.title)} title={c.setCardTitle} width={200} lite />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The yearbook's signature count, read off the realm, in one sentence. */
export function YearbookLine({ signers }: { signers: number }) {
  const c = useCopy();
  const [pre, n, post] = c.ybCountLine(signers);
  const href = `${CONFIG.YEARBOOK.GNOWEB_URL}/${CONFIG.YEARBOOK.REALM_PATH.replace(/^gno\.land\//, '')}:${CONFIG.CURRENT_SEASON.id}`;
  return (
    <section className="gw-hs gw-ybline">
      <span className="gw-ybline-icon" aria-hidden="true">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5V5a2 2 0 0 1 2-2h12v15H6a2 2 0 0 0-2 2Zm0 0A2 2 0 0 0 6 22h12" /><path d="m9 10 2 2 4-4" /></svg>
      </span>
      <p className="gw-ybline-text">{pre}{n && <strong>{n}</strong>}{post}</p>
      <a className="gw-ext" href={href} target="_blank" rel="noopener noreferrer">{c.ybOpenRealm}<Icon d={EXT} size={14} /></a>
    </section>
  );
}

/** The product, on the page's grid: screenshots of a sample recap. */
export function HowCard() {
  const c = useCopy();
  return (
    <section className="gw-hs gw-how" aria-labelledby="gw-how-title">
      <div className="gw-how-head">
        <h2 id="gw-how-title" className="gw-how-title">{c.howTitle}</h2>
        <p className="gw-how-text">{c.howText}</p>
      </div>
      <HomeWindow />
    </section>
  );
}

/** The close: persona tiles clustered above the call to open your own season. */
export function Closing({ onAction }: { onAction: () => void }) {
  const c = useCopy();
  return (
    <section className="gw-close" aria-labelledby="gw-close-title">
      <div className="gw-close-faces" aria-hidden="true">
        {['builder', 'realm-hopper', 'defi-pilot', 'collector', 'gnot-courier'].map((id) => <PersonaMedal key={id} id={id} size={72} />)}
      </div>
      <h2 id="gw-close-title" className="gw-close-title">{c.closeTitle}</h2>
      <p className="gw-close-text">{c.closeText}</p>
      <button type="button" className="gw-btn gw-btn-dark gw-btn-lg" onClick={onAction}>{c.bandAction}</button>
    </section>
  );
}
