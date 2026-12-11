/**
 * Copy in English and Korean here; Japanese, Chinese and Spanish in i18n-ja/zh/es.ts, in the same shapes. English reuses the display rules in wrapped.ts as they are (their tests
 * pin the wording); Korean has its own versions with the same inputs. Components pick one with
 * useCopy() (components/useLocale.ts). Persona names come from the batch in English, so they're
 * translated here by persona id.
 */
import {
  ACHIEVEMENTS, activityLead, arrivalSub, arrivalText, builderHeadline, countdownText, dayText, dayTxAction, defiLines, fmt, fmtDate,
  fmtGas, fmtShort, fuelLine, governanceLines, MILESTONES, personaRankText, personaRuleText, personaWhy, plural, RANK_METRIC,
  realmUseText, rankTopPct, SHARE, shareLink, sharePost, successText, summaryRank, topPairText, visitDiff, visitSnapshot, weekRange, weekText,
  xLength, X_MAX, ACHIEVEMENT_ORDER, MONTHS, progressText, realmOrderLine, realmOrderText, achievementsOfText, ordinal, sharePct, PERSONA_PLURAL, type Rarity, CHRONOTYPES, chronotypeLine, hourLabel, hourText,
  type AchievementId, type CalendarCell, type Chronotype, type Progress, type DayTx, type MilestoneId, type PersonaRule, type RankMetric, type RealmReport,
  type Season, type VisitSnapshot, type WrappedData,
} from './wrapped';
import { es } from './i18n-es';
import { ja } from './i18n-ja';
import { zh } from './i18n-zh';

export type Locale = 'en' | 'ko' | 'ja' | 'zh' | 'es';
export const LOCALES: Locale[] = ['en', 'ko', 'ja', 'zh', 'es'];
/** Each language in itself, for the menu; `LOCALE_SHORT` for the closed menu on a phone. */
export const LOCALE_NAMES: Record<Locale, string> = { en: 'English', ko: '한국어', ja: '日本語', zh: '中文', es: 'Español' };
export const LOCALE_SHORT: Record<Locale, string> = { en: 'EN', ko: 'KO', ja: 'JA', zh: 'ZH', es: 'ES' };
/** <html lang>: Chinese is Simplified. */
export const LOCALE_TAGS: Record<Locale, string> = { en: 'en', ko: 'ko', ja: 'ja', zh: 'zh-Hans', es: 'es' };

const n = (s: Season) => s.id.replace(/^s/i, '');

