'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { CONFIG } from '@/lib/config';
import { track } from '@/lib/track';
import { adenaOutcome, ADDRESS_RE, parseAddresses, WALLETS_MAX, walletEnv, walletsHref, type AdenaResponse, type PersonasData, type SeasonData, type WalletEnv } from '@/lib/wrapped';
import { AdenaHelp, type AdenaHelpKind } from './AdenaHelp';
import { AdenaIcon } from './AdenaIcon';
import { personaBadge } from '@/lib/art';
import { GnolandMark } from './EcosystemLinks';
import { PixelImg } from './pixel';
import { CardSet, Closing, Crowd, HowCard, SeasonNumbers, TopRealms } from './HomeSections';
import { LiveTicker } from './LiveTicker';
import { SeasonCountdown } from './SeasonCountdown';
import { useCopy } from './useLocale';
import { useHydrated } from './useReducedMotion';
import { Backdrop, Footer, Icon, Nav, WALLET } from './web';
import { DemoSign } from './DemoSign';

interface AdenaProvider {
  AddEstablish(name: string): Promise<AdenaResponse>;
  GetAccount(): Promise<AdenaResponse>;
}

// persona badges scattered around the title: id, pixel size, left, top (of the hero card), tilt
const HERO_BADGES: [string, number, string, string, number][] = [
  ['builder', 4, '7%', '14%', -10], ['defi-pilot', 3, '15%', '52%', 8], ['collector', 3, '4%', '70%', -6],
  ['realm-hopper', 4, '84%', '12%', 9], ['player-one', 3, '78%', '50%', -8], ['validator', 3, '89%', '68%', 6],
];

/** Three short strokes beside the headline's last word, drawn like a pen flick. */
function Spark() {
  return (
    <svg className="gw-spark" width="34" height="30" viewBox="0 0 34 30" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
      <path d="M5 13 3 3M14 14 22 4M17 22l12-2" />
    </svg>
  );
}

