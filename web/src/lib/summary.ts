import { COPY, personaIn, type Copy } from './i18n';
import { personaColors, type MetricId } from './art';
import { CONFIG } from './config';
import type { CardVM } from '@/components/TradingCard';
import { ACHIEVEMENT_ORDER, earnedIds, fmt, fmtGas, fmtShort, rankTopPct, rarityOf, validate, type AchievementId, type PersonaInfo, type PersonasData, type Season, type SeasonShares, type WrappedData } from './wrapped';
import type { SummaryVM } from '@/components/SummaryExport';

/** The season, or null when validate() rejected it (screens then show the DATA ERROR banner). */
export const validSeason = (d: WrappedData): Season | null =>
  validate(d).some((e) => e.startsWith('season')) ? null : d.season;

export const seasonPill = (s: Season | null) =>
  s ? `MAINNET ${s.id.toUpperCase()} / ${fmtShort(s.start).toUpperCase()} - ${fmtShort(s.end).toUpperCase()}` : 'MAINNET / SEASON MISSING';

/** Summary stats shared by the page's headline row and the 1080x1920 export (hidden with their sections). */
export function summaryStats(d: WrappedData, c: Copy = COPY.en) {
  const rank = c.statRank(d.percentile || 0);
  const stats: { label: string; value: string; icon: MetricId }[] = [
    { label: c.statTransactions, value: fmt(d.txCount), icon: 'transactions' },
    { label: rank.label, value: rank.value, icon: 'rank' },
    { label: c.statArrived, value: c.statDay(d.firstTx?.mainnetDay ?? '?'), icon: 'arrival' },
  ];
  if (d.deployedRealms?.length) stats.push({ label: c.statDeployed, value: fmt(d.deployedRealms.length), icon: 'realms' });
  if (d.swaps?.count > 0) stats.push({ label: c.statSwaps, value: fmt(d.swaps.count), icon: 'swaps' });
  if (d.gasFeeGnot > 0) stats.push({ label: c.statGas, value: fmtGas(d.gasFeeGnot) + ' GNOT', icon: 'gas' });
  return stats;
}

export function topRealmDetail(d: WrappedData, c: Copy = COPY.en) {
  const top = d.topRealms?.[0];
  return top ? `${top.topFunc} · ${c.callsCount(top.calls)}` : '';
}

export function exportVm(d: WrappedData, c: Copy = COPY.en): SummaryVM {
  const season = validSeason(d);
  const top = d.topRealms?.[0];
  return {
    seasonPill: seasonPill(season),
    final: d.final,
    persona: personaIn(c, d.persona) ?? { id: '', title: '', line: '' },
    stats: summaryStats(d, c),
    topRealm: top ? { path: top.path, detail: topRealmDetail(d, c) } : null,
    dataAsOf: d.dataAsOf,
    achievements: { ids: earnedIds(d), label: c.achievementsOf(earnedIds(d).length) },
    copy: { persona: c.imagePersona, topRealm: c.imageTopRealm, footer: `${c.dataAsOf(d.dataAsOf)}${c.builtFrom}` },
  };
}

/** The 1080x1350 trading card ("Download card"). Coarse numbers only: no exact arrival order or rank. */
export function cardVm(d: WrappedData, c: Copy = COPY.en, shares?: SeasonShares): CardVM {
  const p = personaIn(c, d.persona) ?? { id: '', title: '', line: '' };
  const share = d.persona ? shares?.personas[d.persona.id] : undefined;
  const ids = earnedIds(d);
  return {
    seasonTag: `SEASON ${d.season.id.replace(/^s/i, '').toUpperCase()}${d.final ? ' · FINAL' : ''}`,
    seasonCode: d.season.id.toUpperCase(),
    final: d.final,
    persona: { id: p.id, title: p.title, line: p.line },
    colors: personaColors(p.id),
    rarity: share !== undefined ? rarityOf(share) : undefined,
    personaNote: share !== undefined ? c.personaShare(share) : undefined,
    rankNote: d.personaRank && d.persona ? c.rankTopNote(rankTopPct(d.personaRank), d.persona.id, p.title) : undefined,
    stats: [
      { label: c.statTransactions, value: fmt(d.txCount) },
      { label: c.statActiveDays, value: fmt(d.calendar?.activeDays ?? 0) },
      { label: c.statArrived, value: c.statDay(d.firstTx?.mainnetDay ?? '?') },
    ],
    achievements: ids.map((id) => ({ id, rarity: shares?.achievements[id] !== undefined ? rarityOf(shares.achievements[id]!) : undefined })),
    achievementsLabel: c.achievementsOf(ids.length),
    site: CONFIG.SHARE_BASE_URL.replace(/^https?:\/\//, ''),
    dataAsOf: c.dataAsOf(d.dataAsOf).replace(/ · $/, ''),
  };
}

/**
 * A persona's card in the season's set, for the home page: the same card as a recap's, filled with
 * the persona's own aggregates (how many addresses got it, their medians, their most earned
 * achievements) instead of one address's numbers.
 */
export function setCardVm(c: Copy, p: PersonasData, info: PersonaInfo): CardVM {
  const t = personaIn(c, info)!;
  const share = p.addresses ? info.count / p.addresses : 0;
  const ach = Object.entries(info.stats?.achievements ?? {})
    .filter((e): e is [AchievementId, number] => ACHIEVEMENT_ORDER.includes(e[0] as AchievementId) && !!e[1])
    .sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([id]) => ({ id, rarity: p.addresses ? rarityOf((p.achievements?.[id] ?? 0) / p.addresses) : undefined }));
  const med = (x: number | undefined) => (x === undefined ? '–' : fmt(x));
  return {
    seasonTag: `SEASON ${p.season.id.replace(/^s/i, '').toUpperCase()}${p.final ? ' · FINAL' : ''}`,
    seasonCode: p.season.id.toUpperCase(),
    final: p.final,
    persona: { id: t.id, title: t.title, line: t.line },
    colors: personaColors(t.id),
    rarity: p.addresses ? rarityOf(share) : undefined,
    personaNote: p.addresses ? c.personaShare(share) : undefined,
    stats: [
      { label: c.setAddresses, value: fmt(info.count) },
      { label: c.setMedianTxs, value: med(info.stats?.medianTxs) },
      { label: c.setMedianDays, value: med(info.stats?.medianDays) },
    ],
    achievements: ach,
    achievementsLabel: ach.length ? c.setMostEarned : '',
    site: CONFIG.SHARE_BASE_URL.replace(/^https?:\/\//, ''),
    dataAsOf: c.dataAsOf(p.dataAsOf).replace(/ · $/, ''),
  };
}