const en = {
  // chrome
  viewOnGnoscan: 'View on Gnoscan', share: 'Share', home: 'Realm Wrapped home', language: 'Language',
  siteNav: 'Site', navPersonas: 'Personas', navSeason: 'Season', themeToDark: 'Dark theme', themeToLight: 'Light theme',
  notFoundTitle: "There's nothing at this link.", notFoundText: 'It may have been typed wrong, or the page has moved. Your recap is one address away.', notFoundHome: 'Go to Realm Wrapped',
  dataAsOf: (d: string) => `Data as of ${d} · `, builtFrom: 'Built from public on-chain data', finalResults: 'Final results',
  updatedLive: 'Updated live', source: 'Source', noTrackers: 'No cookies or trackers', privacyLink: 'Privacy', unwrapAnother: 'Unwrap another address', full: 'FULL', short: 'SHORT',
  openOnGnoscan: (what: string) => `Open ${what} on Gnoscan`,
  live: 'LIVE', final: 'FINAL', liveLabel: 'Live season stats', finalLabel: 'Final season stats',
  addresses: (x: number) => `${fmt(x)} addresses`, transactions: (x: number) => `${fmt(x)} transactions`,
  block: (h: number) => `block #${fmt(h)}`, blockOnGnoscan: (h: number) => `Block ${fmt(h)} on Gnoscan`,
  countdown: countdownText,
  date: fmtDate, short_: fmtShort, week: weekRange, month: (m: number) => MONTHS[m], badge: (title: string) => `${title} badge`,

  // intro
  heroTop: (s: Season) => `gno.land Mainnet Season ${n(s)}`, heroMain: 'Unwrapped',
  heroSubNumbers: (a: number, t: number) => `${fmt(a)} addresses and ${fmt(t)} transactions so far. Here's how the season went, and where yours fits in.`,
  heroSub: "Here's how the season went on gno.land mainnet, and where yours fits in.",
  addrPlaceholder: 'Paste a g1… address',
  bandAction: 'Find my season',
  numTitle: 'A first season on mainnet, in numbers',
  numAddresses: 'addresses showed up on mainnet', numTransactions: 'transactions went through', numDeployed: 'realms were deployed',
  numArrivalsNote: 'New addresses, day by day', numTxsNote: 'Transactions, day by day', numCalledNote: (x: number) => `and ${fmt(x)} different realms were called`,
  topTitle: 'Top 5 realms of the season', topCalls: 'Calls', topCallers: 'Addresses that called it',
  topShare: (pct: number) => `${pct}% of every transaction this season`,
  topRowAddrs: (n: string) => `${n} addresses`, codeCopy: 'Copy path', codeCopied: 'Copied', codeMostCalled: '// called most', codeOnGnoweb: 'Read it on gno.land',
  codeRank: (k: number, addrs: string) => `// #${k} of the season · ${addrs} addresses called it`,
  crowdTitle: 'Who showed up',
  crowdMedian: (txs: number, days: number) => `Typically ${fmt(txs)} ${plural(txs, 'transaction', 'transactions')} over ${fmt(days)} ${plural(days, 'day', 'days')}`,
  crowdDays: (txs: string, days: number) => `${txs} transactions over ${days} days, day by day`,
  setTitle: (season: string) => `The Season ${season} set`,
  setText: 'Nine cards, one per persona, from the season\'s real numbers. The fewer addresses got a persona, the rarer its card. Open your recap to get yours.',
  setAddresses: 'Addresses', setMedianTxs: 'Median transactions', setMedianDays: 'Median active days', setMostEarned: 'Most earned',
  setCardOpen: (title: string) => `${title} card: hold it up close`, setCardTitle: 'A card from the set',
  busiest: (d: string) => `transactions on ${fmtDate(d)}, the busiest day of the season`,
  ybCountLine: (x: number): [string, string, string] => x === 0
    ? ['Nobody has signed the Season 1 yearbook yet. Yours could be the first line.', '', '']
    : ['The Season 1 yearbook has been signed ', fmt(x), x === 1 ? ' time, checked on chain.' : ' times, each checked on chain.'],
  ybOpenRealm: 'See the yearbook on gnoweb',
  demoTitle: 'Try signing the yearbook', demoSign: 'Sign the demo with Adena', demoSigned: 'Signed the demo yearbook.',
  demoLede: 'No Season 1 activity? The yearbook has an open demo season: sign it with any Adena address and watch the same realm put your line on chain.',
  howTitle: 'Your season, then your signature',
  howText: 'Open your recap from real mainnet activity, share it without your address, and sign the yearbook. The chain checks your persona before it takes your line.',
  closeTitle: 'A season is made by the people who showed up.',
  closeText: 'Open yours, and leave your line in the yearbook.',
  winAlt: "A recap's top: the persona Realm Hopper, its pixel badge and its rank",
  winCaption: 'A sample recap, from made-up activity.',
  connectAdena: 'Connect Adena', walletAddress: 'Wallet address', unwrap: 'Unwrap',
  trySample: 'Try a sample:', sampleActive: 'Active wallet', sampleEmpty: 'No activity',
  meetPersonas: 'Meet the 9 season personas →',
  errEmpty: 'Paste a g1… address first.', errInvalid: "That doesn't look like a gno.land address. It starts with g1 and is 40 characters long.",
  errAdenaRead: "Couldn't read an address from Adena. Paste it below instead.", errAdenaCancel: 'Adena connection was cancelled. Try again, or paste your address below.',
  errAdenaLocked: 'Adena is locked. Unlock it and try again, or paste your address below.',
  adenaUnsupportedTitle: 'Adena runs on a computer',
  adenaUnsupportedBody: 'Adena is a browser extension for Chrome, Edge, Brave and Firefox on a computer. Open this page there to connect.',
  adenaInstallTitle: "Adena isn't installed",
  adenaInstallBody: (store: string) => `Get it from ${store}, then reload this page to connect.`,
  adenaStore: { chromium: 'the Chrome Web Store', firefox: 'Firefox Add-ons' },
  adenaNoAccountTitle: 'Adena has no wallet yet',
  adenaNoAccountBody: "Adena is installed, but there's no wallet in it yet.",
  adenaNoAccountSteps: ["Open Adena from your browser's toolbar (it may be under the puzzle-piece icon)", 'Create a new wallet, or import one', 'Come back and try again'],
  installAdena: 'Install Adena', reloadPage: 'Reload this page', pasteAddress: 'Paste an address instead', copyPageLink: "Copy this page's link",
  or: 'or', adenaSteps: 'Steps',

  // privacy page
  privacy: {
    title: 'What Realm Wrapped knows about you',
    lede: 'Very little. It reads public gno.land chain data and shows it back to you. There are no accounts, cookies or trackers.',
    sections: [
      ['No cookies, no trackers', 'The site sets no cookies and loads no analytics scripts, ads or other third-party scripts. Your browser talks only to this site; fonts and icons are served from here too.'],
      ['Public chain data only', 'Recaps are built from the public gno.land transaction indexer: the same transactions anyone can see on Gnoscan. An address you paste is used only to look up its recap.'],
      ['Your Adena wallet', "Connect Adena asks Adena for one thing: your address. The site never asks Adena to sign or send anything, and you can disconnect it in Adena's connected sites at any time."],
      ['Share links', "A share link carries a random ID, not your address, and the recap behind it leaves out what points straight to your address: transaction hashes, your exact arrival order, day-by-day activity. Its numbers are still public data, so a determined person could match them against the chain. The several-wallets page is different: its link lists the addresses, so share it only if you mean to."],
      ['In your browser', 'Your language and the "Since your last visit" numbers are kept in your browser\'s local storage. They never leave your device, and clearing the site\'s data removes them.'],
      ['Visit counts', "To see how the site is used, the server adds each visit to that day's totals: the page, the site that sent you (such as X or Discord), phone or computer, browser language, country (looked up from your IP address in DB-IP's free database) and buttons such as Download card. A second visit the same day is recognized by a code made from your IP address and browser, which changes every day and is never saved. Only the totals are kept: no IP address, wallet address or browser details."],
      ['Server logs', 'Like most websites, the server logs requests to keep the site running: the page\'s link, which contains any wallet address you looked up, and your IP address. Logs aren\'t shared or used for anything else. Pages reach you through Amazon CloudFront, a CDN that passes requests on to this server and keeps copies of the site\'s own files (scripts and styles); it sees the same request, and sets no cookies.'],
      ['Open source', 'All of the code is public on GitHub, and the live site is built from it, so you can check any of the above. Questions or concerns: open an issue.'],
    ] as [string, string][],
    viewSource: 'View the source', openIssue: 'Open an issue',
  },

  // several wallets
  walletsTitle: 'Your wallets, together', walletsLabel: 'Wallets',
  walletsLede: (x: number, s: Season) => `${fmt(x)} wallets in Mainnet Season ${n(s)}, added up. Personas, ranks and achievements are decided for each wallet, so they stay per wallet.`,
  walletNoActivity: 'No activity this season', removeWallet: (short: string) => `Remove ${short}`,
  addWallet: 'Add a wallet', add: 'Add',
  addWalletHint: (max: number) => `Up to ${max} wallets. This page's link lists their addresses, so share it only if you mean to.`,
  moreWallets: 'More than one wallet?', moreWalletsHint: 'Add another address to see your wallets added up.',

  // yearbook (YearbookCard)
  ybPill: 'ON CHAIN', ybTitle: (season: string) => `Sign the Season ${season.replace(/^s/i, '')} yearbook`,
  ybLede: (persona: string) => `Put your persona, ${persona}, and your achievements on chain, with a line of your own. The realm checks them against the season's data, and other realms can read them back.`,
  ybMessage: 'Your line (optional)', ybPlaceholder: 'Leave a line for the yearbook', ybSign: 'Sign with Adena', ybSigning: 'Waiting for Adena…',
  ybPublic: 'Your signature and your line are public. You can take them back, though the chain\'s history keeps a trace.',
  ybTestnet: 'Signed on the gno.land testnet (Onyx): the fee is paid in test GNOT.', ybFaucet: 'Get test GNOT',
  ybCost: 'About 0.4 test GNOT: a fee of about 0.01, and a storage deposit that returns to you if you take your signature back.',
  ybSigned: (persona: string) => `Signed on chain as ${persona}.`, ybView: 'See your card on chain', ybLounge: 'Take your seat in the lounge', ybLoungeBar: 'Join the lounge bar',
  ybErrAccount: (a: string) => `Adena is on ${a}. Switch to this recap's address in Adena to sign it.`,
  ybErrCancel: 'Signing was cancelled.', ybErrLocked: 'Adena is locked. Unlock it and try again.',
  ybErrNotOnChain: "This season's data isn't on chain yet. Try again later.",
  ybErrFunds: 'Not enough test GNOT for the fee. Get some from the faucet, then try again.',
  ybErrFailed: "The signature didn't go through. Try again.",
  ybErrChainDown: "The testnet isn't answering. Try again in a few minutes.",
  ybChainDown: "The gno.land testnet isn't answering right now, so signing is paused. This card checks again by itself.",
  errWalletDup: 'That wallet is already here.', errWalletsMax: (max: number) => `Up to ${max} wallets at a time.`,
  introSeveral: 'Several wallets? Paste their addresses separated by commas.',
  introPickCta: 'Find your persona',
  statActiveDays: 'Active days', statStreak: 'Longest streak', statDays: (x: number) => `${fmt(x)} ${plural(x, 'day', 'days')}`,
  combinedRealms: 'Most-called realms across your wallets', combinedAchievements: 'Achievements, by wallet',
  achievementWallets: (x: number, of: number) => `${fmt(x)} of ${fmt(of)} wallets`,

  // status screens
  loading: 'Counting your blocks…', loadingShort: 'Loading…',
  emptyTitle: 'Your story starts next season.', emptyTx: (label: string) => `${label} transactions`,
  emptyLive: "No on-chain moves from this address yet. Make your first one on gno.land and there'll be something to unwrap.",
  emptyFinal: (label: string) => `This address made no on-chain moves in Mainnet ${label}, which is now over.`,
  emptyLiveNote: 'New activity shows up within a minute.', tryAnother: 'Try another address', ready: 'READY',
  seasonLabel: (s: string) => `Season ${s.replace(/^s/i, '')}`,

  // persona copy
  personaTitle: (id: string, fallback: string) => fallback || id,
  personaLine: (id: string, fallback: string) => fallback,
  personaWhy, personaRankText, personaRule: personaRuleText,
  rankedBy: (m: RankMetric) => `ranked by ${RANK_METRIC[m]}`, rankedByFull: (m: RankMetric) => `Ranked by ${RANK_METRIC[m]}.`,
  topPct: (r: Parameters<typeof rankTopPct>[0]) => `top ${rankTopPct(r)}%`,
  rankBig: (rank: number) => `#${fmt(rank)}`, rankOf: (of: number, id: string, title: string) => `of ${fmt(of)} ${PERSONA_PLURAL[id] ?? title}`,
  noRanking: (id: string) => (id === 'validator' ? 'No ranking: registering is the whole of it.' : 'No ranking: everyone here is just getting started.'),
  seasonPersona: (shared: boolean) => (shared ? 'Season persona' : 'Your season persona'), howPersonasWork: 'How personas work ↗',
  playStory: (shared: boolean) => (shared ? 'Play the story' : 'Play your story'),

  // headline stats (page + image download)
  statTransactions: 'Transactions', statArrived: 'Arrived on mainnet', statDay: (x: number | string) => `Day ${x}`,
  statDeployed: 'Realms deployed', statSwaps: 'Swaps on GnoSwap', statGas: 'Gas spent', statRank: summaryRank,
  statGasPer: (x: string) => `${x} GNOT per transaction`, seasonSwapsNote: (x: string) => `About ${x} a day`,
  glance: 'Season at a glance',

  // achievements, arrival, timeline
  achievementsTitle: 'Achievements', allAchievements: 'All achievements ↗', newTag: 'NEW',
  collected: (x: number, of: number) => `${x} / ${of}`, notEarned: 'not earned yet', achievementsOf: achievementsOfText,
  rarity: (r: Rarity) => ({ legendary: 'Legendary', epic: 'Epic', rare: 'Rare', common: 'Common' })[r],
  rarityShare: (share: number) => `${sharePct(share)} of addresses`,
  personaShare: (share: number) => `${sharePct(share)} of addresses got this persona`,
  rankTopNote: (pct: number, id: string, title: string) => `Top ${pct}% of ${PERSONA_PLURAL[id] ?? title}`,
  flipLabel: (title: string) => `${title} badge: flip it for the details`, flipHint: 'Tap the badge to flip it', flipBack: 'Tap to flip back',
  downloadCard: 'Download card',
  cardTitle: 'Your card', cardOpen: 'Your card: hold it up close',
  sharedCardTitle: 'Season card', sharedCardOpen: 'Season card: hold it up close',
  cardFlip: 'Turn the card over', cardHint: 'Tap the card to turn it over. Tap outside it to put it back.',
  linkPreview: 'How your link shows on X and Discord', shareGroup: 'Share', saveGroup: 'Save',
  againTitle: 'Another wallet?', againText: "Open another address's season from the start, or paste several to add them up.",
  achievement: (id: AchievementId) => ACHIEVEMENTS[id],
  milestone: (id: MilestoneId) => MILESTONES[id], firstTransaction: 'First transaction', timelineLabel: 'Season timeline',
  nextUpTitle: 'Next up', nextUpLede: 'Still in reach before the season ends.', progressText: (p: Progress) => progressText(p),
  arrivedOn: (date: string, shared: boolean) => `${shared ? 'They' : 'You'} arrived on ${fmtDate(date)}`,
  day: 'DAY', arrivalSub, arrivalText, viewFirstTx: 'View your first transaction',

  // activity
  sentThisSeason: 'This season you sent', txPlural: (x: number) => plural(x, 'transaction', 'transactions'),
  leastActive: 'Least active', mostActive: 'Most active', activityLead,
  moreActiveThan: (pct: number) => ['More active than ', `${pct}%`, ' of addresses'] as const,

  // calendar and day list
  calendarKicker: (shared: boolean) => (shared ? 'The season, week by week' : 'Your season, day by day'),
  activeDays: (x: number) => plural(x, 'active day', 'active days'),
  streak: (x: number) => `Longest streak: ${fmt(x)} ${plural(x, 'day', 'days')} in a row`,
  perDay: 'Transactions per day', perWeek: 'Active days per week',
  hintDay: 'Hover, or use the arrow keys; click a day for its list', hintWeek: 'Hover a week, or use the arrow keys',
  dayText, weekText, less: 'Less', more: 'More', zeroDays: '0 days', sevenDays: '7 days',
  daysWithTx: (x: number) => `${fmt(x)} ${plural(x, 'day', 'days')} with transactions`,
  activeDaysInAll: (x: number) => `${fmt(x)} active ${plural(x, 'day', 'days')} in all`,
  colDay: 'Day', colWeek: 'Week of', colTransactions: 'Transactions', colActiveDays: 'Active days', ofSeven: (x: number) => `${x} of 7`,
  noActivityYet: 'No activity yet.', chart: 'Chart', table: 'Table', viewOf: (label: string) => `${label}: view`, asTable: (label: string) => `${label} as a table`,
  dayTitle: (date: string, count: number) => [fmtShort(date), `· ${fmt(count)} ${plural(count, 'transaction', 'transactions')}`] as const,
  dayRegion: (date: string) => `Transactions on ${fmtShort(date)}`, closeDay: 'Close the day',
  dayLoadFailed: "Couldn't load this day.", tryAgain: 'Try again', dayTxAction,
  moreMessages: (x: number) => `+${x} more ${plural(x, 'message', 'messages')}`, gnoscan: 'Gnoscan',
  txAt: (time: string) => `Transaction at ${time} on Gnoscan`, moreThatDay: (x: number) => `+${fmt(x)} more that day on Gnoscan`,
  moreThatDayFrom: (x: number, short: string) => `+${fmt(x)} more from ${short} that day on Gnoscan`, fromWallet: (short: string) => `From ${short}`,
  timesUtc: 'Times are UTC.', pages: 'Pages', range: (a: number, b: number, of: number) => `${fmt(a)}–${fmt(b)} of ${fmt(of)}`,
  prevPage: 'Previous page', nextPage: 'Next page', page: (x: number) => `Page ${x}`,

  // time of day
  clockKicker: 'Your day on gno.land', chronotype: (id: Chronotype) => CHRONOTYPES[id],
  chronotypeLine: (t: { from: number; share: number }) => chronotypeLine(t),
  perHour: 'Transactions by hour of day', colHour: 'Hour', hourText, hourLabel, hintHour: 'Hover, or use the arrow keys',
  busiestHour: (h: number) => ['Busiest hour: ', hourLabel(h)] as const,
  clockTz: (tz: string, rounded: boolean) => `Hours in your time zone (${tz})${rounded ? ', to the nearest hour' : ''}.`,

  // realms, DeFi, fuel, builder, governance
  realmOrderText, realmOrderLine, callersNote: 'Callers in order of their first call; the realm\'s deployer and bots aren\'t counted.',
  mostCalledRealm: 'Your most-called realm', callPlural: (x: number) => plural(x, 'call', 'calls'),
  callsCount: (x: number) => `${fmt(x)} ${plural(x, 'call', 'calls')}`,
  madeThisSeason: 'This season you made', swapPlural: (x: number) => plural(x, 'swap on GnoSwap', 'swaps on GnoSwap'),
  weeklySwaps: 'Weekly swaps', busiestWeek: 'Busiest week: ', swapsShort: (x: number) => `${x} ${plural(x, 'swap', 'swaps')}`,
  weeklySwapsLabel: (weeks: number, range: string, x: number) => `Weekly swaps across ${weeks} weeks. Busiest week ${range} with ${x} swaps.`,
  favoritePair: 'Favorite pair: ', topPairText, defiLines, moreOnGnoSwap: 'More on GnoSwap',
  portfolio: 'Open your GnoSwap portfolio', portfolioHint: 'Connect this wallet on GnoSwap to see its positions.',
  burned: 'You burned', gasSpent: 'GNOT spent on gas', perTx: (x: string) => ["That's about ", `${x} GNOT`, ' per transaction. '] as const,
  fuelLine, successText,
  deployed: 'You deployed', realmPlural: (x: number) => plural(x, 'realm', 'realms'), builderHeadline, realmUseText,
  moreRealms: (x: number) => `+${fmt(x)} more`,
  govKicker: "On gno.land's GovDAO and GnoSwap governance you made", governanceLines,

  // share
  shareTitle: 'Share your Wrapped', shareToX: 'Share to X', copyDiscord: 'Copy for Discord', copyLink: 'Copy link',
  downloadImage: 'Download image', shareHint: 'The link and images never show your address.',
  copied: 'Copied — paste it in Discord', linkCopied: 'Link copied', copyFailed: "Couldn't copy", saved: (f: string) => `Saved ${f}`,
  saveFailed: "Couldn't save the image", sharePost,
  getYourOwn: 'Get your own Realm Wrapped', unwrapOwn: 'Unwrap your own',
  sharedLede: (s: Season) => `Someone shared their Mainnet Season ${n(s)} on gno.land with you. Paste your address or connect Adena to unwrap yours.`,
  shareCardAlt: (title: string, x: number) => `Share card: ${title}, ${fmt(x)} transactions`,

  // since your last visit
  sinceVisit: (since: string) => `Since your last visit on ${since}`, sinceVisitRegion: 'Since your last visit', dismiss: 'Dismiss',
  visitDiff: (prev: VisitSnapshot, d: WrappedData) => visitDiff(prev, d), visitDate: (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),

  // compare
  compareFriend: 'Compare with a friend: paste their share link', compareMine: 'Already have yours? Compare it with this one',
  theirLink: 'Their share link', yourLink: 'Your share link', compare: 'Compare',
  compareErr: 'That doesn’t look like a share link. It ends in /s/ and a 12-character ID.',
  compareTitle: 'Two recaps, side by side',
  compareLede: (s: Season) => `Mainnet Season ${n(s)} on gno.land, compared from two share links. Neither address is shown.`,
  openRecap: 'Open recap', compareAnother: 'Compare another', compareAnotherHint: 'Paste another share link to put it next to A.',
  compareCaption: 'Recap A and recap B; ▲ marks the one ahead in each row', stat: 'Stat', ahead: 'ahead', noneYet: 'None yet',
  compareLabel: (label: string) => label, comparison: 'Comparison', persona: 'Persona',
  recapWeeks: (side: string, weeks: number[]) => `Recap ${side}: ${weeks.join(', ')} active days per week`,
  weekOf: (range: string, x: number) => `Week of ${range}: ${x} of 7 days`,

  // persona detail (/personas/<id>)
  personaDetailsLabel: (title: string) => `${title}: details`, personaMore: 'Details →',
  allPersonas: '← All personas', personaOf: (i: number, n: number) => `${String(i).padStart(2, '0')} / ${String(n).padStart(2, '0')}`,
  personaOrder: (i: number) => (i === 0 ? 'Checked first.' : `Checked ${ordinal(i + 1)}, only if none of the ${i} before it fit.`),
  statsTitle: (id: string, title: string) => `How ${PERSONA_PLURAL[id] ?? title} spent the season`,
  medianTxs: 'Transactions (median)', medianDays: 'Active days (median)', busiestTime: 'Busiest time of day (your time zone)',
  realmsTheyUsed: 'Realms they called most', ofThem: (x: number) => `${fmt(x)} of them`,
  achievementsTheyHold: 'Achievements they hold', heldBy: (pct: string) => `${pct} of them`,
  pdHours: (tz: string) => `When they were on chain (${tz})`,
  top10Line: (n: number, m: RankMetric) => `The top 10% have ${fmt(n)} or more ${RANK_METRIC[m]}.`,
  fewerThan5: 'fewer than 5', smallGroups: 'Anything counted over fewer than 5 addresses is left out; bots are left out too.',
  prevPersona: 'Previous persona', nextPersona: 'Next persona', personaStatsNone: 'No stats yet.',

  // personas page
  personasTitle: 'Nine personas, one per address',
  personasLede: "Your persona isn't a score or a rank. It's one label picked from your on-chain activity this season: the rules below are checked in order, and the first one that fits is yours.",
  personasUnavailable: "Persona data isn't available right now.",
  ofAddresses: (pct: number) => `${pct.toFixed(1)}% of addresses`,
  shareOfAddresses: (pct: number, x: number) => `${pct < 1 ? pct.toFixed(1) : Math.round(pct)}% · ${fmt(x)} addresses`,
  achievementsLede: 'On top of your persona, collect any of these. They show on your recap when you have them.',
  achievementShare: (pct: number, x: number) => `${pct.toFixed(1)}% · ${fmt(x)} addresses`,
  personasNote: (x: number, s: Season, asOf: string) => `Based on ${fmt(x)} addresses with activity in Mainnet Season ${n(s)}, as of ${asOf}. "Moves" are the messages inside your transactions; wugnot counts as DeFi because it wraps GNOT for GnoSwap. Your rank within your persona shows on your own recap and in what you choose to share; there is no public list of ranks.`,
  findPersona: 'Find your persona', wholeSeason: 'The whole season →',

  // season page
  seasonTitle: (s: Season) => `Mainnet Season ${n(s)}, all of gno.land`,
  seasonLede: (final: boolean) => `Every address, every realm and every block of the season${final ? '' : ' so far'}: the chain's own recap, built from the same public data as yours.`,
  seasonUnavailable: "Season data isn't available right now.", inNumbers: 'The season in numbers',
  seasonStats: { addresses: 'Addresses', transactions: 'Transactions', swaps: 'Swaps on GnoSwap', deployed: 'Realms deployed', gas: 'GNOT spent on gas' },
  busiestDay: 'Busiest day: ', newAddresses: 'New addresses per day',
  arrivalsLine: (total: number, final: boolean) => `${fmt(total)} ${plural(total, 'address', 'addresses')} ${final ? 'this season' : 'so far'}`,
  mostArrived: '; the most arrived on ', mostUsedRealms: (x: number) => `Most-used realms, by addresses that called them (${fmt(x)} realms called in all)`,
  addressesWord: 'addresses', seasonNote: (asOf: string) => `Data as of ${asOf}. Counts are successful transactions; days are UTC. A realm path can contain the address of whoever deployed it, as on any explorer.`,
  findRecap: 'Find your recap', personasAndAchievements: 'Personas and achievements →',
  peak: (text: string) => `Peak: ${text}`, nothingYet: 'Nothing yet.', inAll: (x: number, unit: string) => `${fmt(x)} ${unit} in all`,
  unitTx: ['transaction', 'transactions'] as const, unitNewAddress: ['new address', 'new addresses'] as const,
  dayValue: (x: number, unit: readonly [string, string], date: string) => `${fmt(x)} ${plural(x, unit[0], unit[1])} on ${fmtShort(date)}`,
  dayFuture: (date: string) => `${fmtShort(date)} hasn't happened yet`,

  // story
  story: {
    label: 'Season story', close: 'Close the story', paused: ' · PAUSED', hint: 'Tap or → for next · hold to pause',
    introTitle: (shared: boolean, s: Season) => `${shared ? 'A' : 'Your'} Mainnet Season ${n(s)} on gno.land`, introLine: "Let's unwrap it.",
    introLineFinal: "The season is over. Here's how it went.", complete: (s: Season) => `SEASON ${n(s)} · COMPLETE`,
    arrived: (shared: boolean, date: string) => `${shared ? 'They' : 'You'} arrived on ${fmtDate(date)}`,
    dayOne: 'Here from the start.', ofMainnet: 'of mainnet',
    sent: (shared: boolean) => `This season ${shared ? 'they' : 'you'} sent`,
    moreActive: (pct: number) => ['More active than ', `${pct}%`, ' of addresses.'] as const,
    showedUp: (shared: boolean) => `${shared ? 'They' : 'You'} showed up on`, dayPlural: (x: number) => plural(x, 'day', 'days'),
    streak: (x: number) => ['Longest streak: ', `${fmt(x)} ${plural(x, 'day', 'days')}`, ' in a row.'] as const,
    byTheClock: "By the clock, you're", clockSub: (h: number, tz: string) => `Busiest hour: ${hourLabel(h)} (${tz})`,
    topRealm: (shared: boolean) => `${shared ? 'Their' : 'Your'} most-called realm`,
    callsMostly: (x: number, fn: string) => `${plural(x, 'call', 'calls')}, mostly ${fn}`,
    onGnoSwap: (shared: boolean) => `On GnoSwap ${shared ? 'they' : 'you'} made`, swapPlural: (x: number) => plural(x, 'swap', 'swaps'),
    deployed: (shared: boolean) => `${shared ? 'They' : 'You'} deployed`,
    builderLine: (d: WrappedData) => { const h = builderHeadline(d); return h && d.shared ? h.replace('Your', 'Their') : h; },
    hadSay: (shared: boolean) => `${shared ? 'They' : 'You'} had a say`, unlocked: (shared: boolean) => `${shared ? 'They' : 'You'} unlocked`,
    persona: (shared: boolean) => `${shared ? 'Their' : 'Your'} season persona`,
    outro: (shared: boolean, s: Season, final: boolean) => `That's ${shared ? 'their' : 'your'} Mainnet Season ${n(s)}${final ? '' : ' so far'}.`,
  },

  // image download
  imagePersona: 'Your season persona', imageTopRealm: 'Top realm',
};

