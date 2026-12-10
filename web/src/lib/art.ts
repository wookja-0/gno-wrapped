/**
 * The pixel art: the persona badges (24x24 medallions) and the achievement icons (8x8).
 * Bitmaps are string rows; each character maps to a palette color ('.' = transparent).
 */

export interface Art {
  cols: number;
  p: number; // pixel size in px
  rows: string[][]; // colors per row; 'transparent' for gaps
}

export function pix(rows: string[], pal: Record<string, string>, p: number): Art {
  return { cols: rows[0].length, p, rows: rows.map((r) => [...r].map((ch) => pal[ch] ?? 'transparent')) };
}

/** Pieces of pixel art, each at (x, y), as one SVG data URL w x h: one image instead of a div per pixel. */
export function artSvg(arts: { art: Art; x: number; y: number }[], w: number, h: number): string {
  const rects = arts.flatMap(({ art, x, y }) => art.rows.flatMap((row, j) => row.flatMap((fill, i) => (fill === 'transparent' ? [] : [`<rect x="${x + i * art.p}" y="${y + j * art.p}" width="${art.p}" height="${art.p}" fill="${fill}"/>`]))));
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" shape-rendering="crispEdges">${rects.join('')}</svg>`)}`;
}

// Edit a symbol here; the rim, field and 1px outline are computed. H/M/D = persona hi/mid/dark,
// W white, S white shade, O/o orange, Y yellow, N navy.

export interface PersonaColors { hi: string; mid: string; dark: string; deep: string; edge: string }
export const PERSONA_COLORS: Record<string, PersonaColors> = {
  'builder': { hi: '#A9CCFF', mid: '#3D8BFF', dark: '#1F4FC7', deep: '#13235E', edge: '#224796' },
  'validator': { hi: '#FFC6B0', mid: '#FF7A55', dark: '#B5401E', deep: '#2E1B3E', edge: '#7A3A3C' },
  'day-one-explorer': { hi: '#B3F1FF', mid: '#2FD3FF', dark: '#137FAE', deep: '#0E2B55', edge: '#1A6690' },
  'realm-hopper': { hi: '#D2BEFF', mid: '#9B6BFF', dark: '#5B33C9', deep: '#231A5C', edge: '#4D3695' },
  'defi-pilot': { hi: '#A3F5CF', mid: '#1FCF8F', dark: '#0F7E58', deep: '#0E2E46', edge: '#146660' },
  'collector': { hi: '#FFB8D6', mid: '#FF5FA2', dark: '#B42868', deep: '#2E1A4E', edge: '#77326B' },
  'player-one': { hi: '#DDF7A8', mid: '#A3DE3F', dark: '#5E8F14', deep: '#1B2E45', edge: '#4B6C43' },
  'gnot-courier': { hi: '#FFE7A0', mid: '#F7C23B', dark: '#A67812', deep: '#2C2848', edge: '#735E43' },
  'first-steps': { hi: '#E3E9FF', mid: '#A9B6E6', dark: '#5E6C9E', deep: '#1A2150', edge: '#4C5584' },
};
const UNKNOWN_COLORS: PersonaColors = { hi: '#E3E9FF', mid: '#A9B6E6', dark: '#5E6C9E', deep: '#1A2150', edge: '#3F4980' };