export function IntroScreen(data: { season: SeasonData | null; personas: PersonasData | null; yearbook: ReactNode }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [addr, setAddr] = useState('');
  const [err, setErr] = useState('');
  const [final, setFinal] = useState(false); // from the ticker: the season is over
  const [help, setHelp] = useState<{ kind: AdenaHelpKind; env: WalletEnv } | null>(null);
  const c = useCopy();
  const season = CONFIG.CURRENT_SEASON;

  const open = (a: string) => {
    const fixture = CONFIG.SHOW_SAMPLE_BUTTONS && a === CONFIG.SAMPLE_ACTIVE_ADDRESS ? '?fixture=full' : '';
    router.push(`/${season.id}/${a}${fixture}`);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const a = addr.trim().toLowerCase();
    if (!a) return setErr(c.errEmpty);
    const several = parseAddresses(a);
    if (several && several.length > 1) {
      if (several.length > WALLETS_MAX) return setErr(c.errWalletsMax(WALLETS_MAX));
      return router.push(walletsHref(season.id, several));
    }
    if (!ADDRESS_RE.test(a)) return setErr(c.errInvalid);
    open(a);
  };

  // Adena injects window.adena into every page once installed. Without it, say why: this browser
  // can't run Adena, or it isn't installed. With it, connect, then read the address; a wallet-less
  // Adena answers NO_ACCOUNT at once. TODO: verify each case against a real Adena install.
  const connect = async () => {
    setErr('');
    const adena = (window as unknown as { adena?: AdenaProvider }).adena;
    const env = walletEnv(navigator.userAgent, (navigator as { userAgentData?: { mobile?: boolean } }).userAgentData?.mobile);
    if (!adena) return setHelp({ kind: env === 'unsupported' ? 'unsupported' : 'install', env });
    const fail = { locked: c.errAdenaLocked, rejected: c.errAdenaCancel, failed: c.errAdenaRead } as const;
    try {
      const est = adenaOutcome(await adena.AddEstablish('Realm Wrapped'));
      if (est === 'no-account') return setHelp({ kind: 'no-account', env });
      if (est !== 'connected') return setErr(fail[est]);
      const res = await adena.GetAccount();
      const got = adenaOutcome(res);
      if (got === 'no-account') return setHelp({ kind: 'no-account', env });
      if (got !== 'connected') return setErr(fail[got]);
      const a = res.data?.address?.toLowerCase();
      if (a && ADDRESS_RE.test(a)) {
        track('adena');
        open(a);
      } else setErr(c.errAdenaRead);
    } catch {
      setErr(c.errAdenaRead);
    }
  };

  const toForm = () => {
    const el = document.getElementById('gw-addr');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el?.focus({ preventScroll: true });
  };

  return (
    <div className="gw-page" data-hydrated={hydrated || undefined}>
      <Backdrop />
      <Nav />
      <div className="gw-hero-card">
        {/* the season's badges, scattered around the title */}
        <div className="gw-hero-badges" aria-hidden="true">
          {HERO_BADGES.map(([id, p, x, y, r], i) => (
            <span key={id} style={{ left: x, top: y, ['--r' as string]: `${r}deg`, animationDelay: `${i * -0.7}s` }}><PixelImg art={personaBadge(id, p)} /></span>
          ))}
        </div>
        <div className="gw-hero-inner">
          <h1 id="gw-home-title" className="gw-hero-h">
            <span className="gw-hero-top"><GnolandMark color={false} size={40} />{c.heroTop(season)}</span>
            <span className="gw-hero-main">{c.heroMain}<Spark /></span>
          </h1>
          <p className="gw-hero-sub">{data.season ? c.heroSubNumbers(data.season.addresses, data.season.transactions) : c.heroSub}</p>

          <div className="gw-home-actions">
            <form onSubmit={submit} className="gw-addr-bar" data-invalid={err ? true : undefined}>
              <label htmlFor="gw-addr" className="gw-sr">{c.walletAddress}</label>
              <span className="gw-addr-icon"><Icon d={WALLET} size={20} /></span>
              <input id="gw-addr" value={addr} onChange={(e) => { setAddr(e.target.value); setErr(''); }} placeholder={c.addrPlaceholder}
                autoComplete="off" spellCheck={false} aria-invalid={!!err} aria-describedby="gw-addr-note" />
              <button type="submit" className="gw-btn gw-btn-ink">{c.unwrap}</button>
            </form>
            <span className="gw-or" aria-hidden="true">{c.or}</span>
            <button type="button" className="gw-btn gw-btn-dark gw-btn-lg" onClick={connect}>
              <AdenaIcon size={22} />{c.connectAdena}
            </button>
          </div>
          {err
            ? <p id="gw-addr-note" role="alert" className="gw-home-note gw-home-err">{err}</p>
            : <p id="gw-addr-note" className="gw-home-note">{c.introSeveral}</p>}
          {CONFIG.SHOW_SAMPLE_BUTTONS && (
            <p className="gw-home-note gw-home-samples">
              <span>{c.trySample}</span>
              {[[c.sampleActive, CONFIG.SAMPLE_ACTIVE_ADDRESS], [c.sampleEmpty, CONFIG.SAMPLE_EMPTY_ADDRESS]].map(([label, a]) => (
                <button key={label} type="button" className="gw-link-btn" onClick={() => { setAddr(a); setErr(''); }}>{label}</button>
              ))}
            </p>
          )}
          <div className="gw-home-live">
            <SeasonCountdown season={season} final={final} />
            <LiveTicker onFinal={setFinal} />
          </div>
        </div>
      </div>

      <main className="gw-main gw-home">
        {data.season && <SeasonNumbers season={data.season} />}
        {data.personas && <CardSet personas={data.personas} />}
        {data.season && <TopRealms season={data.season} />}
        {data.personas && <Crowd season={data.season} personas={data.personas} />}
        {data.yearbook}
        <div className="gw-hs gw-demo-home"><DemoSign /></div>
        <HowCard />
        <Closing onAction={toForm} />
      </main>
      <Footer final={final} />
      {help && (
        <AdenaHelp
          kind={help.kind}
          env={help.env}
          onClose={() => setHelp(null)}
          onPaste={() => document.getElementById('gw-addr')?.focus()}
          onRetry={() => { setHelp(null); connect(); }}
        />
      )}
    </div>
  );
}