// English literals widened to string, so the Korean copy can say other things in the same shapes.
type Widen<T> = T extends string ? string
  : T extends readonly [infer A, infer B, infer C] ? readonly [Widen<A>, Widen<B>, Widen<C>]
  : T extends readonly [infer A, infer B] ? readonly [Widen<A>, Widen<B>]
  : T extends (...a: infer P) => infer R ? (...a: P) => Widen<R>
  : T extends object ? { [K in keyof T]: Widen<T[K]> }
  : T;
export type Copy = Widen<typeof en>;

// ---------- Korean ----------

const MON = (iso: string) => Number(iso.slice(5, 7));
const DAY = (iso: string) => Number(iso.slice(8, 10));
const koShort = (iso: string) => `${MON(iso)}월 ${DAY(iso)}일`;
const koDate = (iso: string) => `${iso.slice(0, 4)}년 ${koShort(iso)}`;
function koWeek(i: number, start: string): string {
  const s = new Date(Date.parse(start) + i * 7 * 864e5).toISOString().slice(0, 10);
  const e = new Date(Date.parse(s) + 6 * 864e5).toISOString().slice(0, 10);
  return MON(s) === MON(e) ? `${koShort(s)}–${DAY(e)}일` : `${koShort(s)}–${koShort(e)}`;
}

