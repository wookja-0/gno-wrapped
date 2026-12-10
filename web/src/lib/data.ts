import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { cacheLife } from 'next/cache';
import { DAY_TX_CAP, seasonShares, type DayTx, type PersonasData, type SeasonData, type SeasonShares, type WrappedData } from './wrapped';
import type { Claim } from './yearbook';

// Backend (api/): GET /v1/{season}/{address} → WrappedData, /v1/{season}/share/{id} → redacted
// WrappedData, /v1/{season}/personas → PersonasData, /v1/{season} → meta, /v1/{season}/claim/{address} → Claim.
const API_URL = process.env.WRAPPED_API_URL ?? 'http://localhost:8080';

// Dev/test only: `?fixture=<name>` renders web/fixtures instead of API data.
export const FIXTURES_ENABLED = process.env.WRAPPED_FIXTURES === '1';
const FIXTURE_NAMES = ['full', 'no-builder-no-defi', 'day-one', 'whale', 'newcomer', 'missing-season'];

async function getJson<T>(url: string): Promise<T | null> {
  const res = await fetch(url);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`api ${res.status} for ${url}`);
  return (await res.json()) as T;
}

const v1 = (...parts: string[]) => `${API_URL}/v1/${parts.map(encodeURIComponent).join('/')}`;

// The batch follows the chain live, so responses are cached only for seconds.

/** The address's recap, or null when the API has none (→ EmptyState). */
export async function getWrapped(season: string, address: string): Promise<WrappedData | null> {
  'use cache';
  cacheLife('seconds');
  return getJson<WrappedData>(v1(season, address));
}

/** The address's entry in the yearbook claim snapshot, or null when the snapshot hasn't got it. */
export async function getClaim(season: string, address: string): Promise<Claim | null> {
  'use cache';
  cacheLife('seconds');
  return getJson<Claim>(v1(season, 'claim', address));
}

/** The redacted recap behind a share link, or null. */
export async function getShared(season: string, id: string): Promise<WrappedData | null> {
  'use cache';
  cacheLife('seconds');
  return getJson<WrappedData>(v1(season, 'share', id));
}

/** /personas data, or in fixture mode (tests) the fixture's when the api has none. */
export async function getPersonasOrFixture(season: string): Promise<PersonasData | null> {
  const p = await getPersonas(season).catch(() => null);
  return p ?? (await getFixturePersonas());
}

export async function getPersonas(season: string): Promise<PersonasData> {
  'use cache';
  cacheLife('minutes');
  return orThrow(await getJson<PersonasData>(v1(season, 'personas')), 'personas.json');
}

/** The address's first txs on a day for the calendar's day list ([] when none). */
export async function getDay(season: string, address: string, date: string): Promise<DayTx[]> {
  'use cache';
  cacheLife('seconds');
  return (await getJson<DayTx[]>(`${v1(season, address)}/days/${encodeURIComponent(date)}`)) ?? [];
}