const SYMBOLS: Record<string, string[]> = {
  'builder': [
    '......HH....Y.', '....HHHHHH.YWY',
    '..HHHHHHHHHH..', 'WWHHHHHHHHHHWW',
    'MMWWHHHHHHWWDD', 'MMMMWWHHWWDDDD',
    'MMMMMMWWDDDDDD', 'MMMMMMMDDDDDDD',
    'MMMMMMMDDDDDDD', 'MMMMMMMDDDDDDD',
    'MMMMMMMDDDDDDD', '..MMMMMDDDDD..',
    '....MMMDDD....', '......MD......',
  ],
  // a shield with a check: signed up to help run the chain
  'validator': [
    '..............', '.HHHHHHMMMMMD.',
    '.HMMMMMMMMMMD.', '.HMMMMMMMMMMD.',
    '.HMMMMMMMMWMD.', '.HMMMMMMMWWMD.',
    '.HMMMMMMWWMMD.', '.HMWMMMWWMMMD.',
    '.HMWWMWWMMMDD.', '..HMWWWMMMMD..',
    '..HMMWMMMMDD..', '...HMMMMMDD...',
    '....HMMMDD....', '......MD......',
  ],
  'day-one-explorer': [
    '..............', '.SWMMMMMMHH...',
    '.SWMMMWWMMHHH.', '.SWMMWWWMMMMH.',
    '.SWMMMWWMMMMM.', '.SWMMMWWMMMMM.',
    '.SWMMWWWWMMM..', '.SWDDMMMMDD...',
    '.SW...........', '.SW...........',
    '.SW....HH.....', 'HSWHH.HMMH....',
    'MMMMMHMMMMHH..', 'DDDDDDDDDDDDDD',
  ],
  'realm-hopper': [
    '.........HHH..', '....OO..HHMMD.',
    '..O....OHMMMD.', '.O......DMMDD.',
    '.O.......DDD..', '..............',
    '.HHHH.........', 'HHMMMD........',
    'HMMMMMD..O.HH.', 'HMMMMMD.O..MD.',
    'HMMMMDD.......', 'DMMMDDD.......',
    '.DDDDD........', '..............',
  ],
  'defi-pilot': [
    '..............', '..............',
    '.....HHHH.....', '....HMMMMM....',
    'WWW.MMMMWM.WWW', 'SWWWMWWWWWWWWS',
    '.SSWMMMMMMWWS.', '..SSWWWWWMSS..',
    '...SDWMMMDS...', '.....DDDD.....',
    '..............', '..............',
    '..............', '..............',
  ],
  'collector': [
    '..............', '...HHWWHHHH...',
    '..HWWHHMMHHM..', '.HWHHHMMMHMMD.',
    'HHHHHMMMMMMDDD', 'DMMMMMMMMMMMDD',
    '.MHHMMMMMMDDD.', '..MHMMMMMDDD..',
    '...MHMMMDDD...', '....MHMDDD....',
    '.....MMDD.....', '......MD......',
    '..............', '..............',
  ],
  'player-one': [
    '....OOOO......', '...OWOOOO.....',
    '...OOOOoo.....', '....Oooo......',
    '.....SS.......', '.....SS.......',
    '.....SS...Y...', '..HHHHHHHHYYH.',
    '.HHHHHHHHHHHHH', 'MMMMMMMMMMMMMM',
    'MMMMMMMMMMMMMM', 'DDDDDDDDDDDDDD',
    '.DDDDDDDDDDDD.', '..............',
  ],
  'gnot-courier': [
    '..............', '...........WW.',
    '.........WWWW.', '.......WWWWHW.',
    '.....WWWWWHMW.', '...WWWWWWHMMW.',
    '.WWWWWWWHMMD..', '...SSSWHMMD...',
    '......SMMD....', '..M...SMD.....',
    '......SD......', 'M.............',
    '..............', 'H.............',
  ],
  'first-steps': [
    '..............', '..........HHHH',
    '..........MMMD', '..........MMMD',
    '.......HHHMMMD', '.......MMMMMMD',
    '.......MMMMMMD', '....HHHMMMMMMD',
    '....MMMMMMMMMD', '..W.MMMMMMMMMD',
    '.OOOMMMMMMMMMD', '.oooMMMMMMMMMD',
    '.oooMMMMMMMMMD', '.DDDDDDDDDDDDD',
  ],
};
const UNKNOWN_SYMBOL = [
  '..............', '....WWWWWW....',
  '...WW....WW...', '...WW....WW...',
  '.........WW...', '........WW....',
  '.......WW.....', '......WW......',
  '......WW......', '..............',
  '......WW......', '......WW......',
  '..............', '..............',
];
export const PERSONA_IDS = Object.keys(SYMBOLS);

const SIZE = 24;
const MID = 11.5;
const RADIUS = 11.6;
const SYMBOL_AT = 5; // symbol occupies cells 5..18

/** Medallion layer: K outline, h/m/d lit/mid/shaded rim, q groove, g light disc, f field; null outside. */
function frameCell(x: number, y: number): string | null {
  const d = Math.hypot(x - MID, y - MID);
  if (d > RADIUS) return null;
  if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => Math.hypot(x + dx - MID, y + dy - MID) > RADIUS)) return 'K';
  if (d > 9.0) {
    const v = (x - MID + (y - MID)) / Math.max(d, 0.01); // < 0 top-left (lit), > 0 bottom-right
    return v < -0.6 ? 'h' : v > 0.6 ? 'd' : 'm';
  }
  if (d > 8.1) return 'q';
  return Math.hypot(x - (MID - 1.5), y - (MID - 1.5)) < 5.5 ? 'g' : 'f';
}

/** 24 rows: medallion with the symbol placed at (5,5) and a 1px dark outline around the symbol. */
function composeBadge(symbol: string[]): string[] {
  const grid: (string | null)[][] = Array.from({ length: SIZE }, (_, y) => Array.from({ length: SIZE }, (_, x) => frameCell(x, y)));
  const filled = new Set<number>();
  symbol.forEach((row, sy) => [...row].forEach((ch, sx) => {
    if (ch === '.') return;
    grid[sy + SYMBOL_AT][sx + SYMBOL_AT] = ch;
    filled.add((sy + SYMBOL_AT) * SIZE + sx + SYMBOL_AT);
  }));
  for (const i of filled) {
    const x = i % SIZE, y = Math.floor(i / SIZE);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE || filled.has(ny * SIZE + nx) || grid[ny][nx] === null) continue;
      grid[ny][nx] = 'K';
    }
  }
  return grid.map((r) => r.map((c) => c ?? '.').join(''));
}

