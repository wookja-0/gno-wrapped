'use client';

import { useId, useState, type FormEvent } from 'react';
import { CONFIG } from '@/lib/config';
import { adenaOutcome, walletEnv, type AdenaResponse, type WalletEnv } from '@/lib/wrapped';
import { DEMO_SEASON, loungeUrl, MESSAGE_MAX, messageLength, signDemoMsg, signOutcome, yearbookUrl, type AdenaTxResponse } from '@/lib/yearbook';
import { AdenaHelp, type AdenaHelpKind } from './AdenaHelp';
import { AdenaIcon } from './AdenaIcon';
import { MetricIcon } from './PersonaIcon';
import { useCopy } from './useLocale';
import { ExtLink } from './web';

interface AdenaProvider {
  AddEstablish(name: string): Promise<AdenaResponse>;
  GetAccount(): Promise<AdenaResponse>;
  DoContract(tx: { messages: object[]; memo?: string; networkInfo?: { chainId: string; rpcUrl: string } }): Promise<AdenaTxResponse>;
}

// Every 4s for up to 3 minutes, whether the address's demo signature is on chain (through our
// route); settles only when it is, so it wins a race against an Adena that never answers.
function signedDemo(address: string, stop: { done: boolean }): Promise<true> {
  return new Promise((resolve) => {
    const until = Date.now() + 180_000;
    const tick = async () => {
      if (stop.done || Date.now() > until) return;
      try {
        const r = await fetch(`/api/yearbook/demo/${address}`, { cache: 'no-store' });
        const s = r.ok ? ((await r.json()) as { signed: string | null }) : null;
        if (s?.signed && !stop.done) return resolve(true);
      } catch {
        // try again
      }
      setTimeout(tick, 4000);
    };
    setTimeout(tick, 4000);
  });
}

/**
 * The yearbook for anyone: the realm's open demo season, signed with any Adena address and a line,
 * by the same realm and the same Adena flow as a Season 1 signature, so a visitor without Season 1
 * activity can see a line land on chain. On the home page and the no-activity screen.
 */
export function DemoSign() {
  const c = useCopy();
  const id = useId();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [signedAs, setSignedAs] = useState<string | null>(null); // the address, once signed
  const [help, setHelp] = useState<{ kind: AdenaHelpKind; env: WalletEnv } | null>(null);
  const tooLong = messageLength(message) > MESSAGE_MAX;

  const sign = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || tooLong) return;
    setErr('');
    const adena = (window as unknown as { adena?: AdenaProvider }).adena;
    const env = walletEnv(navigator.userAgent, (navigator as { userAgentData?: { mobile?: boolean } }).userAgentData?.mobile);
    if (!adena) return setHelp({ kind: env === 'unsupported' ? 'unsupported' : 'install', env });
    const fail = { locked: c.ybErrLocked, rejected: c.ybErrCancel, failed: c.ybErrFailed } as const;
    setBusy(true);
    try {
      const est = adenaOutcome(await adena.AddEstablish('Realm Wrapped'));
      if (est === 'no-account') return setHelp({ kind: 'no-account', env });
      if (est !== 'connected') return setErr(fail[est]);
      const acc = await adena.GetAccount();
      const got = adenaOutcome(acc);
      if (got === 'no-account') return setHelp({ kind: 'no-account', env });
      if (got !== 'connected') return setErr(fail[got]);
      const address = acc.data?.address?.toLowerCase() ?? '';
      const sent = adena.DoContract({
        messages: [signDemoMsg(address, message)],
        memo: '',
        networkInfo: { chainId: CONFIG.YEARBOOK.CHAIN_ID, rpcUrl: CONFIG.YEARBOOK.RPC_URL },
      });
      const stop = { done: false };
      const first = await Promise.race([sent.then((r) => ({ r })), signedDemo(address, stop).then(() => ({ onChain: true }))]);
      stop.done = true;
      if ('onChain' in first) return setSignedAs(address);
      const out = signOutcome(first.r);
      if (out === 'signed') setSignedAs(address);
      else setErr({ rejected: c.ybErrCancel, locked: c.ybErrLocked, 'not-on-chain': c.ybErrFailed, 'no-funds': c.ybErrFunds, 'chain-down': c.ybErrChainDown, failed: c.ybErrFailed }[out]);
    } catch (e) {
      setErr(signOutcome({ message: e instanceof Error ? e.message : String(e) }) === 'chain-down' ? c.ybErrChainDown : c.ybErrFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="gw-card gw-demo" aria-labelledby={`${id}-t`}>
      <MetricIcon id="log" size={48} />
      <h2 id={`${id}-t`} className="gw-h3" style={{ marginTop: 14 }}>{c.demoTitle}</h2>
      {signedAs ? (
        <>
          <p className="gw-kicker">{c.demoSigned}</p>
          <div className="gw-yb-links">
            <ExtLink href={yearbookUrl(DEMO_SEASON, signedAs)}>{c.ybView}</ExtLink>
            <ExtLink href={loungeUrl()}>{c.ybLoungeBar}</ExtLink>
          </div>
        </>
      ) : (
        <>
          <p className="gw-hint" style={{ fontSize: 15, marginTop: 10 }}>{c.demoLede}</p>
          <form onSubmit={sign} className="gw-compare-form">
            <label htmlFor={id} className="gw-compare-label">{c.ybMessage}</label>
            <div className="gw-field-row">
              <input id={id} className="gw-input" value={message} placeholder={c.ybPlaceholder} autoComplete="off"
                aria-invalid={tooLong} onChange={(e) => { setMessage(e.target.value); setErr(''); }} />
              <button type="submit" className="gw-btn gw-btn-primary" disabled={busy || tooLong}>
                <AdenaIcon size={20} /> {busy ? c.ybSigning : c.demoSign}
              </button>
            </div>
            <p className="gw-hint" style={{ color: tooLong ? 'var(--warn)' : undefined }}>{messageLength(message)}/{MESSAGE_MAX} · {c.ybPublic}</p>
            {err && <p role="alert" className="gw-compare-err">{err}</p>}
          </form>
          <p className="gw-hint" style={{ marginTop: 12 }}>{c.ybCost}</p>
          <p className="gw-hint">
            {c.ybTestnet} <a className="gw-ext" style={{ margin: 0, fontSize: 13 }} href={CONFIG.YEARBOOK.FAUCET_URL} target="_blank" rel="noopener noreferrer">{c.ybFaucet}</a>
          </p>
        </>
      )}
      {help && (
        <AdenaHelp kind={help.kind} env={help.env} onClose={() => setHelp(null)}
          onRetry={() => { setHelp(null); document.getElementById(id)?.focus(); }} />
      )}
    </section>
  );
}