const KO_PERSONA: Record<string, [string, string]> = {
  builder: ['빌더', '메인넷에 직접 코드를 올렸어요.'],
  validator: ['밸리데이터', '체인을 함께 돌리겠다고 손을 들었어요.'],
  'day-one-explorer': ['첫날 탐험가', '지도가 그려지기도 전에 이미 와 있었어요.'],
  'realm-hopper': ['렐름 호퍼', '한 렐름에 오래 머무른 적이 없어요.'],
  'defi-pilot': ['디파이 파일럿', '스왑, 풀, 스테이킹까지. GnoSwap이 본거지였어요.'],
  collector: ['컬렉터', 'gno.land 곳곳에서 민팅하고 사들였어요.'],
  'player-one': ['플레이어 원', '온체인 게임에 가장 많은 시간을 쏟았어요.'],
  'gnot-courier': ['GNOT 배달부', '지갑 사이로 GNOT을 부지런히 날랐어요.'],
  'first-steps': ['첫걸음', '누구나 처음은 있어요.'],
};
const koTitle = (id: string, fallback: string) => KO_PERSONA[id]?.[0] ?? fallback;
/** "빌더는", "디파이 파일럿은": 은 after a final consonant, 는 otherwise (non-Hangul endings take 는). */
const topicOf = (word: string) => {
  const ch = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (ch >= 0 && ch < 11172 && ch % 28 !== 0 ? '은' : '는');
};
const KO_METRIC: Record<RankMetric, string> = {
  deployed: '배포한 렐름 수', firstTx: '첫 트랜잭션 시점', realms: '호출한 렐름 수', defi: 'GnoSwap·wugnot 활동 수',
  collect: 'NFT 민팅·구매 수', play: '온체인 게임 활동 수', transfer: 'GNOT 전송 수',
};
const KO_CATEGORY: Record<string, string> = { defi: 'GnoSwap과 wugnot', collect: 'NFT 민팅·구매', play: '온체인 게임' };
const pct = (x: number) => `${Math.round(x * 100)}%`;

const KO_ACH: Record<AchievementId, { title: string; rule: string; text: (v?: number, realms?: string[]) => string }> = {
  early: { title: '선발대', rule: '메인넷에 도착한 첫 1,000개 주소 안에 들었어요.', text: (v) => `메인넷 첫 ${fmt(v ?? 1000)}명 안에 들었어요.` },
  pioneer: {
    title: '렐름 개척자', rule: '50개 이상 주소가 쓰는 렐름을 처음 호출한 10명 안에 들었어요(배포자는 제외).',
    text: (v = 1, realms) => (realms?.length ? (v === 1 ? `이 렐름을 처음 호출한 10명 중 하나예요: ${realms[0]}` : `인기 렐름 ${fmt(v)}곳에서 처음 호출한 10명 안에 들었어요(${realms[0]} 등).`) : `인기 렐름 ${fmt(v)}곳에서 처음 호출한 10명 안에 들었어요.`),
  },
  citizen: { title: '한 표 행사', rule: 'gno.land GovDAO나 GnoSwap 거버넌스 제안에 투표하거나 제안했어요.', text: (v = 1) => `이번 시즌 거버넌스 투표·제안 ${fmt(v)}회.` },
  streak: { title: '연속 출석', rule: '3일 이상 연속으로 활동했어요(UTC 기준).', text: (v) => `${fmt(v ?? 3)}일 연속 gno.land에서 활동했어요.` },
  'triple-threat': { title: '삼관왕', rule: '디파이, NFT, 온체인 게임을 모두 써봤어요.', text: () => '디파이, NFT, 온체인 게임. 셋 다 해봤어요.' },
  'gas-saver': { title: '가스 절약왕', rule: '트랜잭션 5회 이상이면서 트랜잭션당 가스가 하위 10%예요.', text: () => '이번 시즌 트랜잭션당 가스가 가장 적은 편이에요.' },
  'validators-friend': { title: '밸리데이터의 친구', rule: '낸 가스 총액이 상위 10%예요.', text: () => '가스 총액 상위 10%. 밸리데이터가 고마워해요.' },
  century: { title: '백 번 클럽', rule: '이번 시즌 트랜잭션이 100회 이상이에요.', text: (v) => `이번 시즌 트랜잭션 ${fmt(v ?? 100)}회.` },
  regular: { title: '단골', rule: '이번 시즌 30일 이상 활동했어요(UTC 기준).', text: (v) => `이번 시즌 ${fmt(v ?? 30)}일 활동했어요.` },
  flawless: { title: '무결점', rule: '이번 시즌 트랜잭션 20회 이상, 실패는 한 번도 없어요.', text: (v) => `트랜잭션 ${fmt(v ?? 20)}회, 실패 0회.` },
  'token-gardener': { title: '토큰 정원사', rule: 'GnoSwap 포지션을 열거나 스테이킹했거나, GNS를 위임했어요.', text: () => 'GnoSwap에 토큰을 심어 키웠어요.' },
};
const KO_TRY: Record<NonNullable<Progress['missing']>[number], string> = { defi: '디파이', collect: 'NFT', play: '온체인 게임' };
const KO_CHRONO: Record<Chronotype, string> = { 'night-owl': '올빼미형', 'early-bird': '아침형', afternoon: '오후형', evening: '저녁형' };
const KO_MILESTONE: Record<MilestoneId, string> = { 'first-swap': 'GnoSwap 첫 스왑', 'first-collect': '첫 NFT 민팅·구매', 'first-deploy': '첫 렐름 배포', 'tx-100': '100번째 트랜잭션' };

function koSharePost(d: WrappedData): string {
  // the same lines as the English post, in Korean; X counts Hangul as 2, so check the length too
  const p = d.percentile || 0;
  const rank = p >= 50 ? `주소 중 상위 ${Math.max(1, 100 - p)}%` : p >= 25 ? `주소의 ${p}%보다 활발` : '';
  const day = d.firstTx?.mainnetDay;
  const lines = [
    d.persona?.title && `🏷️ 페르소나: ${koTitle(d.persona.id, d.persona.title)}`,
    `📈 트랜잭션 ${fmt(d.txCount)}회${rank ? ` · ${rank}` : ''}`,
    day ? `🚀 ${day === 1 ? '메인넷 첫날부터' : `메인넷 ${day}일차에 도착`}${d.arrival?.tier && d.arrival.tier <= 1000 ? ` · 첫 ${fmt(d.arrival.tier)}명 안` : ''}` : '',
    d.deployedRealms?.length ? `🛠️ 렐름 ${fmt(d.deployedRealms.length)}개 배포` : '',
    d.swaps?.count ? `🔄 GnoSwap 스왑 ${fmt(d.swaps.count)}회` : '',
  ].filter(Boolean) as string[];
  const link = shareLink(d), tag = SHARE.HASHTAG;
  const head = `gno.land에서 보낸 나의 메인넷 시즌 ${n(d.season)}${d.final ? ' 최종 결산' : ''} 🎁`;
  const build = (body: string[]) => [head, '', ...body, '', '내 결과도 확인해 보세요 👇', link, '', tag].join('\n');
  let post = build(lines);
  for (let k = lines.length - 1; k >= 2 && xLength(post) > X_MAX; k--) post = build(lines.slice(0, k)); // optional lines go first
  return post;
}

