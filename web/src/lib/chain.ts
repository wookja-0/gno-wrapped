import 'server-only';
import { cacheLife } from 'next/cache';
import { CONFIG } from './config';
import { qevalString } from './yearbook';

/** The persona an address signed the season's yearbook with (the realm's PersonaOf), or null. */
export async function signedPersona(season: string, address: string): Promise<string | null> {
  const expr = `${CONFIG.YEARBOOK.REALM_PATH}.PersonaOf(${JSON.stringify(season)}, ${JSON.stringify(address)})`;
  const res = await fetch(CONFIG.YEARBOOK.RPC_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'abci_query', params: { path: 'vm/qeval', data: Buffer.from(expr).toString('base64') } }),
    signal: AbortSignal.timeout(5000),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`rpc ${res.status}`);
  const r = (await res.json())?.result?.response?.ResponseBase;
  if (!r || r.Error) throw new Error('rpc query failed');
  return qevalString(Buffer.from(r.Data ?? '', 'base64').toString()) || null;
}

/** How many addresses have signed the season's yearbook, read off the realm's season page; null when it can't be read. */
export async function yearbookSigners(season: string): Promise<number | null> {
  'use cache';
  cacheLife('minutes');
  try {
    const res = await fetch(CONFIG.YEARBOOK.RPC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'abci_query', params: { path: 'vm/qrender', data: Buffer.from(`${CONFIG.YEARBOOK.REALM_PATH}:${season}`).toString('base64') } }),
      signal: AbortSignal.timeout(5000),
    });
    const r = (await res.json())?.result?.response?.ResponseBase;
    if (!r || r.Error) return null;
    const m = /signers: (\d+)/.exec(Buffer.from(r.Data ?? '', 'base64').toString());
    return m ? Number(m[1]) : null;
  } catch {
    return null;
  }
}