/** a + (b - a) * t, for two #RRGGBB colours. */
export function mix(a: string, b: string, t: number): string {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t).toString(16).padStart(2, '0').toUpperCase()).join('');
}

function badgePalette(c: PersonaColors): Record<string, string> {
  return {
    K: '#070B22', W: '#F4F6FF', S: '#C9D3F5', O: '#FF8A3D', o: '#C25A1E', Y: '#FFD166', N: '#121A3D',
    H: c.hi, M: c.mid, D: c.dark, h: c.hi, m: c.mid, d: c.dark, q: '#070B22', f: c.deep, g: mix(c.deep, c.mid, 0.12),
  };
}

const composed = new Map<string, string[]>();
/** The badge's 24 rows of palette keys (memoized). Unknown ids get a neutral "?" badge. */
export function personaBadgeRows(id: string): string[] {
  const key = SYMBOLS[id] ? id : '';
  if (!composed.has(key)) composed.set(key, composeBadge(SYMBOLS[id] ?? UNKNOWN_SYMBOL));
  return composed.get(key)!;
}

export const personaColors = (id: string): PersonaColors => PERSONA_COLORS[id] ?? UNKNOWN_COLORS;

/** 24x24 persona badge; p = pixel size (p 4 = 96 px, 8 = 192 px, 12 = 288 px). */
export function personaBadge(id: string, p: number): Art {
  return pix(personaBadgeRows(id), badgePalette(personaColors(id)), p);
}

/** Neutral badge for a missing or unknown persona. */
export const badge = (p: number) => personaBadge('', p);

/** Symbol rows, for tests. */
export const personaSymbolRows = (id: string) => SYMBOLS[id] ?? [];

// ---------- achievement icons (8x8) ----------

const ACH_PAL = { O: '#FF8A3D', Y: '#FFD166', W: '#F4F6FF', B: '#3D8BFF', P: '#FF5FA2', G: '#5BD15B', R: '#FF5F7A' };
const ACH_ROWS: Record<string, string[]> = {
  early: ['...OO...', '..OOOO..', '.OOOOOO.', 'OOOOOOOO', '.WWWWWW.', '.WW..WW.', '.WW..WW.', '.WWWWWW.'], // house
  streak: ['...O....', '...OO...', '..OOO...', '..OYOO..', '.OOYYOO.', '.OYYYYO.', '.OYYYYO.', '..OOOO..'], // flame
  'triple-threat': ['...BB...', '...BB...', '........', '........', '.OO..PP.', '.OO..PP.', '........', '........'],
  'gas-saver': ['......GG', '....GGGG', '...GGGG.', '..GGGG..', '.GGGG...', '.GG.....', 'G.......', '........'], // leaf
  'validators-friend': ['........', '.RR..RR.', 'RRRRRRRR', 'RRRRRRRR', '.RRRRRR.', '..RRRR..', '...RR...', '........'], // heart
  pioneer: ['.WGGGG..', '.WGGGGG.', '.WGGGG..', '.W......', '.W......', '.W......', '.W......', 'OOOOOOO.'], // planted flag
  citizen: ['..WWWW..', '..WWOW..', '..WOWW..', 'BBB..BBB', 'BBBBBBBB', 'BBBBBBBB', 'B.BBBB.B', 'BBBBBBBB'], // ballot into a box
  century: ['YYYYYYYY', 'Y.YYYY.Y', 'Y.YYYY.Y', '.YYYYYY.', '..YYYY..', '...YY...', '..YYYY..', '.YYYYYY.'], // trophy
  regular: ['.B....B.', 'BBBBBBBB', 'BWWWWWWB', 'BWWWWWGB', 'BWGWWGWB', 'BWWGGWWB', 'BWWWWWWB', 'BBBBBBBB'], // calendar, checked
  flawless: ['........', '.WWBBBB.', 'WWBBBBBB', 'BBBBBBBB', '.BBBBBB.', '..BBBB..', '...BB...', '........'], // diamond
  'token-gardener': ['.GG..GG.', 'GGG..GGG', '.GGGGGG.', '...GG...', '...GG...', '.YYYYYY.', 'YYOYYOYY', '.YYYYYY.'], // sprout from a coin
};
export const achievementIcon = (id: string, p: number): Art => pix(ACH_ROWS[id] ?? ACH_ROWS.century, ACH_PAL, p);
export const achievementIconRows = (id: string) => ACH_ROWS[id] ?? [];

// ---------- the logo (16x21): a collectible card with gno.land's gnome in its holo window ----------