const ko: Copy = {
  ...en,
  viewOnGnoscan: 'Gnoscan에서 보기', share: '공유', home: 'Realm Wrapped 홈', language: '언어',
  siteNav: '사이트', navPersonas: '페르소나', navSeason: '시즌', themeToDark: '어두운 화면', themeToLight: '밝은 화면',
  notFoundTitle: '이 링크에는 아무것도 없어요.', notFoundText: '주소가 잘못 입력됐거나 페이지가 옮겨졌을 수 있어요. 내 리캡은 주소 하나면 열려요.', notFoundHome: 'Realm Wrapped로 가기',
  dataAsOf: (d) => `${d} 기준 · `, builtFrom: '공개 온체인 데이터로 만들었어요', finalResults: '최종 결과', updatedLive: '실시간 반영',
  noTrackers: '쿠키·추적 없음', privacyLink: '개인정보',
  source: '소스', unwrapAnother: '다른 주소 열어보기', full: '전체', short: '줄이기', openOnGnoscan: (w) => `Gnoscan에서 ${w} 열기`,
  liveLabel: '실시간 시즌 통계', finalLabel: '시즌 최종 통계',
  addresses: (x) => `주소 ${fmt(x)}개`, transactions: (x) => `트랜잭션 ${fmt(x)}건`, block: (h) => `블록 #${fmt(h)}`, blockOnGnoscan: (h) => `Gnoscan에서 블록 ${fmt(h)} 보기`,
  countdown: (s, left) => (left === 0 ? `메인넷 시즌 ${n(s)} 마지막 날` : `메인넷 시즌 ${n(s)} 종료까지 ${fmt(left)}일`),
  date: koDate, short_: koShort, week: koWeek, month: (m) => `${m + 1}월`, badge: (t) => `${t} 배지`,

  heroTop: (s) => `gno.land 메인넷 시즌 ${n(s)}`, heroMain: '결산',
  heroSubNumbers: (a, t) => `지금까지 주소 ${fmt(a)}개, 트랜잭션 ${fmt(t)}건. 이번 시즌이 어땠는지, 그 안에서 내 자리는 어디인지 확인해 보세요.`,
  heroSub: 'gno.land 메인넷의 이번 시즌이 어땠는지, 그 안에서 내 자리는 어디인지 확인해 보세요.',
  addrPlaceholder: 'g1… 주소 붙여넣기',
  bandAction: '내 시즌 찾기',
  numTitle: '숫자로 본 메인넷의 첫 시즌',
  numAddresses: '개 주소가 메인넷에 왔어요', numTransactions: '건의 트랜잭션이 처리됐어요', numDeployed: '개 realm이 배포됐어요',
  numArrivalsNote: '하루하루 새로 온 주소', numTxsNote: '하루하루 처리된 트랜잭션', numCalledNote: (x) => `서로 다른 realm ${fmt(x)}개가 호출됐어요`,
  topTitle: '시즌 Top 5 realm', topCalls: '호출', topCallers: '호출한 주소',
  topShare: (pct) => `이번 시즌 전체 트랜잭션의 ${pct}%`,
  topRowAddrs: (n) => `주소 ${n}개`, codeCopy: '경로 복사', codeCopied: '복사됨', codeMostCalled: '// 가장 많이 호출됨', codeOnGnoweb: 'gno.land에서 코드 보기',
  codeRank: (k, addrs) => `// 시즌 ${k}위 · 주소 ${addrs}개가 호출`,
  crowdTitle: '누가 함께했을까',
  crowdMedian: (txs, days) => `보통 ${fmt(days)}일 동안 트랜잭션 ${fmt(txs)}건`,
  crowdDays: (txs, days) => `${days}일 동안 트랜잭션 ${txs}건, 하루씩`,
  setTitle: (season) => `시즌 ${season} 카드 세트`,
  setText: '페르소나마다 한 장씩, 시즌의 실제 숫자로 만든 아홉 장의 카드예요. 받은 주소가 적을수록 희귀한 카드예요. 리캡을 열면 내 카드를 받아요.',
  setAddresses: '주소', setMedianTxs: '트랜잭션 중앙값', setMedianDays: '활동일 중앙값', setMostEarned: '가장 많이 얻은 업적',
  setCardOpen: (title) => `${title} 카드: 가까이 보기`, setCardTitle: '세트의 카드',
  busiest: (d) => `건의 트랜잭션, ${koDate(d)}이 시즌에서 가장 바빴던 날`,
  ybCountLine: (x) => x === 0
    ? ['아직 시즌 1 졸업앨범에 서명한 사람이 없어요. 첫 줄의 주인공이 되어 보세요.', '', '']
    : ['시즌 1 졸업앨범에 ', `${fmt(x)}명`, '이 서명했어요. 모두 체인이 확인한 서명이에요.'],
  ybOpenRealm: 'gnoweb에서 졸업앨범 보기',
  demoTitle: '졸업앨범 서명 체험하기', demoSign: 'Adena로 데모 서명', demoSigned: '데모 졸업앨범에 서명했어요.',
  demoLede: '시즌 1 활동이 없어도 괜찮아요. 누구나 서명할 수 있는 데모 시즌에 아무 Adena 주소로 서명하고, 같은 realm이 내 한 줄을 체인에 남기는 걸 확인해 보세요.',
  howTitle: '내 시즌, 그리고 내 서명',
  howText: '실제 메인넷 기록으로 리캡을 열고, 주소 없이 공유하고, 졸업앨범에 서명하세요. 체인이 페르소나를 확인한 뒤에 한 줄을 받아요.',
  closeTitle: '시즌은 함께한 사람들이 만들어요.',
  closeText: '내 시즌을 열고, 졸업앨범에 한 줄을 남기세요.',
  winAlt: '리캡 첫 화면: 렐름 호퍼 페르소나와 픽셀 배지, 순위',
  winCaption: '가상의 활동으로 만든 예시 리캡이에요.',
  connectAdena: 'Adena 연결', walletAddress: '지갑 주소', unwrap: '열어보기',
  trySample: '샘플 보기:', sampleActive: '활발한 지갑', sampleEmpty: '활동 없음',
  meetPersonas: '시즌 페르소나 9종 보기 →',
  errEmpty: '먼저 g1… 주소를 붙여넣어 주세요.', errInvalid: 'gno.land 주소가 아닌 것 같아요. g1으로 시작하는 40자 주소예요.',
  errAdenaRead: 'Adena에서 주소를 읽지 못했어요. 아래에 직접 붙여넣어 주세요.', errAdenaCancel: 'Adena 연결이 취소됐어요. 다시 시도하거나 아래에 주소를 붙여넣어 주세요.',
  errAdenaLocked: 'Adena가 잠겨 있어요. 잠금을 풀고 다시 시도하거나 아래에 주소를 붙여넣어 주세요.',
  adenaUnsupportedTitle: 'Adena는 컴퓨터 브라우저에서 쓸 수 있어요',
  adenaUnsupportedBody: 'Adena는 컴퓨터의 Chrome, Edge, Brave, Firefox에서 쓰는 브라우저 확장 프로그램이에요. 그 브라우저에서 이 페이지를 열어 연결해 주세요.',
  adenaInstallTitle: 'Adena가 설치돼 있지 않아요',
  adenaInstallBody: (store) => `${store}에서 설치한 뒤 이 페이지를 새로고침하면 연결돼요.`,
  adenaStore: { chromium: 'Chrome 웹 스토어', firefox: 'Firefox 부가 기능' },
  adenaNoAccountTitle: 'Adena에 지갑이 아직 없어요',
  adenaNoAccountBody: 'Adena는 설치돼 있지만 안에 지갑이 아직 없어요.',
  adenaNoAccountSteps: ['브라우저 툴바에서 Adena 열기(퍼즐 모양 아이콘 안에 있을 수 있어요)', '새 지갑을 만들거나 기존 지갑 가져오기', '돌아와서 다시 시도'],
  installAdena: 'Adena 설치', reloadPage: '페이지 새로고침', pasteAddress: '주소 직접 붙여넣기', copyPageLink: '이 페이지 링크 복사',
  or: '또는', adenaSteps: '순서',

  privacy: {
    title: 'Realm Wrapped가 아는 것',
    lede: '거의 없어요. 공개된 gno.land 체인 데이터를 읽어서 보여줄 뿐이에요. 계정도, 쿠키도, 추적 도구도 없어요.',
    sections: [
      ['쿠키·추적 도구 없음', '쿠키를 만들지 않고, 분석 스크립트·광고·외부 스크립트도 불러오지 않아요. 브라우저는 이 사이트하고만 통신하고, 폰트와 아이콘도 이 사이트에서 내려받아요.'],
      ['공개 체인 데이터만', '결과는 공개된 gno.land 트랜잭션 인덱서 데이터로 만들어요. Gnoscan에서 누구나 볼 수 있는 바로 그 트랜잭션이에요. 붙여넣은 주소는 그 주소의 결과를 찾는 데만 써요.'],
      ['Adena 지갑', 'Adena 연결은 딱 하나, 지갑 주소만 요청해요. 서명이나 전송은 절대 요청하지 않고, Adena의 연결된 사이트 목록에서 언제든 연결을 끊을 수 있어요.'],
      ['공유 링크', '공유 링크에는 주소 대신 무작위 ID가 들어가고, 주소로 바로 이어지는 정보(트랜잭션 해시, 정확한 도착 순서, 날짜별 활동)는 빠져요. 다만 숫자 자체는 공개 데이터라 마음먹으면 체인과 대조해 볼 수는 있어요. 지갑 모아보기 페이지는 달라요. 링크에 주소들이 그대로 들어가니 공유할 때 주의하세요.'],
      ['브라우저에 남는 것', '언어 설정과 "지난 방문 이후" 숫자는 브라우저의 로컬 저장소에만 있어요. 기기 밖으로 나가지 않고, 사이트 데이터를 지우면 사라져요.'],
      ['방문 집계', '사이트가 어떻게 쓰이는지 보려고 서버가 방문을 그날 합계에 더해요. 어느 페이지인지, 어디서 왔는지(X, Discord 등), 휴대폰인지 컴퓨터인지, 브라우저 언어, 국가(IP 주소로 DB-IP의 무료 데이터베이스에서 찾아요), 카드 저장 같은 버튼을 눌렀는지예요. 같은 날 다시 온 방문은 IP 주소와 브라우저로 만든 코드로 알아보는데, 이 코드는 매일 바뀌고 저장되지 않아요. 남는 건 합계뿐이고 IP 주소, 지갑 주소, 브라우저 정보는 남지 않아요.'],
      ['서버 로그', '여느 웹사이트처럼 사이트 운영을 위해 서버가 요청을 기록해요. 페이지 링크(조회한 지갑 주소가 들어 있어요)와 IP 주소예요. 로그는 공유하거나 다른 용도로 쓰지 않아요. 페이지는 CDN인 Amazon CloudFront를 거쳐 전달돼요. CloudFront는 요청을 이 서버로 넘기고 사이트 자체 파일(스크립트·스타일)의 사본을 보관해요. 같은 요청을 보지만 쿠키는 남기지 않아요.'],
      ['오픈소스', '코드는 전부 GitHub에 공개돼 있고 실제 사이트도 그 코드로 만들어져서, 위 내용을 직접 확인할 수 있어요. 궁금하거나 걱정되는 점은 이슈로 남겨 주세요.'],
    ],
    viewSource: '소스 보기', openIssue: '이슈 남기기',
  },

  walletsTitle: '내 지갑 모아보기', walletsLabel: '지갑',
  walletsLede: (x, s) => `메인넷 시즌 ${n(s)}의 지갑 ${fmt(x)}개를 합쳤어요. 페르소나·순위·업적은 지갑마다 따로 정해져서 지갑별로 보여줘요.`,
  walletNoActivity: '이번 시즌 활동 없음', removeWallet: (short) => `${short} 빼기`,
  addWallet: '지갑 추가', add: '추가',
  addWalletHint: (max) => `최대 ${max}개까지. 이 페이지 링크에는 주소들이 들어 있으니 공유할 때 주의하세요.`,
  moreWallets: '지갑이 여러 개인가요?', moreWalletsHint: '다른 주소를 추가하면 지갑들을 합쳐서 볼 수 있어요.',

  // yearbook (YearbookCard)
  ybPill: 'ON CHAIN', ybTitle: (season) => `시즌 ${season.replace(/^s/i, '')} 졸업앨범에 서명하기`,
  ybLede: (persona) => `페르소나(${persona})와 업적을 내 한 줄과 함께 체인에 남겨요. realm이 시즌 데이터와 맞는지 직접 확인하고, 다른 realm도 이 기록을 읽을 수 있어요.`,
  ybMessage: '남길 한 줄 (선택)', ybPlaceholder: '졸업앨범에 남길 한 줄', ybSign: 'Adena로 서명', ybSigning: 'Adena 승인 대기 중…',
  ybPublic: '서명과 한 줄은 공개돼요. 나중에 취소할 수 있지만, 체인 기록에는 흔적이 남아요.',
  ybTestnet: 'gno.land 테스트넷(Onyx)에 서명해요. 수수료는 테스트 GNOT로 내요.', ybFaucet: '테스트 GNOT 받기',
  ybCost: '약 0.4 테스트 GNOT가 들어요. 수수료는 0.01 정도이고, 나머지는 서명을 취소하면 돌려받는 저장 보증금이에요.',
  ybSigned: (persona) => `${persona} 페르소나로 체인에 서명했어요.`, ybView: '체인에 올라간 내 카드 보기', ybLounge: '라운지에서 내 자리 앉기', ybLoungeBar: '라운지 바에 들르기',
  ybErrAccount: (a) => `Adena가 ${a} 계정이에요. Adena에서 이 리캡의 주소로 바꾼 뒤 서명해 주세요.`,
  ybErrCancel: '서명이 취소됐어요.', ybErrLocked: 'Adena가 잠겨 있어요. 잠금을 풀고 다시 시도해 주세요.',
  ybErrNotOnChain: '이번 시즌 데이터가 아직 체인에 올라가지 않았어요. 잠시 뒤에 다시 시도해 주세요.',
  ybErrFunds: '수수료를 낼 테스트 GNOT가 부족해요. faucet에서 받은 뒤 다시 시도해 주세요.',
  ybErrFailed: '서명이 처리되지 않았어요. 다시 시도해 주세요.',
  ybErrChainDown: '테스트넷이 응답하지 않아요. 몇 분 뒤에 다시 시도해 주세요.',
  ybChainDown: 'gno.land 테스트넷이 지금 응답하지 않아 서명을 잠시 멈췄어요. 이 카드가 알아서 다시 확인해요.',
  errWalletDup: '이미 추가한 지갑이에요.', errWalletsMax: (max) => `한 번에 최대 ${max}개까지예요.`,
  introSeveral: '지갑이 여러 개라면 주소를 쉼표로 구분해 붙여넣으세요.',
  introPickCta: '내 페르소나 찾기',
  statActiveDays: '활동일', statStreak: '최장 연속', statDays: (x) => `${fmt(x)}일`,
  combinedRealms: '지갑 전체에서 가장 많이 호출한 렐름', combinedAchievements: '지갑별 업적',
  achievementWallets: (x, of) => `지갑 ${fmt(of)}개 중 ${fmt(x)}개`,

  loading: '블록을 세고 있어요…', loadingShort: '불러오는 중…',
  emptyTitle: '이야기는 다음 시즌에 시작돼요.', emptyTx: (label) => `${label} 트랜잭션`,
  emptyLive: '이 주소는 아직 온체인 활동이 없어요. gno.land에서 첫 활동을 하면 열어볼 게 생겨요.',
  emptyFinal: (label) => `이 주소는 메인넷 ${label} 동안 온체인 활동이 없었어요. 시즌은 끝났어요.`,
  emptyLiveNote: '새 활동은 1분 안에 반영돼요.', tryAnother: '다른 주소 넣기', ready: 'READY',
  seasonLabel: (s) => `시즌 ${s.replace(/^s/i, '')}`,

  personaTitle: koTitle,
  personaLine: (id, fallback) => KO_PERSONA[id]?.[1] ?? fallback,
  personaWhy: (d) => {
    const p = d.persona, s = p?.share ? pct(p.share) : '';
    switch (p?.id) {
      case 'builder': return `메인넷에 렐름 ${fmt(d.deployedRealms.length)}개를 배포했어요.`;
      case 'validator': return 'gno.land 밸리데이터 운영자로 등록했어요.';
      case 'day-one-explorer': return `첫 트랜잭션이 메인넷 ${d.firstTx?.mainnetDay ?? '?'}일차에 있었어요.`;
      case 'realm-hopper': return `서로 다른 렐름 ${fmt(d.realmCount ?? d.topRealms.length)}곳을 호출했어요.`;
      case 'defi-pilot': return `활동의 ${s}가 GnoSwap과 wugnot이었어요.`;
      case 'collector': return `활동의 ${s}가 NFT 민팅·구매였어요.`;
      case 'player-one': return `활동의 ${s}가 온체인 게임이었어요.`;
      case 'gnot-courier': return `활동의 ${s}가 GNOT 전송이었어요(트랜잭션 ${fmt(d.txCount)}회).`;
      case 'first-steps': return `트랜잭션 ${fmt(d.txCount)}회. 이제 막 첫걸음을 뗐어요.`;
    }
    return '';
  },
  rankBig: (rank) => `${fmt(rank)}위`, rankOf: (of, id, title) => `${koTitle(id, title)} ${fmt(of)}명 중`,
  personaRankText: (d) => (d.personaRank && d.persona ? `${koTitle(d.persona.id, d.persona.title)} ${fmt(d.personaRank.of)}명 중 ${fmt(d.personaRank.rank)}위` : null),
  personaRule: (r: PersonaRule) => {
    switch (r.kind) {
      case 'deployed': return `메인넷에 렐름을 ${r.min}개 이상 배포했어요.`;
      case 'valoper': return 'gno.land 밸리데이터 운영자로 등록했어요(r/gnops/valopers).';
      case 'firstDay': return `메인넷 첫 ${r.max}일 안에 첫 트랜잭션을 보냈어요.`;
      case 'realms': return `서로 다른 렐름을 ${r.min}곳 이상 호출했어요.`;
      case 'share': return `활동의 ${pct(r.min)} 이상이 ${KO_CATEGORY[r.category]}였어요.`;
      case 'transfers': return `대부분 GNOT 전송이고, 트랜잭션이 ${r.min}회 이상이에요.`;
      case 'fallback': return '나머지 모두: GNOT 전송 한두 번 정도예요.';
    }
  },
  rankedBy: (m) => `${KO_METRIC[m]} 기준`, rankedByFull: (m) => `${KO_METRIC[m]} 기준으로 순위를 매겨요.`,
  topPct: (r) => `상위 ${rankTopPct(r)}%`, noRanking: (id) => (id === 'validator' ? '순위 없음: 등록 자체가 전부예요.' : '순위 없음: 다들 막 시작했어요.'),
  seasonPersona: (shared) => (shared ? '시즌 페르소나' : '나의 시즌 페르소나'), howPersonasWork: '페르소나 기준 보기 ↗',
  playStory: () => '스토리로 보기',

  statTransactions: '트랜잭션', statArrived: '메인넷 도착', statDay: (x) => `${x}일차`, statDeployed: '배포한 렐름', statSwaps: 'GnoSwap 스왑',
  statGasPer: (x) => `트랜잭션당 ${x} GNOT`, seasonSwapsNote: (x) => `하루 평균 ${x}건`,
  statGas: '쓴 가스', statRank: (p) => (p >= 90 ? { value: `상위 ${Math.max(1, 100 - p)}%`, label: '가장 활발한 주소' } : { value: `${p}%`, label: '활동량 백분위' }),
  glance: '시즌 한눈에 보기',

  achievementsTitle: '업적', allAchievements: '전체 업적 ↗', newTag: '새로 획득',
  collected: (x, of) => `${x} / ${of}`, notEarned: '아직 못 얻음', achievementsOf: (x) => `업적 ${ACHIEVEMENT_ORDER.length}개 중 ${fmt(x)}개`,
  rarity: (r) => ({ legendary: '전설', epic: '영웅', rare: '희귀', common: '일반' })[r],
  rarityShare: (share) => `주소의 ${sharePct(share)}`,
  personaShare: (share) => `주소의 ${sharePct(share)}가 받은 페르소나`,
  rankTopNote: (pct, id, title) => `${koTitle(id, title)} 중 상위 ${pct}%`,
  flipLabel: (title) => `${title} 배지: 뒤집어서 자세히 보기`, flipHint: '배지를 누르면 뒤집혀요', flipBack: '누르면 다시 돌아가요',
  downloadCard: '카드 저장', achievement: (id) => KO_ACH[id],
  cardTitle: '내 카드', cardOpen: '내 카드: 가까이 보기',
  sharedCardTitle: '시즌 카드', sharedCardOpen: '시즌 카드: 가까이 보기',
  cardFlip: '카드 뒤집기', cardHint: '카드를 누르면 뒤집혀요. 바깥을 누르면 닫혀요.',
  againTitle: '다른 지갑도 있나요?', againText: '다른 주소의 시즌을 처음부터 열거나, 여러 주소를 붙여넣어 합쳐 보세요.',
  linkPreview: '링크를 공유하면 X와 Discord에 이렇게 보여요', shareGroup: '공유하기', saveGroup: '저장하기',
  milestone: (id) => KO_MILESTONE[id], firstTransaction: '첫 트랜잭션', timelineLabel: '시즌 타임라인',
  nextUpTitle: '다음 업적', nextUpLede: '시즌이 끝나기 전에 아직 얻을 수 있어요.',
  progressText: (p) => {
    switch (p.id) {
      case 'century': return `트랜잭션 ${fmt(p.have)}/${fmt(p.need)}회. ${fmt(p.need - p.have)}회 남았어요.`;
      case 'streak': return p.have ? `지금까지 ${fmt(p.have)}일 연속. ${fmt(p.need)}일까지 이어가 보세요.` : `${fmt(p.need)}일 연속으로 활동해 보세요(UTC 기준).`;
      case 'triple-threat': return `${p.have}/${p.need} 완료. 남은 것: ${(p.missing ?? []).map((m) => KO_TRY[m]).join(', ')}.`;
      case 'citizen': return 'GovDAO나 GnoSwap 거버넌스 제안에 투표해 보세요.';
      case 'regular': return `활동일 ${fmt(p.have)}/${fmt(p.need)}일. ${fmt(p.need - p.have)}일 남았어요.`;
      case 'flawless': return `트랜잭션 ${fmt(p.have)}/${fmt(p.need)}회, 실패 없음. 이대로만 가요.`;
      case 'token-gardener': return 'GnoSwap 포지션을 열거나 스테이킹하거나, GNS를 위임해 보세요.';
    }
  },
  arrivedOn: (date) => `${koDate(date)}에 도착`, day: 'DAY',
  arrivalSub: (day) => (day === 1 ? '처음부터 함께였어요.' : '메인넷 일차'),
  arrivalText: (d) => (d.arrival?.order ? `메인넷에 ${fmt(d.arrival.order)}번째로 도착했어요(${fmt(d.arrival.of)}명 중)` : d.arrival?.tier ? `메인넷에 처음 온 ${fmt(d.arrival.tier)}명 중 하나예요` : null),
  viewFirstTx: '첫 트랜잭션 보기',

  sentThisSeason: '이번 시즌 보낸 트랜잭션', txPlural: () => '건', leastActive: '덜 활발', mostActive: '가장 활발',
  activityLead: (p) => (p < 25 ? '이제 막 몸 푸는 중. ' : ''), moreActiveThan: (p) => ['주소의 ', `${p}%`, '보다 활발해요'] as const,

  calendarKicker: (shared) => (shared ? '주별로 본 시즌' : '날짜별로 본 나의 시즌'), activeDays: () => '일 활동',
  streak: (x) => `최장 연속 ${fmt(x)}일`, perDay: '일별 트랜잭션', perWeek: '주별 활동일',
  hintDay: '마우스를 올리거나 방향키로 보고, 날짜를 누르면 목록이 열려요', hintWeek: '마우스를 올리거나 방향키로 보세요',
  dayText: (c: CalendarCell) => (c.future ? `${koShort(c.date)}은 아직이에요` : c.count ? `${koShort(c.date)} 트랜잭션 ${fmt(c.count)}건` : `${koShort(c.date)} 활동 없음`),
  weekText: (c: CalendarCell, start: string, i: number) => (c.future ? `${koWeek(i, start)} 주는 아직이에요` : `${koWeek(i, start)} 주: 7일 중 ${c.count}일 활동`),
  less: '적음', more: '많음', zeroDays: '0일', sevenDays: '7일',
  daysWithTx: (x) => `트랜잭션이 있는 날 ${fmt(x)}일`, activeDaysInAll: (x) => `총 ${fmt(x)}일 활동`,
  colDay: '날짜', colWeek: '주 시작일', colTransactions: '트랜잭션', colActiveDays: '활동일', ofSeven: (x) => `7일 중 ${x}일`,
  noActivityYet: '아직 활동이 없어요.', chart: '차트', table: '표', viewOf: (l) => `${l}: 보기 방식`, asTable: (l) => `${l} 표`,
  dayTitle: (date, count) => [koShort(date), `· 트랜잭션 ${fmt(count)}건`] as const, dayRegion: (date) => `${koShort(date)} 트랜잭션`,
  closeDay: '닫기', dayLoadFailed: '이 날을 불러오지 못했어요.', tryAgain: '다시 시도',
  dayTxAction: (t: DayTx) => (t.kind === 'send' ? { action: 'GNOT 전송' } : t.kind === 'deploy' ? { action: '배포', path: t.path } : t.kind === 'run' ? { action: '스크립트 실행' } : t.kind === 'other' ? { action: '트랜잭션' } : dayTxAction(t)),
  moreMessages: (x) => `메시지 ${x}개 더`, txAt: (time) => `${time} 트랜잭션을 Gnoscan에서 보기`,
  moreThatDay: (x) => `이날 ${fmt(x)}건 더, Gnoscan에서 보기`,
  moreThatDayFrom: (x, short) => `${short}의 이날 ${fmt(x)}건 더, Gnoscan에서 보기`, fromWallet: (short) => `${short}에서 보냄`, timesUtc: '시각은 UTC 기준이에요.', pages: '페이지',
  range: (a, b, of) => `${fmt(of)}건 중 ${fmt(a)}–${fmt(b)}`, prevPage: '이전 페이지', nextPage: '다음 페이지', page: (x) => `${x}페이지`,

  clockKicker: '나의 gno.land 하루', chronotype: (id) => KO_CHRONO[id],
  chronotypeLine: (t) => `트랜잭션의 ${Math.round(t.share * 100)}%가 ${hourLabel(t.from)}–${hourLabel(t.from + 6)} 사이에 있었어요.`,
  perHour: '시간대별 트랜잭션', colHour: '시각', hintHour: '마우스를 올리거나 방향키로 보세요',
  hourText: (h, x) => `${hourLabel(h)}–${String(h).padStart(2, '0')}:59 트랜잭션 ${fmt(x)}건`,
  busiestHour: (h) => ['가장 바빴던 시간: ', hourLabel(h)] as const,
  clockTz: (tz, rounded) => `내 시간대(${tz}) 기준${rounded ? ', 시 단위로 맞췄어요' : '이에요'}.`,

  realmOrderText: (r) => (r.callers ? (r.order ? `호출자 ${fmt(r.callers)}명 중 ${fmt(r.order)}번째` : `호출자 ${fmt(r.callers)}명`) : null),
  realmOrderLine: (r) => (r.order && r.callers ? (r.order === 1 ? '이 렐름을 가장 먼저 호출한 주소예요.' : `이 렐름을 호출한 주소 ${fmt(r.callers)}개 중 ${fmt(r.order)}번째였어요.`) : null),
  callersNote: '첫 호출 순서 기준이고, 렐름 배포자와 봇은 세지 않아요.',
  mostCalledRealm: '가장 많이 호출한 렐름', callPlural: () => '회 호출', callsCount: (x) => `${fmt(x)}회 호출`,
  madeThisSeason: '이번 시즌 GnoSwap 스왑', swapPlural: () => '회', weeklySwaps: '주별 스왑', busiestWeek: '가장 바빴던 주: ',
  swapsShort: (x) => `스왑 ${x}회`, weeklySwapsLabel: (w, r, x) => `${w}주 동안의 주별 스왑. 가장 바빴던 주는 ${r}, 스왑 ${x}회.`,
  favoritePair: '가장 많이 쓴 페어: ',
  topPairText: (d) => { const p = d.defi?.topPair; return p ? `${p.tokens[0]} ↔ ${p.tokens[1]} · 스왑 ${fmt(p.swaps)}회` : null; },
  defiLines: (d) => {
    const s = d.defi ?? {};
    return ([[s.positions, '포지션 개설'], [s.liquidityMoves, '유동성 변경'], [s.feesCollected, '수수료 수령'], [s.staked, '포지션 스테이킹'], [s.rewardsClaimed, '보상 수령']] as [number | undefined, string][])
      .filter(([x]) => x).map(([x, label]) => ({ value: `${fmt(x!)}회`, label }));
  },
  moreOnGnoSwap: 'GnoSwap 활동 더 보기', portfolio: 'GnoSwap 포트폴리오 열기', portfolioHint: 'GnoSwap에서 이 지갑을 연결하면 포지션을 볼 수 있어요.',
  burned: '이번 시즌 쓴 가스', gasSpent: 'GNOT', perTx: (x) => ['트랜잭션당 약 ', `${x} GNOT`, '. '] as const,
  fuelLine: (gas) => (gas >= 10 ? '밸리데이터를 든든히 먹여 살렸어요.' : gas >= 1 ? '꾸준히 태웠어요. 블록마다 의미 있었죠.' : '지갑이 거의 눈치채지 못했어요.'),
  successText: (d) => {
    if (!d.failedTxs) return d.txCount >= 5 ? '트랜잭션이 모두 성공했어요.' : '';
    return `트랜잭션의 ${Math.floor((d.txCount / (d.txCount + d.failedTxs)) * 100)}%가 성공했어요(실패 ${fmt(d.failedTxs)}건).`;
  },
  deployed: '배포한 렐름', realmPlural: () => '개',
  builderHeadline: (d) => { const calls = (d.builder ?? []).reduce((x, r) => x + r.calls, 0); return calls ? `다른 주소들이 이 렐름들을 ${fmt(calls)}번 호출했어요.` : null; },
  realmUseText: (r: RealmReport) => (r.calls ? `주소 ${fmt(r.callers)}개가 ${fmt(r.calls)}번 호출` : '아직 다른 주소가 호출한 적 없어요'),
  moreRealms: (x) => `${fmt(x)}개 더`, govKicker: 'gno.land GovDAO와 GnoSwap 거버넌스 참여',
  governanceLines: (d) => {
    const g = d.governance ?? {};
    return ([[g.votes, '투표'], [g.proposals, '제안'], [g.delegations, 'GNS 위임']] as [number | undefined, string][])
      .filter(([x]) => x).map(([x, label]) => ({ value: `${fmt(x!)}회`, label }));
  },

  shareTitle: '나의 Wrapped 공유하기', shareToX: 'X에 공유', copyDiscord: '디스코드용 복사', copyLink: '링크 복사', downloadImage: '이미지 저장',
  shareHint: '링크와 이미지에는 주소가 절대 나오지 않아요.', copied: '복사했어요. 디스코드에 붙여넣으세요', linkCopied: '링크를 복사했어요',
  copyFailed: '복사하지 못했어요', saved: (f) => `${f} 저장했어요`, saveFailed: '이미지를 저장하지 못했어요', sharePost: koSharePost,
  getYourOwn: '나의 Realm Wrapped 만들기', unwrapOwn: '내 것 열어보기',
  sharedLede: (s) => `누군가 gno.land 메인넷 시즌 ${n(s)}을 공유했어요. 주소를 붙여넣거나 Adena를 연결해서 내 것도 열어보세요.`,
  shareCardAlt: (title, x) => `공유 카드: ${title}, 트랜잭션 ${fmt(x)}건`,

  sinceVisit: (since) => `지난 방문(${since}) 이후`, sinceVisitRegion: '지난 방문 이후', dismiss: '닫기',
  visitDiff: (prev, d) => {
    // the same changes as wrapped.ts visitDiff, in Korean
    const cur = visitSnapshot(d);
    const more = (x: number, label: string) => (x > 0 ? `${label} +${fmt(x)}` : '');
    const gas = Number((cur.gasFeeGnot - prev.gasFeeGnot).toFixed(4));
    const won = ACHIEVEMENT_ORDER.filter((id) => cur.achievements.includes(id) && !prev.achievements.includes(id));
    const title = (t: string) => koTitle(d.persona?.id ?? '', t);
    return [
      more(cur.txCount - prev.txCount, '트랜잭션'),
      ...won.map((id) => `새 업적: ${KO_ACH[id].title}`),
      prev.persona && cur.persona && prev.persona !== cur.persona ? `새 페르소나: ${prev.persona} → ${title(cur.persona)}` : '',
      prev.persona === cur.persona && prev.rank && cur.rank && cur.rank < prev.rank ? `페르소나 순위 ${fmt(prev.rank - cur.rank)}계단 상승: ${fmt(prev.rank)}위 → ${fmt(cur.rank)}위` : '',
      more(cur.swaps - prev.swaps, '스왑'),
      more(cur.realms - prev.realms, '새로 호출한 렐름'),
      more(cur.deployed - prev.deployed, '배포한 렐름'),
      more(cur.activeDays - prev.activeDays, '활동일'),
      gas > 0 ? `가스 +${fmtGas(gas)} GNOT` : '',
    ].filter(Boolean);
  },
  visitDate: (iso) => koShort(new Date(iso).toISOString().slice(0, 10)),

  compareFriend: '친구와 비교하기: 친구의 공유 링크를 붙여넣으세요', compareMine: '내 것도 있나요? 이 결과와 비교해 보세요',
  theirLink: '친구의 공유 링크', yourLink: '내 공유 링크', compare: '비교',
  compareErr: '공유 링크가 아닌 것 같아요. /s/ 뒤에 12자 ID가 붙은 주소예요.', compareTitle: '두 결과를 나란히',
  compareLede: (s) => `gno.land 메인넷 시즌 ${n(s)}, 공유 링크 두 개로 비교했어요. 두 주소 모두 드러나지 않아요.`,
  openRecap: '결과 열기', compareAnother: '다른 결과와 비교', compareAnotherHint: '다른 공유 링크를 붙여넣으면 A 옆에 놓여요.',
  compareCaption: '결과 A와 결과 B. ▲는 각 줄에서 앞선 쪽이에요', stat: '항목', ahead: '앞섬', noneYet: '아직 없어요',
  compareLabel: (label) => ({
    Transactions: '트랜잭션', 'More active than': '활동량 백분위', 'Arrived on mainnet': '메인넷 도착', 'Active days': '활동일',
    'Longest streak': '최장 연속', 'Realms called': '호출한 렐름', 'Swaps on GnoSwap': 'GnoSwap 스왑', 'Realms deployed': '배포한 렐름',
    Achievements: '업적', 'Gas spent': '쓴 가스',
  } as Record<string, string>)[label] ?? label,
  weekOf: (range, x) => `${range} 주: 7일 중 ${x}일`, comparison: '비교', persona: '페르소나',
  recapWeeks: (side, weeks) => `결과 ${side}의 주별 활동일: ${weeks.join(', ')}`,

  personaDetailsLabel: (title) => `${title}: 자세히 보기`, personaMore: '자세히 보기 →',
  allPersonas: '← 모든 페르소나',
  personaOrder: (i) => (i === 0 ? '가장 먼저 확인해요.' : `${i + 1}번째로 확인해요. 앞의 ${i}개에 하나도 해당하지 않을 때만이에요.`),
  statsTitle: (id, title) => `${topicOf(koTitle(id, title))} 이렇게 활동했어요`,
  medianTxs: '트랜잭션 (중앙값)', medianDays: '활동일 (중앙값)', busiestTime: '가장 많이 활동한 시간대 (내 시간대 기준)',
  realmsTheyUsed: '가장 많이 쓴 렐름', ofThem: (x) => `${fmt(x)}명`,
  achievementsTheyHold: '많이 가진 업적', heldBy: (pct) => `${pct} 보유`,
  pdHours: (tz) => `활동한 시간대 (${tz})`,
  top10Line: (n, m) => `상위 10%는 ${KO_METRIC[m]} ${fmt(n)} 이상이에요.`,
  fewerThan5: '5명 미만', smallGroups: '5명 미만인 항목과 봇은 빼고 보여줘요.',
  prevPersona: '이전 페르소나', nextPersona: '다음 페르소나', personaStatsNone: '아직 통계가 없어요.',

  personasTitle: '주소마다 하나, 페르소나 9종',
  personasLede: '페르소나는 점수나 순위가 아니에요. 이번 시즌 온체인 활동으로 고른 이름표 하나예요. 아래 규칙을 순서대로 확인해서 처음 맞는 것이 내 페르소나예요.',
  personasUnavailable: '지금은 페르소나 데이터를 불러올 수 없어요.',
  ofAddresses: (p) => `주소의 ${p.toFixed(1)}%`,
  shareOfAddresses: (p, x) => `${p < 1 ? p.toFixed(1) : Math.round(p)}% · 주소 ${fmt(x)}개`,
  achievementsLede: '페르소나와 별개로 모을 수 있어요. 얻은 업적은 결과 페이지에 나와요.',
  achievementShare: (p, x) => `${p.toFixed(1)}% · 주소 ${fmt(x)}개`,
  personasNote: (x, s, asOf) => `메인넷 시즌 ${n(s)}에 활동한 주소 ${fmt(x)}개 기준, ${asOf} 데이터예요. "활동"은 트랜잭션 안의 메시지 하나하나를 세요. wugnot은 GnoSwap용으로 GNOT을 감싸는 것이라 디파이로 세요. 페르소나 순위는 내 결과와 내가 공유한 링크·글에만 나오고, 모든 주소의 순위 목록은 공개하지 않아요.`,
  findPersona: '내 페르소나 찾기', wholeSeason: '시즌 전체 보기 →',

  seasonTitle: (s) => `메인넷 시즌 ${n(s)}, gno.land 전체`,
  seasonLede: (final) => `${final ? '이번 시즌' : '이번 시즌 지금까지'}의 모든 주소, 렐름, 블록. 내 결과와 같은 공개 데이터로 만든 gno.land 전체의 결산이에요.`,
  seasonUnavailable: '지금은 시즌 데이터를 불러올 수 없어요.', inNumbers: '숫자로 본 시즌',
  seasonStats: { addresses: '주소', transactions: '트랜잭션', swaps: 'GnoSwap 스왑', deployed: '배포된 렐름', gas: '쓴 가스(GNOT)' },
  busiestDay: '가장 바빴던 날: ', newAddresses: '일별 신규 주소',
  arrivalsLine: (total, final) => `${final ? '이번 시즌' : '지금까지'} 주소 ${fmt(total)}개`,
  mostArrived: ', 가장 많이 도착한 날은 ', mostUsedRealms: (x) => `가장 많이 쓰인 렐름, 호출한 주소 수 기준(호출된 렐름 총 ${fmt(x)}곳)`,
  addressesWord: '주소', seasonNote: (asOf) => `${asOf} 기준. 성공한 트랜잭션만 세고, 날짜는 UTC 기준이에요. 다른 탐색기처럼 렐름 경로에 배포자 주소가 들어 있을 수 있어요.`,
  findRecap: '내 결과 찾기', personasAndAchievements: '페르소나와 업적 →',
  peak: (t) => `최고: ${t}`, nothingYet: '아직 없어요.', inAll: (x, unit) => `총 ${unit} ${fmt(x)}`,
  unitTx: ['트랜잭션', '트랜잭션'] as const, unitNewAddress: ['신규 주소', '신규 주소'] as const,
  dayValue: (x, unit, date) => `${koShort(date)} ${unit[1]} ${fmt(x)}`, dayFuture: (date) => `${koShort(date)}은 아직이에요`,

  story: {
    label: '시즌 스토리', close: '스토리 닫기', paused: ' · 일시정지', hint: '탭하거나 →로 넘기기 · 길게 눌러 멈추기',
    introTitle: (shared, s) => `gno.land에서 보낸 ${shared ? '' : '나의 '}메인넷 시즌 ${n(s)}`, introLine: '함께 열어봐요.',
    introLineFinal: '시즌이 끝났어요. 어땠는지 볼까요.', complete: (s) => `SEASON ${n(s)} · COMPLETE`,
    arrived: (_, date) => `${koDate(date)}에 도착`, dayOne: '처음부터 함께였어요.', ofMainnet: '메인넷 일차',
    sent: () => '이번 시즌 보낸 트랜잭션', moreActive: (p) => ['주소의 ', `${p}%`, '보다 활발해요.'] as const,
    showedUp: () => '활동한 날', dayPlural: () => '일',
    streak: (x) => ['최장 연속 ', `${fmt(x)}일`, '.'] as const,
    byTheClock: '시계로 보면 나는', clockSub: (h, tz) => `가장 바빴던 시간: ${hourLabel(h)} (${tz})`,
    topRealm: () => '가장 많이 호출한 렐름', callsMostly: (_, fn) => `회 호출, 주로 ${fn}`,
    onGnoSwap: () => 'GnoSwap에서 한 스왑', swapPlural: () => '회',
    deployed: () => '배포한 렐름', builderLine: (d) => ko.builderHeadline(d),
    hadSay: () => '거버넌스에 참여했어요', unlocked: () => '얻은 업적', persona: (shared) => (shared ? '시즌 페르소나' : '나의 시즌 페르소나'),
    outro: (shared, s, final) => `${final ? '' : '지금까지 '}${shared ? '' : '나의 '}메인넷 시즌 ${n(s)}${'2459'.includes(n(s).slice(-1)) ? '였어요' : '이었어요'}.`, // 이/였: does the number end in a consonant when read
  },

  imagePersona: '나의 시즌 페르소나', imageTopRealm: '가장 많이 호출한 렐름',
};

export const COPY: Record<Locale, Copy> = { en, ko, ja, zh, es };

/** A persona's title and line in the locale (the batch sends English). */
export const personaIn = (c: Copy, p: { id: string; title: string; line: string } | undefined) =>
  p ? { ...p, title: c.personaTitle(p.id, p.title), line: c.personaLine(p.id, p.line) } : p;