/** Dev/test only: a fixture's day list, made up from its daily count and top realms. */
export async function getFixtureDay(name: string, date: string): Promise<DayTx[]> {
  const d = await getFixture(name);
  const i = d?.calendar?.daily ? (Date.parse(date) - Date.parse(d.season.start)) / 864e5 : -1;
  const n = Math.min(DAY_TX_CAP, d?.calendar?.daily?.[i] ?? 0);
  return Array.from({ length: n }, (_, k) => {
    const r = d!.topRealms[k % Math.max(1, d!.topRealms.length)];
    const m = 8 * 60 + k * 17; // from 08:00, every 17 minutes
    const time = `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    const hash = `fx${date.replaceAll('-', '')}${k}/hash+${k}=`;
    if (k % 4 === 3 || !r) return { hash, time, kind: 'send' };
    return { hash, time, kind: 'call', path: r.path, func: r.topFunc, ...(k === 0 ? { msgs: 2 } : {}) };
  });
}

/** The whole chain's season for /season; throws (callers show "not available") before the batch has written it. */
export async function getSeasonData(season: string): Promise<SeasonData> {
  'use cache';
  cacheLife('minutes');
  return orThrow(await getJson<SeasonData>(v1(season, 'season')), 'season.json');
}

// A missing season file throws instead of returning null, so it isn't cached: right after a deploy
// (or a data reset) the page recovers as soon as the batch writes the file, not minutes later.
function orThrow<T>(v: T | null, file: string): T {
  if (v === null) throw new Error(`no ${file} from the batch yet`);
  return v;
}

/** dataAsOf and the final flag for screens that have no per-address JSON (EmptyState). */
export async function getSeasonStatus(season: string): Promise<{ dataAsOf: string | null; final: boolean }> {
  'use cache';
  cacheLife('seconds');
  const m = await getJson<{ dataAsOf: string; final?: boolean }>(v1(season));
  return { dataAsOf: m?.dataAsOf ?? null, final: !!m?.final };
}

export async function getFixture(name: string, shared = false): Promise<WrappedData | null> {
  if (!FIXTURES_ENABLED || !FIXTURE_NAMES.includes(name)) return null;
  const d = JSON.parse(await readFile(path.join(process.cwd(), 'fixtures', `${name}.json`), 'utf8')) as WrappedData;
  return shared ? redactFixture(d) : d;
}

/** Dev/test only: persona and achievement counts for fixture recaps (real aggregates, no address). */
export async function getFixturePersonas(): Promise<PersonasData | null> {
  if (!FIXTURES_ENABLED) return null;
  return JSON.parse(await readFile(path.join(process.cwd(), 'fixtures', 'personas.json'), 'utf8')) as PersonasData;
}

/** Shares for a recap's rarity tiers; undefined until the batch has written personas.json. */
export async function getShares(season: string, fixture?: string): Promise<SeasonShares | undefined> {
  const p = fixture ? await getFixturePersonas() : await getPersonas(season).catch(() => null);
  return seasonShares(p);
}

/** Dev/test only: the fixture whose shareId this is, as its share view (for /compare). */
export async function getFixtureByShareId(id: string): Promise<WrappedData | null> {
  for (const name of FIXTURES_ENABLED ? FIXTURE_NAMES : []) {
    const d = await getFixture(name, true);
    if (d?.shareId === id) return d;
  }
  return null;
}

/** Dev-only mirror of the batch's redact() (batch/share.go), so share views can be tested on fixtures. */
function redactFixture(d: WrappedData): WrappedData {
  // fixtures abbreviate the owner's namespace ("gno.land/r/g1wrap.../hello"), so mask by prefix too
  const mask = (p: string) => p.split(d.address).join('…').replace(new RegExp(`${d.address.slice(0, 6)}[^/]*`, 'g'), '…');
  return {
    ...d, address: '', shared: true, hours: undefined, progress: undefined,
    firstTx: d.firstTx && { date: d.firstTx.date, mainnetDay: d.firstTx.mainnetDay },
    arrival: d.arrival && { of: d.arrival.of, tier: d.arrival.tier },
    achievements: d.achievements?.map(({ realms: _, ...a }) => a), // eslint-disable-line @typescript-eslint/no-unused-vars
    calendar: d.calendar && {
      weeks: Array.from({ length: Math.ceil((d.calendar.daily?.length ?? 0) / 7) }, (_, w) => (d.calendar!.daily ?? []).slice(w * 7, w * 7 + 7).filter((n) => n > 0).length),
      activeDays: d.calendar.activeDays, longestStreak: d.calendar.longestStreak,
    },
    topRealms: d.topRealms.map(({ order: _, ...r }) => ({ ...r, path: mask(r.path) })), // eslint-disable-line @typescript-eslint/no-unused-vars
    deployedRealms: d.deployedRealms.map(mask),
    builder: d.builder?.map((r) => ({ ...r, path: mask(r.path) })),
  };
}