const LOGO_ROWS = [
  '.KKKKKKKKKKKKKK.',
  'KWWWWWWWWWWWWWWK',
  'KWKKKKKKKKKKKKWK',
  'KWKyyppGGccyyKWK',
  'KWKyppGGGcyypKWK',
  'KWKppbGGGGyppKWK',
  'KWKpbGGGGGGpbKWK',
  'KWKbGGGGGGGGbKWK',
  'KWKbccyyppbbcKWK',
  'KWKcBByppBBccKWK',
  'KWKcBBBBBBBcyKWK',
  'KWKyyBBBBBcyyKWK',
  'KWKyppBBBcyypKWK',
  'KWKppbbBcyyppKWK',
  'KWKKKKKKKKKKKKWK',
  'KWWWWWWWWWWWWWWK',
  'KWmmmmmmmmmWWWWK',
  'KWWWWWWWWWWWYWWK',
  'KWmmmmmmWWWYYYWK',
  'KWWWWWWWWWWWYWWK',
  '.KKKKKKKKKKKKKK.',
];
const LOGO_PAL = { K: '#0C1230', W: '#FFFFFF', m: '#B9C3EA', Y: '#FFD166', p: '#FFC2E2', b: '#BFD4FF', c: '#B8F0E6', y: '#FFEFB8', G: '#226C57', B: '#9AA3B5' };
/** The logo; `onDark` draws its outline light, for dark grounds. */
export const logoArt = (p: number, onDark = false): Art => pix(LOGO_ROWS, onDark ? { ...LOGO_PAL, K: '#E9ECF8' } : LOGO_PAL, p);

// ---------- metric icons (8x8): the numbers' own marks, drawn like the achievement icons ----------

const METRIC_PAL = { ...ACH_PAL, D: '#1F4FC7', V: '#9B6BFF' };
const METRIC_ROWS = {
  addresses: ['...YY...', '..YYYY..', '..YYYY..', '...YY...', '.BBBBBB.', 'BBBBBBBB', 'BBBBBBBB', '........'], // a person
  transactions: ['....O...', '.....O..', 'OOOOOOO.', '.....O..', '..B.O...', '.B......', 'BBBBBBB.', '.B......'], // there and back
  swaps: ['.YY.....', 'YYYY....', 'YYYY.GG.', '.YY.GGGG', '....GGGG', '.....GG.', '........', '........'], // two coins
  realms: ['...WW...', '.WWWWWW.', 'WWWWWWWW', 'BBBWWDDD', 'BBBBDDDD', 'BBBBDDDD', '.BBBDDD.', '...BD...'], // a cube
  gas: ['.WWWW...', '.WBBW.O.', '.WWWW..O', '.WWWW..O', '.WWWW.OO', '.WWWW.O.', '.WWWWOO.', 'WWWWWW..'], // a pump
  days: ['.R....R.', 'RRRRRRRR', 'RWWWWWWR', 'RWBWBWBR', 'RWWWWWWR', 'RWBWBWWR', 'RWWWWWWR', 'RRRRRRRR'], // a calendar
  arrival: ['...WW...', '..WWWW..', '..WBBW..', '..WWWW..', '.OWWWWO.', 'OOWWWWOO', '...YY...', '..Y..Y..'], // a rocket
  rank: ['......VV', '......VV', '...BB.VV', '...BB.VV', 'GG.BB.VV', 'GG.BB.VV', 'GG.BB.VV', '........'], // rising bars
  time: ['..WWWW..', '.WWWWWW.', 'WWWBWWWW', 'WWWBWWWW', 'WWWBBBWW', 'WWWWWWWW', '.WWWWWW.', '..WWWW..'], // a clock
  privacy: ['..WWWW..', '.W....W.', '.W....W.', 'YYYYYYYY', 'YYYOOYYY', 'YYYOOYYY', 'YYYYYYYY', 'YYYYYYYY'], // a padlock
  browser: ['WWWWWWWW', 'WRWYWGWW', 'WWWWWWWW', 'W......W', 'W.BBBB.W', 'W......W', 'W.BB...W', 'WWWWWWWW'], // a browser window
  log: ['.WWWWW..', '.W...WW.', '.W.BB.W.', '.W....W.', '.W.BBBW.', '.W....W.', '.W.BB.W.', '.WWWWWW.'], // a page of lines
  code: ['........', '.B....G.', 'B....G..', '.B..G...', '...G..B.', '..G..B..', '.G....B.', '........'], // </>
} as const satisfies Record<string, readonly string[]>;
export type MetricId = keyof typeof METRIC_ROWS;
export const METRIC_IDS = Object.keys(METRIC_ROWS) as MetricId[];
export const metricIcon = (id: MetricId, p: number): Art => pix([...METRIC_ROWS[id]], METRIC_PAL, p);
