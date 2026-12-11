'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import { CONFIG } from '@/lib/config';
import { adenaOutcome, shortAddress, walletEnv, type AdenaResponse, type WalletEnv } from '@/lib/wrapped';
import { loungeUrl, MESSAGE_MAX, messageLength, signMsg, signOutcome, yearbookUrl, type AdenaTxResponse, type YearbookStatus } from '@/lib/yearbook';
import { AdenaHelp, type AdenaHelpKind } from './AdenaHelp';
import { AdenaIcon } from './AdenaIcon';
import { useCopy } from './useLocale';
import { ExtLink, Reveal } from './web';
import { MetricIcon } from './PersonaIcon';

interface AdenaProvider {
  AddEstablish(name: string): Promise<AdenaResponse>;
  GetAccount(): Promise<AdenaResponse>;
  DoContract(tx: { messages: object[]; memo?: string; networkInfo?: { chainId: string; rpcUrl: string } }): Promise<AdenaTxResponse>;
}

// Every 4s for up to 3 minutes, the persona the address has signed with, read off the chain through
// the claim route; never settles otherwise (so it only wins a race when the signature is there). An
// answer saying the chain is down tells nothing either way, so it keeps asking.
function signedOnChain(season: string, address: string, stop: { done: boolean }): Promise<string> {
  return new Promise((resolve) => {
    const until = Date.now() + 180_000;
    const tick = async () => {
      if (stop.done || Date.now() > until) return;
      try {
        const r = await fetch(`/api/claim/${season}/${address}`, { cache: 'no-store' });
        const s = r.ok ? ((await r.json()) as YearbookStatus) : null;
        if (s?.signed && s.chain !== 'down' && !stop.done) return resolve(s.signed);
      } catch {
        // try again
      }
      setTimeout(tick, 4000);
    };
    setTimeout(tick, 4000);
  });
}

/**
 * The owner's "sign the yearbook" card: with Adena, the recap's address records its persona and
 * achievements in the yearbook realm, proven by the batch's claim snapshot. Hidden while the
 * snapshot hasn't got the address (and it hasn't signed), or when the status can't be read. When the
 * chain doesn't answer, it says so and holds the Sign button, asking again every 30s until it does.
 */
export function YearbookCard({ season, address, titleOf }: { season: string; address: string; titleOf: (persona: string) => string }) {
  const c = useCopy();
  const id = useId();
  const [status, setStatus] = useState<YearbookStatus | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [help, setHelp] = useState<{ kind: AdenaHelpKind; env: WalletEnv } | null>(null);

  useEffect(() => {
    let live = true;
    fetch(`/api/claim/${season}/${address}`)
      .then((r) => (r.ok ? (r.json() as Promise<YearbookStatus>) : null))
      .then((s) => { if (live) setStatus(s); }, () => {});
    return () => { live = false; };
  }, [season, address]);

  const down = status?.chain === 'down';
  useEffect(() => {
    if (!down) return;
    let live = true;
    const t = setInterval(() => {
      fetch(`/api/claim/${season}/${address}`, { cache: 'no-store' })
        .then((r) => (r.ok ? (r.json() as Promise<YearbookStatus>) : null))
        .then((s) => { if (live && s && s.chain !== 'down') setStatus(s); }, () => {});
    }, 30_000);
    return () => { live = false; clearInterval(t); };
  }, [down, season, address]);

  const claim = status?.claim;
  if (!status || (!claim && !status.signed)) return null;
  const tooLong = messageLength(message) > MESSAGE_MAX;

  const sign = async (e: FormEvent) => {
    e.preventDefault();
    if (!claim || busy || tooLong || down) return;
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
      const who = acc.data?.address?.toLowerCase() ?? '';
      if (who !== address) return setErr(c.ybErrAccount(who ? shortAddress(who) : '?'));
      const sent = adena.DoContract({
        messages: [signMsg(address, claim, message)],
        memo: '',
        networkInfo: { chainId: CONFIG.YEARBOOK.CHAIN_ID, rpcUrl: CONFIG.YEARBOOK.RPC_URL },
      });
      // Adena doesn't always answer once it has switched networks for the transaction, though the
      // transaction goes through: so the chain is asked too, and whichever answers first decides.
      const stop = { done: false };
      const onChain = signedOnChain(season, address, stop);
      const first = await Promise.race([sent.then((r) => ({ r })), onChain.then((p) => ({ p }))]);
      stop.done = true;
      if ('p' in first) return setStatus({ ...status, signed: first.p });
      const out = signOutcome(first.r);
      if (out === 'signed') setStatus({ ...status, signed: claim.persona });
      else setErr({ rejected: c.ybErrCancel, locked: c.ybErrLocked, 'not-on-chain': c.ybErrNotOnChain, 'no-funds': c.ybErrFunds, 'chain-down': c.ybErrChainDown, failed: c.ybErrFailed }[out]);
    } catch (e) {
      setErr(signOutcome({ message: e instanceof Error ? e.message : String(e) }) === 'chain-down' ? c.ybErrChainDown : c.ybErrFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Reveal as="section" className="gw-card" label={c.ybTitle(season)} style={{ marginTop: 20 }}>
      <MetricIcon id="log" size={48} />
      <h2 className="gw-h3" style={{ marginTop: 14 }}>{c.ybTitle(season)}</h2>
      {status.signed ? (
        <>
          <p className="gw-kicker">{c.ybSigned(titleOf(status.signed))}</p>
          <div className="gw-yb-links">
            <ExtLink href={yearbookUrl(season, address)}>{c.ybView}</ExtLink>
            <ExtLink href={loungeUrl()}>{c.ybLounge}</ExtLink>
          </div>
        </>
      ) : claim && (
        <>
          <p className="gw-hint" style={{ fontSize: 15, marginTop: 10 }}>{c.ybLede(titleOf(claim.persona))}</p>
          {down && <p role="status" className="gw-hint" style={{ color: 'var(--warn)', marginTop: 10 }}>{c.ybChainDown}</p>}
          <form onSubmit={sign} className="gw-compare-form">
            <label htmlFor={id} className="gw-compare-label">{c.ybMessage}</label>
            <div className="gw-field-row">
              <input id={id} className="gw-input" value={message} placeholder={c.ybPlaceholder} autoComplete="off"
                aria-invalid={tooLong} onChange={(e) => { setMessage(e.target.value); setErr(''); }} />
              <button type="submit" className="gw-btn gw-btn-primary" disabled={busy || tooLong || down}>
                <AdenaIcon size={20} /> {busy ? c.ybSigning : c.ybSign}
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
    </Reveal>
  );
}
