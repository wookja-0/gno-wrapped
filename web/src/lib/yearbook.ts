import { CONFIG } from './config';

/**
 * The season yearbook (gno/r/wrapped/v3): a recap's owner signs it with Adena, proving the persona and
 * achievements from the batch's claim snapshot. The realm checks the proof against the root the
 * admin posted, so the signature means the chain agrees with the recap.
 */

/** An address's entry in the claim snapshot (api: GET /v1/{season}/claim/{address}), Sign's arguments. */
export interface Claim {
  season: string;
  root: string;
  dataAsOf: string;
  persona: string;
  achievements: string; // sorted ids, comma-joined
  stats: string; // the card's numbers: transactions, active days, arrival day, top percent
  index: number;
  total: number;
  proof: string;
}

/** /api/claim's answer: the snapshot entry (null when the snapshot hasn't got the address) and the
 *  persona the address signed with on chain (null until it signs). `chain: 'down'` when the chain
 *  didn't answer, so `signed` is unknown (null) and signing waits. */
export interface YearbookStatus { claim: Claim | null; signed: string | null; chain?: 'down' }

/** The realm's limit, in characters (it counts runes, as [...s] does). */
export const MESSAGE_MAX = 140;
export const messageLength = (s: string) => [...s].length;

/** The DoContract message calling the realm's Sign for `caller` with its claim. */
export function signMsg(caller: string, c: Claim, message: string) {
  return {
    type: '/vm.m_call',
    value: {
      caller,
      send: '',
      pkg_path: CONFIG.YEARBOOK.REALM_PATH,
      func: 'Sign',
      args: [c.season, c.persona, c.achievements, c.stats, String(c.index), String(c.total), c.proof, message],
    },
  };
}

/** The realm's demo season: anyone can sign it, as a Visitor, with no recap behind it. */
export const DEMO_SEASON = 'demo';

/** The DoContract message for SignDemo(message), from `caller`. */
export function signDemoMsg(caller: string, message: string) {
  return { type: '/vm.m_call', value: { caller, send: '', pkg_path: CONFIG.YEARBOOK.REALM_PATH, func: 'SignDemo', args: [message] } };
}

/** An Adena DoContract answer: `{ code, status, type, message, data }`; on a chain error, data has its log. */
export interface AdenaTxResponse { status?: string; type?: string; message?: string; data?: unknown }
export type SignOutcome = 'signed' | 'rejected' | 'locked' | 'not-on-chain' | 'no-funds' | 'chain-down' | 'failed';
// Adena or the browser couldn't reach the chain's RPC: fetch failures as Chrome, Firefox and Safari word
// them, Node's socket errors, timeouts, and the gateway's 502/503/504.
const CHAIN_DOWN =
  /network ?error|network request failed|failed to fetch|fetch failed|load failed|timed? ?out|ECONNREFUSED|ECONNRESET|ENOTFOUND|EAI_AGAIN|socket hang up|bad gateway|service unavailable|gateway time-?out|\b(?:status|code|http|rpc|error)\b\W{0,3}50[234]\b/i;
export function signOutcome(r: AdenaTxResponse | null | undefined): SignOutcome {
  if (r?.status === 'success') return 'signed';
  switch (r?.type) {
    case 'TRANSACTION_REJECTED':
    case 'SIGN_REJECTED': return 'rejected';
    case 'WALLET_LOCKED': return 'locked';
  }
  const detail = `${r?.message ?? ''} ${JSON.stringify(r?.data ?? '')}`;
  // the realm's panics: no root posted for the season yet, or one other than the snapshot's
  if (/proof does not match|unknown season/.test(detail)) return 'not-on-chain';
  if (/insufficient/i.test(detail)) return 'no-funds';
  if (CHAIN_DOWN.test(`${r?.type ?? ''} ${detail}`)) return 'chain-down';
  return 'failed';
}

/** gnoweb's page for an address's signature. */
export function yearbookUrl(season: string, address: string): string {
  return `${CONFIG.YEARBOOK.GNOWEB_URL}/${CONFIG.YEARBOOK.REALM_PATH.replace(/^gno\.land\//, '')}:${season}/${address}`;
}

/** gnoweb's page for the lounge, where an address that signed takes its seat. */
export const loungeUrl = () => `${CONFIG.YEARBOOK.GNOWEB_URL}/${CONFIG.YEARBOOK.LOUNGE_PATH.replace(/^gno\.land\//, '')}`;

/** The string in a vm/qeval answer such as `("visitor" string)`; "" for anything else. */
export function qevalString(s: string): string {
  const m = /^\("((?:[^"\\]|\\.)*)" string\)$/.exec(s.trim());
  if (!m) return '';
  try {
    return JSON.parse(`"${m[1]}"`) as string;
  } catch {
    return '';
  }
}
