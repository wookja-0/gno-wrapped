import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const ADDR = 'g1wrappedsampleqqqqqqqqqqqqqqqqqqqqqqqqq';
const UNKNOWN = 'g1wrappedemptyqqqqqqqqqqqqqqqqqqqqqqqqqq';
const SECTIONS = ['Arrival', 'Activity', 'Top realms', 'Builder', 'DeFi', 'Fuel'];

// Wait for hydration so clicks aren't lost on server-rendered HTML.

async function open(page: Page, url: string) {
  await page.goto(url, { waitUntil: 'domcontentloaded' }); // the page, not its images (the link preview is drawn on request)
  await page.locator('[data-hydrated]').waitFor();
}

async function sections(page: Page) {
  const shown: string[] = [];
  for (const s of SECTIONS) if (await page.getByRole('region', { name: s, exact: true }).count()) shown.push(s);
  return shown;
}

/** Nothing sticks out of the viewport horizontally (catches pixel art, not just text). */
async function overflowing(page: Page) {
  return page.evaluate(() => {
    const W = document.documentElement.clientWidth;
    const out = document.documentElement.scrollWidth > W + 1 ? ['page scrolls sideways'] : [];
    for (const el of document.querySelectorAll('main *, header *')) {
      if (el.closest('#gw-summary-export')) continue;
      if (el.closest('.gw-set-hand')) continue; // the home's card set: a row to swipe on a phone
      const b = el.getBoundingClientRect();
      if (b.width && (b.right > W + 1 || b.left < -1)) out.push((el.textContent || el.tagName).trim().slice(0, 40));
    }
    return out;
  });
}

test.describe('recap page', () => {
  test('full: every section, persona and headline stats', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Realm Hopper$/);
    expect(await sections(page)).toEqual(SECTIONS);
    const glance = page.getByRole('region', { name: 'Season at a glance' });
    await expect(glance).toContainText('1,284');
    await expect(glance).toContainText('87%');
  });

  test('hide rules: newcomer has no Builder or DeFi', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=newcomer`);
    expect(await sections(page)).toEqual(['Arrival', 'Activity', 'Top realms', 'Fuel']);
  });

  test('whale: Top 1%, Day 1 line, high fuel tier', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=whale`);
    await expect(page.getByRole('region', { name: 'Season at a glance' })).toContainText('Top 1%');
    await expect(page.getByText('You were here from the start.')).toBeVisible();
    await expect(page.getByText('You kept the validators well fed.')).toBeVisible();
  });

  test('a final recap says so; a live one says it updates', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=whale`); // final: true
    await expect(page.locator('.gw-pills')).toContainText('FINAL');
    await expect(page.locator('.gw-countdown')).toHaveCount(0); // no countdown once final
    await expect(page.locator('footer')).toContainText('Data as of 2026-12-31 · Built from public on-chain data · Final results');
    await open(page, `/s1/${ADDR}?fixture=full`);
    await expect(page.locator('.gw-pills')).not.toContainText('FINAL');
    await expect(page.locator('footer')).toContainText('Updated live');
  });

  test('long realm path expands on tap', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=whale`);
    await page.getByRole('region', { name: 'Top realms' }).getByRole('button', { expanded: false }).first().click();
    await expect(page.getByText('multi_hop_swap/router').first()).toBeVisible();
  });

  test('missing season shows the DATA ERROR banner', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=missing-season`);
    await expect(page.getByRole('alert').filter({ hasText: 'DATA ERROR' })).toContainText('season is missing');
  });

  test('share: copy link, download image, OG preview', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await open(page, `/s1/${ADDR}?fixture=full`);
    const share = page.getByRole('region', { name: 'Share your Wrapped' });
    await share.getByRole('button', { name: 'Copy for Discord' }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^My Mainnet Season 1 on gno\.land 🎁\n\n🏷️ Persona: Realm Hopper/);
    await share.getByRole('button', { name: 'Copy link' }).click();
    await expect(page.getByRole('status')).toHaveText('Link copied');
    // share links use the share ID, never the address
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('http://localhost:3200/s1/s/fxfull000000');

    const [download] = await Promise.all([page.waitForEvent('download'), share.getByRole('button', { name: 'Download image' }).click()]);
    expect(download.suggestedFilename()).toBe('realm-wrapped-s1.png');
    const png = Buffer.concat(await (await download.createReadStream()).toArray());
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1920]);

    // the preview the page shows: its route answers with a 1200x630 PNG (fetched directly: on a busy
    // runner the <img> can take longer than any sensible wait to decode)
    const og = share.getByRole('img', { name: /^Share card/ });
    const res = await page.request.get((await og.getAttribute('src'))!, { timeout: 60_000 });
    expect(res.status()).toBe(200);
    const ogPng = await res.body();
    expect([ogPng.readUInt32BE(16), ogPng.readUInt32BE(20)]).toEqual([1200, 630]);
  });

  test('nav Share scrolls to the share section', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    await page.getByRole('banner').getByRole('button', { name: 'Share' }).click();
    await expect(page.getByRole('heading', { name: 'Share your Wrapped' })).toBeInViewport();
  });

  for (const [w, h] of [[1440, 900], [390, 844]]) {
    test(`no horizontal overflow at ${w}px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      for (const ds of ['full', 'whale', 'newcomer']) {
        await open(page, `/s1/${ADDR}?fixture=${ds}`);
        expect(await overflowing(page), ds).toEqual([]);
      }
      await open(page, '/');
      expect(await overflowing(page), 'intro').toEqual([]);
    });
  }
});

test.describe('share view (/s1/s/<id>)', () => {
  test('no trace of the address anywhere in the page', async ({ page }) => {
    await open(page, `/s1/s/fxfull000000?fixture=full`);
    const html = await page.content();
    for (const leak of [ADDR, ADDR.slice(0, 6), ADDR.slice(-4), 'gnoscan.io/account', 'txhash=', '"order":312']) {
      expect(html, leak).not.toContain(leak);
    }
    expect(html, '#312').not.toMatch(/#312(?![0-9a-f])/i); // the order, not a badge color like #312470
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Realm Hopper$/);
    await expect(page.getByText('One of the first 500 on mainnet').first()).toBeVisible(); // the tier, not the order
    await expect(page.getByText('One of the first 10 to call 2 popular realms.')).toBeVisible(); // which realms stays private
  });

  test('offers "unwrap your own" instead of the share tools', async ({ page }) => {
    await open(page, `/s1/s/fxfull000000?fixture=full`);
    const cta = page.getByRole('region', { name: 'Get your own Realm Wrapped' });
    await expect(cta.getByRole('link', { name: 'Unwrap your own' })).toHaveAttribute('href', '/');
    await expect(page.getByRole('button', { name: 'Download image' })).toHaveCount(0);
    await expect(page.locator('#gw-summary-export')).toHaveCount(0);
    // the season's card is there to look at, not to save
    await expect(cta.getByRole('button', { name: 'Season card: hold it up close' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Download card' })).toHaveCount(0);
    await expect(page.locator('#gw-card-export')).toHaveCount(0);
  });

  test('masked realm paths have no Gnoscan link', async ({ page }) => {
    await open(page, `/s1/s/fxwhale00000?fixture=whale`);
    const builder = page.getByRole('region', { name: 'Builder' });
    await expect(builder).toContainText('gno.land/r/…/vault');
    await expect(builder.getByRole('link')).toHaveCount(0);
  });
});

test.describe('activity calendar', () => {
  test('owner: one cell per season day; hover and arrow keys read a day', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    const cal = page.getByRole('region', { name: 'Calendar' });
    await expect(cal).toContainText(/34\s*active days/);
    await expect(cal).toContainText('Longest streak: 9 days in a row');
    await expect(cal.locator('.gw-cal-cell')).toHaveCount(111);
    await expect(cal.locator('.gw-cal-future')).toHaveCount(1); // Dec 31, after dataAsOf 2026-12-30
    const readout = cal.locator('.gw-cal-readout');
    await cal.locator('.gw-cal-cell').nth(21).hover(); // Oct 3, the first tx
    await expect(readout).toHaveText(/ on Oct 3$/);
    await page.mouse.move(0, 0); // leaving the grid clears the readout
    await expect(readout).toHaveText(/^Hover, or use the arrow keys/);
    const grid = cal.getByRole('group', { name: 'Transactions per day', exact: true });
    await grid.focus();
    await expect(readout).toHaveText(/Dec 30$/); // the last day with data
    await page.keyboard.press('ArrowLeft');
    await expect(readout).toHaveText(/Dec 23$/); // a week back
  });

  test('hovering never resizes the chart box; Table takes its place at the same size', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    const cal = page.getByRole('region', { name: 'Calendar' });
    const box = cal.locator('.gw-chart');
    await box.scrollIntoViewIfNeeded();
    const before = await box.boundingBox();
    await cal.locator('.gw-cal-cell').nth(60).hover(); // a future-free day with a short readout
    expect(await box.boundingBox()).toEqual(before);
    await cal.locator('.gw-cal-cell').nth(110).hover(); // "Dec 31 hasn't happened yet"
    expect(await box.boundingBox()).toEqual(before);

    await page.mouse.move(0, 0);
    await cal.getByRole('button', { name: 'Table' }).click();
    await expect(cal.getByRole('button', { name: 'Table' })).toHaveAttribute('aria-pressed', 'true');
    const table = cal.getByRole('region', { name: 'Transactions per day as a table' });
    await expect(table.locator('tbody tr')).toHaveCount(34);
    await expect(table.locator('thead th')).toHaveText(['Day', 'Transactions']);
    expect(await box.boundingBox()).toEqual(before);
    await cal.getByRole('button', { name: 'Chart' }).click();
    await expect(table).toHaveCount(0);
    await expect(cal.getByRole('group', { name: 'Transactions per day', exact: true })).toBeVisible();
  });

  test('clicking a day lists its transactions, linked to Gnoscan; Escape closes it', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    const cal = page.getByRole('region', { name: 'Calendar' });
    await cal.locator('.gw-cal-cell').nth(19).click(); // Oct 1: no activity, nothing opens
    await expect(page.getByRole('region', { name: /^Transactions on / })).toHaveCount(0);

    await cal.locator('.gw-cal-cell').nth(21).click(); // Oct 3: 73 transactions, all of them kept
    const day = page.getByRole('region', { name: 'Transactions on Oct 3' });
    await expect(day).toContainText('Oct 3 · 73 transactions');
    await expect(day.locator('.gw-day-list li')).toHaveCount(10); // 10 a page
    await expect(day.locator('.gw-day-list li').first()).toContainText('+1 more message');
    const tx = day.getByRole('link', { name: /^Transaction at 08:00 on Gnoscan/ });
    await expect(tx).toHaveAttribute('href', /^https:\/\/gnoscan\.io\/transactions\/details\?txhash=fx20261003/);
    const pages = day.getByRole('navigation', { name: 'Pages' });
    await expect(pages).toContainText('1–10 of 73');
    await expect(pages.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    await expect(pages.getByRole('button', { name: /^Page / })).toHaveText(['1', '2', '3', '4', '5', '8']); // 8 pages: a gap before the last
    await pages.getByRole('button', { name: 'Next page' }).click();
    await expect(pages).toContainText('11–20 of 73');
    await expect(day.locator('.gw-day-list li').first()).toContainText('10:50'); // the 11th tx (08:00 + 10 × 17 min)
    await pages.getByRole('button', { name: 'Page 5' }).click();
    await expect(pages.getByRole('button', { name: /^Page / })).toHaveText(['1', '4', '5', '6', '7', '8']); // around the current page
    await pages.getByRole('button', { name: 'Page 8' }).click();
    await expect(pages).toContainText('71–73 of 73');
    await expect(day.locator('.gw-day-list li')).toHaveCount(3);
    await expect(pages.getByRole('button', { name: 'Page 8' })).toHaveAttribute('aria-current', 'page');
    await expect(pages.getByRole('button', { name: 'Next page' })).toBeDisabled();
    await expect(day.getByRole('link', { name: /more that day on Gnoscan/ })).toHaveCount(0); // nothing left out

    await cal.locator('.gw-cal-cell').nth(78).click(); // Nov 29: 130 transactions, 100 kept
    const busy = page.getByRole('region', { name: 'Transactions on Nov 29' });
    await expect(busy.getByRole('navigation', { name: 'Pages' })).toContainText('1–10 of 100');
    await expect(busy.getByRole('link', { name: /\+30 more that day on Gnoscan/ })).toHaveAttribute('href', `https://gnoscan.io/account/${ADDR}`);
    await expect(day).toHaveCount(0); // one day at a time

    await page.mouse.move(0, 0); // keyboard from here: the focused grid starts at the last day with data
    await cal.getByRole('group', { name: 'Transactions per day', exact: true }).focus();
    await page.keyboard.press('Escape');
    await expect(busy).toHaveCount(0);
    await page.keyboard.press('Enter'); // the focused day (the last with data) opens from the keyboard too
    await expect(page.getByRole('region', { name: 'Transactions on Dec 30' })).toBeVisible();
  });

  test('share view: active days per week only, no daily series', async ({ page }) => {
    await open(page, '/s1/s/fxfull000000?fixture=full');
    const cal = page.getByRole('region', { name: 'Calendar' });
    await expect(cal).toContainText('The season, week by week');
    await expect(cal.locator('.gw-cal-cell')).toHaveCount(16);
    await cal.locator('.gw-cal-cell').nth(3).hover();
    await expect(cal.locator('.gw-cal-readout')).toHaveText(/ of 7 days active, week of Oct 3–9$/);
    expect(await page.content()).not.toContain('"daily"');
    await cal.locator('.gw-cal-cell').nth(3).click();
    await expect(page.getByRole('region', { name: /^Transactions on / })).toHaveCount(0); // no day list behind a share link
  });
});

test.describe('since your last visit', () => {
  test('first visit: nothing; a later visit lists the changes, through reloads, until dismissed', async ({ context }) => {
    const first = await context.newPage();
    await open(first, `/s1/${ADDR}?fixture=full`);
    const banner = (p: typeof first) => p.getByRole('region', { name: 'Since your last visit' });
    await expect(banner(first)).toHaveCount(0);
    // pretend the stored visit was a week ago, with fewer transactions
    await first.evaluate((addr) => {
      const k = `gw:visit:s1:${addr}`;
      const v = JSON.parse(localStorage.getItem(k)!);
      v.at = '2026-12-23T12:00:00Z';
      v.snap.txCount -= 12;
      v.snap.achievements = v.snap.achievements.filter((a: string) => a !== 'streak');
      localStorage.setItem(k, JSON.stringify(v));
    }, ADDR);

    const later = await context.newPage(); // a new tab = a new visit
    await open(later, `/s1/${ADDR}?fixture=full`);
    await expect(banner(later)).toContainText('Since your last visit on Dec 23');
    await expect(banner(later)).toContainText('+12 transactions');
    await expect(banner(later)).toContainText('New achievement: On a Roll');
    const achs = later.getByRole('region', { name: 'Achievements' });
    await expect(achs.locator('.gw-ach-new')).toHaveCount(1); // the achievement card says so too
    await expect(achs.locator('.gw-ach-new .gw-ach-title')).toHaveText('On a RollNEW');
    await later.reload();
    await later.locator('[data-hydrated]').waitFor();
    await expect(banner(later)).toContainText('+12 transactions'); // same session, same comparison
    await banner(later).getByRole('button', { name: 'Dismiss' }).click();
    await expect(banner(later)).toHaveCount(0);
    await later.reload();
    await later.locator('[data-hydrated]').waitFor();
    await expect(later.locator('.gw-ach-new')).toHaveCount(1); // dismissing the box keeps the mark on the card

    const shared = await context.newPage();
    await open(shared, '/s1/s/fxfull000000?fixture=full');
    await expect(banner(shared)).toHaveCount(0); // never on a share link
  });
});

test.describe('GnoSwap detail, success rate, builder report, governance', () => {
  test('full: favorite pair, GnoSwap chips, success rate, realm use', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    const defi = page.getByRole('region', { name: 'DeFi' });
    await expect(defi).toContainText('Favorite pair: GNOT ↔ GNS · 24 swaps');
    await expect(defi.getByRole('list', { name: 'More on GnoSwap' }).locator('li')).toHaveCount(5);
    await expect(page.getByRole('region', { name: 'Fuel' })).toContainText('99% of your transactions went through (7 failed).');
    const builder = page.getByRole('region', { name: 'Builder' });
    await expect(builder).toContainText('Your realms got 340 calls from other addresses.');
    await expect(builder).toContainText('340 calls from 12 addresses');
    await expect(builder).toContainText('No one else has called it yet');
    await expect(page.getByRole('region', { name: 'Governance' })).toHaveCount(0);
  });

  test('whale: governance card and the Citizen achievement', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=whale`);
    const gov = page.getByRole('region', { name: 'Governance' });
    await expect(gov.locator('li')).toHaveText(['3 votes', '1 proposal', '4 GNS delegations']);
    await expect(page.getByRole('region', { name: 'Achievements' })).toContainText('Citizen');
  });
});

test.describe('story mode', () => {
  test('plays from the hero: keys, tap, Escape, and focus back on the button', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    const play = page.getByRole('button', { name: 'Play your story' });
    await play.click();
    const story = page.getByRole('dialog', { name: 'Season story' });
    await expect(story).toContainText('1 / 11');
    await expect(story).toContainText('Your Mainnet Season 1 on gno.land');
    await page.keyboard.press('ArrowRight');
    await expect(story).toContainText('2 / 11');
    await expect(story).toContainText('Day 22');
    await page.keyboard.press('ArrowLeft');
    await expect(story).toContainText('1 / 11');
    const card = story.locator('.gw-story-card');
    const box = (await card.boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.8, box.y + box.height / 2); // tap the right side
    await expect(story).toContainText('2 / 11');
    await page.keyboard.press('Escape');
    await expect(story).toHaveCount(0);
    await expect(play).toBeFocused();
  });

  test('the persona card shows the badge (its pixels have height)', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full&story`);
    const story = page.getByRole('dialog', { name: 'Season story' });
    for (let n = 0; n < 9; n++) await page.keyboard.press('ArrowRight');
    await expect(story).toContainText('10 / 11');
    const badge = story.getByRole('img', { name: 'Realm Hopper badge' });
    await expect(badge).toBeVisible();
    const tallest = await badge.evaluate((el) => Math.max(...[...el.children].map((c) => c.getBoundingClientRect().height)));
    expect(tallest).toBeGreaterThan(0);
  });

  test('advances by itself every few seconds', async ({ page }) => {
    await page.clock.install();
    await open(page, `/s1/${ADDR}?fixture=full&story`); // ?story opens it straight away
    const story = page.getByRole('dialog', { name: 'Season story' });
    await expect(story).toContainText('1 / 11');
    await page.clock.runFor(6500);
    await expect(story).toContainText('2 / 11');
  });

  test('a shared recap plays "the story" and ends with "unwrap your own"', async ({ page }) => {
    await open(page, '/s1/s/fxfull000000?fixture=full');
    await page.getByRole('button', { name: 'Play the story' }).click();
    const story = page.getByRole('dialog', { name: 'Season story' });
    for (let n = 0; n < 9; n++) await page.keyboard.press('ArrowRight');
    await expect(story).toContainText('10 / 10');
    await expect(story.getByRole('link', { name: 'Unwrap your own' })).toBeVisible();
    expect(await story.innerHTML()).not.toContain('g1wrap');
  });
});

test.describe('compare two recaps', () => {
  test('from your recap: paste a friend\'s link, see both side by side, no address', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    const form = page.getByRole('region', { name: 'Share your Wrapped' });
    const input = form.getByLabel('Compare with a friend: paste their share link');
    await input.fill('not a link');
    await form.getByRole('button', { name: 'Compare' }).click();
    await expect(form.getByRole('alert')).toContainText('share link');
    await input.fill('https://wrapped.example/s1/s/fxwhale00000');
    await form.getByRole('button', { name: 'Compare' }).click();
    await page.waitForURL('**/s1/compare/fxfull000000/fxwhale00000');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Two recaps, side by side');
    await expect(page.locator('.gw-compare-persona')).toHaveText(['Realm Hopper', 'DeFi Pilot']);
    const txs = page.getByRole('row', { name: /^Transactions/ });
    await expect(txs).toContainText('1,284');
    await expect(txs.locator('.gw-compare-ahead')).toContainText('48,210');
    await page.reload(); // a fresh load: a client-side navigation keeps the owner page's data in the document
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Two recaps, side by side');
    const html = await page.content();
    for (const leak of [ADDR, ADDR.slice(0, 6), 'txhash=', 'gnoscan.io/account']) expect(html, leak).not.toContain(leak);
  });

  test('from a shared recap: paste yours, yours goes on the left', async ({ page }) => {
    await open(page, '/s1/s/fxwhale00000?fixture=whale');
    const cta = page.getByRole('region', { name: 'Get your own Realm Wrapped' });
    await cta.getByLabel('Already have yours? Compare it with this one').fill('fxfull000000');
    await cta.getByRole('button', { name: 'Compare' }).click();
    await page.waitForURL('**/s1/compare/fxfull000000/fxwhale00000');
  });

  test('an unknown share ID shows not found', async ({ page }) => {
    await page.goto('/s1/compare/fxfull000000/zzzzzzzzzzzz'); // streamed behind a loading screen, so the status is already 200
    await expect(page.getByRole('heading', { name: "There's nothing at this link." })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Two recaps, side by side' })).toHaveCount(0);
  });
});

test.describe('achievements and timeline', () => {
  test('recap lists achievements, arrival order and the season timeline', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    const ach = page.getByRole('region', { name: 'Achievements' });
    await expect(ach.locator('.gw-ach')).toHaveCount(11); // the whole collection
    await expect(ach.locator('.gw-ach:not(.gw-ach-locked) .gw-ach-title')).toHaveText(['Early Arrival', 'Realm Pioneer', 'On a Roll', 'Triple Threat']);
    await expect(ach.locator('.gw-ach-count')).toHaveText('4 / 11');
    await expect(ach.locator('.gw-ach-locked').first()).toContainText('Voted on or proposed'); // a locked one shows its rule
    await expect(ach).toContainText('9 days in a row on gno.land.');
    await expect(ach).toContainText('One of the first 10 to call 2 popular realms, including gno.land/r/gnoswap/router.');
    await expect(page.getByRole('region', { name: 'Arrival' }).getByText('#312 of 5,029 to arrive on mainnet')).toBeVisible();
    await expect(page.getByRole('list', { name: 'Season timeline' }).locator('li')).toHaveCount(4);
  });

  test('each achievement says how rare it is; the rarest tilt with a foil', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    const ach = page.getByRole('region', { name: 'Achievements' });
    await expect(ach.locator('.gw-ach').filter({ hasText: 'Early Arrival' }).locator('.gw-rarity')).toHaveText(/^Common · 20% of addresses$/i);
    await expect(ach.locator('.gw-ach').filter({ hasText: 'Realm Pioneer' }).locator('.gw-rarity')).toHaveText(/^Epic · 2\.4% of addresses$/i);
    await expect(ach.locator('.gw-ach-locked').filter({ hasText: 'Citizen' }).locator('.gw-rarity')).toHaveText(/^Legendary · 1\.0% of addresses$/i);
  });

  test('the badge flips to its back: where the persona stands', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    const flip = page.getByRole('button', { name: 'Realm Hopper badge: flip it for the details' });
    await expect(flip).toHaveAttribute('aria-pressed', 'false');
    await flip.click();
    await expect(flip).toHaveAttribute('aria-pressed', 'true');
    const back = flip.locator('.gw-badge-back');
    await expect(back.locator('.gw-bb-pos')).toHaveText('#12');
    await expect(back.locator('.gw-bb-of')).toHaveText('of 221 Realm Hoppers');
    await expect(flip.locator('.gw-badge-back')).toContainText('4.5% of addresses got this persona');
    await flip.press('Enter'); // the keyboard flips it back
    await expect(flip).toHaveAttribute('aria-pressed', 'false');
  });

  test('Download card saves the 1080x1350 trading card', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    await expect(page.locator('#gw-card-export > div')).toHaveCSS('height', '1350px');
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download card' }).click()]);
    expect(file.suggestedFilename()).toBe('realm-wrapped-s1-card.png');
  });

  test('rare and up tilt in their rarity\'s foil; common ones stay flat', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    const ach = page.getByRole('region', { name: 'Achievements' });
    await expect(ach.locator('.gw-ach').filter({ hasText: 'Realm Pioneer' }).locator('.gw-holo')).toHaveClass(/gw-holo-epic/);
    await expect(ach.locator('.gw-ach').filter({ hasText: 'Early Arrival' }).locator('.gw-tilt')).toHaveCount(0);
  });

  test('your card: held up close, turned over, put back', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    const card = page.getByRole('button', { name: 'Your card: hold it up close' });
    await expect(card.locator('.gw-holo')).toHaveClass(/gw-holo-epic/); // Realm Hopper: 4.5% of addresses
    await card.click();
    const up = page.getByRole('dialog', { name: 'Your card' });
    await expect(up).toBeVisible();
    const flip = up.getByRole('button', { name: 'Turn the card over' });
    await expect(flip).toHaveAttribute('aria-pressed', 'false');
    await flip.click();
    await expect(flip).toHaveAttribute('aria-pressed', 'true');
    await expect(up).toContainText('Top 6% of Realm Hoppers'); // the back
    await page.keyboard.press('Escape');
    await expect(up).toBeHidden();
    await expect(card).toBeFocused();
    // the card leads the share section; the link preview is small, under the buttons
    const share = page.getByRole('region', { name: 'Share your Wrapped' });
    await expect(share.getByRole('button', { name: 'Your card: hold it up close' })).toBeVisible();
    await expect(share.locator('.gw-og-row')).toContainText('How your link shows on X and Discord');
  });

  test('your card under reduced motion: no flight, the foil faint and still', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, `/s1/${ADDR}?fixture=full`);
    await page.getByRole('button', { name: 'Your card: hold it up close' }).click();
    const up = page.getByRole('dialog', { name: 'Your card' });
    await expect(up).toBeVisible();
    expect(await up.locator('.gw-cardpop-stage').evaluate((e) => e.getAnimations().length)).toBe(0);
    expect(Number(await up.locator('.gw-holo').evaluate((e) => getComputedStyle(e).opacity))).toBeGreaterThan(0);
    await up.getByRole('button', { name: 'Dismiss' }).click();
    await expect(up).toBeHidden();
  });

  test('no achievements yet: every one a silhouette, 0 / 11', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=newcomer`);
    const ach = page.getByRole('region', { name: 'Achievements' });
    await expect(ach.locator('.gw-ach-locked')).toHaveCount(11);
    await expect(ach.locator('.gw-ach-count')).toHaveText('0 / 11');
  });

  test('a final season: the story says so and ends with a certificate', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=whale&story`);
    const story = page.getByRole('dialog', { name: 'Season story' });
    await expect(story).toContainText("The season is over. Here's how it went.");
    await page.keyboard.press('End');
    for (let n = 0; n < 12; n++) await page.keyboard.press('ArrowRight');
    await expect(story).toContainText('SEASON 1 · COMPLETE');
    await expect(story).toContainText('1 of 11 achievements');
    await expect(story.getByRole('button', { name: 'Download image' })).toBeVisible();
  });

  test('/personas lists all achievements', async ({ page }) => {
    await page.goto('/personas#achievements');
    await expect(page.locator('#achievements .gw-ach')).toHaveCount(11);
  });

  test('intro shows the season set: nine cards in set order, each opens up close (needs the api with batch output)', async ({ page }) => {
    await page.goto('/');
    const set = page.getByRole('region', { name: 'The Season 1 set' });
    try {
      await set.waitFor({ timeout: 8000 });
    } catch {
      test.skip(true, 'no batch output for the api');
    }
    const cards = set.getByRole('button', { name: /card: hold it up close$/ });
    await expect(cards).toHaveCount(9);
    await expect(cards.first()).toHaveAccessibleName('Builder card: hold it up close');
    await cards.first().click();
    await expect(page.getByRole('dialog', { name: 'A card from the set' })).toBeVisible();
  });

  test('intro shows the live ticker (needs the api with batch output)', async ({ page }) => {
    await page.goto('/');
    const live = page.getByLabel('Live season stats');
    try {
      await live.waitFor({ timeout: 8000 });
    } catch {
      test.skip(true, 'no batch output for the api');
    }
    await expect(live).toContainText(/LIVE\s*[\d,]+ addresses\s*[\d,]+ transactions\s*block #[\d,]+/);
    const block = live.getByRole('link', { name: /^Block [\d,]+ on Gnoscan$/ });
    await expect(block).toHaveAttribute('href', /^https:\/\/gnoscan\.io\/block\/\d+$/);
    await expect(block).toHaveAttribute('target', '_blank');
  });
});

test.describe('next up', () => {
  test('owner of a live season: the closest achievements, with how far along', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=newcomer`);
    const next = page.getByRole('region', { name: 'Next up' });
    await expect(next.locator('.gw-ach-title')).toHaveText(['Century', 'Citizen', 'On a Roll']);
    await expect(next).toContainText('2 of 100 transactions. 98 to go.');
    await expect(next.getByRole('progressbar', { name: 'Century' })).toHaveAttribute('aria-valuenow', '2');
  });

  test('none once the season is final, and never behind a share link', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=whale`);
    await expect(page.getByRole('region', { name: 'Next up' })).toHaveCount(0);
    await open(page, `/s1/s/fxnewcomer00?fixture=newcomer`);
    await expect(page.getByRole('region', { name: 'Next up' })).toHaveCount(0);
    expect(await page.content()).not.toContain('"progress"');
  });
});

test.describe('clock', () => {
  test.describe('in Seoul', () => {
    test.use({ timezoneId: 'Asia/Seoul' });
    test('hours move into the viewer\'s time zone; arrow keys read an hour', async ({ page }) => {
      await open(page, `/s1/${ADDR}?fixture=full`);
      const clock = page.getByRole('region', { name: 'Clock' });
      await expect(clock.getByRole('heading', { level: 3 })).toHaveText('Evening Regular');
      await expect(clock).toContainText('Busiest hour: 23:00');
      await expect(clock).toContainText('Hours in your time zone (UTC+9).');
      await clock.getByRole('group', { name: 'Transactions by hour of day', exact: true }).focus();
      await expect(clock.locator('.gw-cal-readout')).toHaveText('129 transactions at 23:00–23:59');
      await page.keyboard.press('Home');
      await expect(clock.locator('.gw-cal-readout')).toHaveText('113 transactions at 00:00–00:59');
      await clock.getByRole('button', { name: 'Table' }).click();
      await expect(clock.getByRole('table')).toContainText('23:00');
    });
  });

  test.describe('in UTC', () => {
    test.use({ timezoneId: 'UTC' });
    test('the same hours read differently', async ({ page }) => {
      await open(page, `/s1/${ADDR}?fixture=full`);
      const clock = page.getByRole('region', { name: 'Clock' });
      await expect(clock.getByRole('heading', { level: 3 })).toHaveText('Afternoon Regular');
      await expect(clock).toContainText('Busiest hour: 14:00');
      await expect(clock).toContainText('Hours in your time zone (UTC).');
    });
  });

  test('too few transactions, or a share link: no clock', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=newcomer`);
    await expect(page.getByRole('region', { name: 'Clock' })).toHaveCount(0);
    await open(page, `/s1/s/fxfull000000?fixture=full`);
    await expect(page.getByRole('region', { name: 'Clock' })).toHaveCount(0);
    expect(await page.content()).not.toContain('"hours"');
  });
});

test.describe('caller order on Top Realms', () => {
  test('owner sees their place among each realm\'s callers; a share link only the count', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    const realms = page.getByRole('region', { name: 'Top realms' });
    await expect(realms).toContainText('You were #37 of 1,204 addresses to call it.');
    await expect(realms).toContainText('#1 of 2,870 callers');
    await open(page, `/s1/s/fxfull000000?fixture=full`);
    const shared = page.getByRole('region', { name: 'Top realms' });
    await expect(shared).toContainText('1,204 callers');
    await expect(shared).not.toContainText('#37');
    expect(await page.content()).not.toContain('"order":37');
  });
});

test.describe('several wallets', () => {
  const OTHER = 'g1wrappedextraqqqqqqqqqqqqqqqqqqqqqqxtra'; // short form g1wrap…xtra, unlike ADDR's
  test('added up, each wallet listed with its persona; remove one goes back to a single recap', async ({ page }) => {
    await open(page, `/s1/wallets/${ADDR},${OTHER}?fixture=full,newcomer`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your wallets, together');
    const glance = page.getByRole('region', { name: 'Season at a glance' });
    await expect(glance).toContainText('1,286'); // 1,284 + 2
    const wallets = page.getByRole('region', { name: 'Wallets' });
    await expect(wallets.locator('.gw-row')).toHaveCount(2);
    await expect(wallets).toContainText('Realm Hopper · 1,284 transactions');
    await expect(wallets).toContainText('First Steps · 2 transactions');
    await expect(page.getByRole('region', { name: 'Achievements' })).toContainText('1 of 2 wallets');
    await expect(page.getByRole('region', { name: 'Calendar' })).toBeVisible();
    await expect(wallets.getByRole('link', { name: /^Remove g1wrap/ }).last()).toHaveAttribute('href', `/s1/${ADDR}`);
  });

  test('a calendar day lists every wallet\'s transactions, merged by time and tagged by wallet', async ({ page }) => {
    await open(page, `/s1/wallets/${ADDR},${OTHER}?fixture=full,newcomer`);
    const cal = page.getByRole('region', { name: 'Calendar' });
    await cal.locator('.gw-cal-cell').nth(97).click(); // Dec 18: 5 from the first wallet, 1 from the second
    const day = page.getByRole('region', { name: 'Transactions on Dec 18' });
    await expect(day).toContainText('Dec 18 · 6 transactions');
    const rows = day.locator('.gw-day-list li');
    await expect(rows).toHaveCount(6);
    await expect(rows.locator('.gw-day-time')).toHaveText(['08:00', '08:00', '08:17', '08:34', '08:51', '09:08']);
    await expect(rows.locator('.gw-day-wallet')).toHaveText(['g1wrap…qqqq', 'g1wrap…xtra', 'g1wrap…qqqq', 'g1wrap…qqqq', 'g1wrap…qqqq', 'g1wrap…qqqq']);

    await cal.locator('.gw-cal-cell').nth(78).click(); // Nov 29: 130 from the first wallet, 100 kept
    const busy = page.getByRole('region', { name: 'Transactions on Nov 29' });
    await expect(busy.getByRole('navigation', { name: 'Pages' })).toContainText('1–10 of 100');
    await expect(busy.getByRole('link', { name: /\+30 more from g1wrap…qqqq that day on Gnoscan/ })).toHaveAttribute('href', `https://gnoscan.io/account/${ADDR}`);
  });

  test('from a recap: add another address', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    const more = page.getByRole('region', { name: 'More than one wallet?' });
    await more.getByRole('textbox').fill(ADDR);
    await more.getByRole('button', { name: 'Add' }).click();
    await expect(more.getByRole('alert')).toHaveText('That wallet is already here.');
    await more.getByRole('textbox').fill(OTHER);
    await more.getByRole('button', { name: 'Add' }).click();
    await expect(page).toHaveURL(`/s1/wallets/${ADDR},${OTHER}`);
  });

  test('from the intro: paste several addresses', async ({ page }) => {
    await open(page, '/');
    await page.getByLabel('Wallet address').fill(`${ADDR}, ${OTHER}`);
    await page.getByRole('button', { name: 'Unwrap' }).click();
    await expect(page).toHaveURL(`/s1/wallets/${ADDR},${OTHER}`);
  });

  test('a list with something that isn\'t an address, or too many, shows not found', async ({ page }) => {
    await page.goto(`/s1/wallets/${ADDR},nope`);
    await expect(page.getByRole('heading', { name: "There's nothing at this link." })).toBeVisible();
    const six = Array.from({ length: 6 }, (_, i) => `g1wrapped${'acdefg'[i]}${'q'.repeat(30)}`);
    await page.goto(`/s1/wallets/${six.join(',')}`);
    await expect(page.getByRole('heading', { name: "There's nothing at this link." })).toBeVisible();
  });
});

test.describe('personas', () => {
  test('recap explains its persona and opens /personas in a new tab', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    await expect(page.getByText('You called')).toBeVisible();
    const [tab] = await Promise.all([page.waitForEvent('popup'), page.getByRole('link', { name: /How personas work/ }).click()]);
    await expect(tab).toHaveURL(/\/personas\/realm-hopper$/); // straight to its own persona's page
    await expect(tab.getByRole('heading', { level: 1 })).toHaveText(/Realm Hopper$/);
    await expect(page).toHaveURL(new RegExp(`/s1/${ADDR}`)); // the recap stays open
  });

  test('recap shows its rank within the persona; the shared view too', async ({ page }) => {
    for (const url of [`/s1/${ADDR}?fixture=full`, `/s1/s/fxfull000000?fixture=full`]) {
      await open(page, url);
      const rank = page.getByLabel('Persona rank');
      await expect(rank).toContainText('#12 of 221 Realm Hoppers');
      await expect(rank).toContainText('top 6%');
      await expect(rank).toContainText('ranked by different realms called');
    }
    await open(page, `/s1/${ADDR}?fixture=newcomer`); // First Steps: no rank
    await expect(page.getByLabel('Persona rank')).toHaveCount(0);
  });

  test('/personas lists the rules in order (needs the api with batch output)', async ({ page }) => {
    await page.goto('/personas');
    const cards = page.locator('.gw-persona-card');
    if (await page.getByText("Persona data isn't available").count()) test.skip(true, 'no batch output for the api');
    await expect(cards).toHaveCount(9);
    await expect(cards.first()).toContainText('Builder');
    await expect(cards.nth(1)).toContainText('Validator');
    await expect(cards.nth(1)).toContainText('No ranking: registering is the whole of it.');
    await expect(cards.last()).toContainText('First Steps');
    await expect(cards.nth(4)).toContainText('Ranked by GnoSwap and wugnot moves.');
    await expect(page.getByText('there is no public list')).toBeVisible();
  });
});

test.describe('the whole season (/season)', () => {
  test('totals, two daily charts and the most-used realms (needs the api with batch output)', async ({ page }) => {
    await page.goto('/season');
    await page.locator('[data-hydrated], main').first().waitFor();
    if (await page.getByText("Season data isn't available").count()) test.skip(true, 'no season.json from the batch yet');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mainnet Season 1, all of gno.land');
    await expect(page.getByRole('region', { name: 'The season in numbers' }).locator('.gw-stat')).toHaveCount(5);
    const txs = page.getByRole('group', { name: 'Transactions per day', exact: true });
    await expect(txs.locator('.gw-daily-slot')).toHaveCount(111);
    await txs.locator('.gw-daily-slot').nth(11).hover();
    await expect(page.getByRole('region', { name: 'Transactions per day' })).toContainText(/ transactions? on Sep 23/);
    await expect(page.getByRole('group', { name: 'New addresses per day', exact: true })).toBeVisible();
    const realms = page.getByRole('region', { name: 'Most-used realms' }).locator('.gw-row');
    await expect(realms).toHaveCount(5);
    await expect(realms.first().getByRole('link')).toHaveAttribute('href', /^https:\/\/gnoscan\.io\/realms\/details\?path=gno\.land\/r\//);
    expect(await page.content()).not.toMatch(/"g1[02-9ac-hj-np-z]{38}"/); // no address field anywhere
  });

  test('linked from the top bar and /personas', async ({ page }) => {
    await open(page, '/');
    await expect(page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: 'Season' })).toHaveAttribute('href', '/season');
    await page.goto('/personas');
    await expect(page.getByRole('link', { name: 'The whole season →' })).toHaveAttribute('href', '/season');
  });
});

test.describe('links out', () => {
  test('Gnoscan: account, first tx, realms, deployed realms; GnoSwap portfolio', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    await expect(page.getByRole('banner').getByRole('link', { name: /: View on Gnoscan$/ })).toHaveAttribute('href', `https://gnoscan.io/account/${ADDR}`);
    const realms = page.getByRole('region', { name: 'Top realms' });
    await expect(realms.getByRole('link', { name: 'Open gno.land/r/demo/boards on Gnoscan' }).first())
      .toHaveAttribute('href', 'https://gnoscan.io/realms/details?path=gno.land/r/demo/boards');
    await expect(page.getByRole('region', { name: 'Builder' }).getByRole('link').first())
      .toHaveAttribute('href', /^https:\/\/gnoscan\.io\/realms\/details\?path=gno\.land\/r\//);
    await expect(page.getByRole('region', { name: 'DeFi' }).getByRole('link', { name: /GnoSwap portfolio/ })).toHaveAttribute('href', 'https://gnoswap.io/portfolio');
    const x = new URL((await page.getByRole('link', { name: 'Share to X' }).getAttribute('href'))!);
    expect(x.origin + x.pathname).toBe('https://x.com/intent/tweet');
    expect(x.searchParams.get('text')).toContain('🏷️ Persona: Realm Hopper\n📈 1,284 transactions');
    expect(x.searchParams.get('text')).toContain('Unwrap yours 👇\nhttp://localhost:3200/s1/s/fxfull000000');
    for (const a of await page.locator('a[href^="https://gno"]').all()) {
      await expect(a).toHaveAttribute('target', '_blank');
      await expect(a).toHaveAttribute('rel', /noopener/);
    }
  });

  test('first transaction link URL-encodes the base64 hash', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`); // web/fixtures/full.json carries a real gnoland-1 hash
    await expect(page.getByRole('link', { name: /first transaction/ }))
      .toHaveAttribute('href', 'https://gnoscan.io/transactions/details?txhash=6rc%2FwoCBRr4OkFdEhgfDEVYBPRYRa2uW9vOP4jbZ52g%3D');
  });

  test('no hash, no first-transaction link', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=whale`);
    await expect(page.getByRole('link', { name: /first transaction/ })).toHaveCount(0);
  });
});

test.describe('scroll reveal', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('sections below the fold rise in when scrolled to', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    const share = page.getByRole('region', { name: 'Share your Wrapped' });
    await expect(share).toHaveCSS('opacity', '0');
    await share.scrollIntoViewIfNeeded();
    await expect(share).toHaveCSS('opacity', '1');
    await expect(share).toHaveClass(/gw-in/);
  });

  test('reduced motion shows everything at once', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await open(page, `/s1/${ADDR}?fixture=full`);
    await expect(page.getByRole('region', { name: 'Share your Wrapped' })).toHaveCSS('opacity', '1');
    await ctx.close();
  });
});

test.describe('intro and empty', () => {
  test('the intro counts down to the end of the season', async ({ page }) => {
    await open(page, '/');
    await expect(page.locator('.gw-countdown')).toHaveText(/^(\d+ days? left in|Last day of) Mainnet Season 1$/);
  });

  test('footer links to the gno.land ecosystem in new tabs', async ({ page }) => {
    await open(page, '/');
    const source = page.locator('footer').getByRole('link', { name: 'Source' });
    await expect(source).toHaveAttribute('href', 'https://github.com/wookja-0/realm-wrapped');
    await expect(source).toHaveAttribute('target', '_blank');
    const eco = page.getByRole('navigation', { name: 'gno.land ecosystem' });
    for (const [name, href] of [['gno.land', 'https://gno.land'], ['Gnoscan', 'https://gnoscan.io'], ['GnoSwap', 'https://gnoswap.io'], ['Adena', 'https://adena.app']]) {
      const link = eco.getByRole('link', { name });
      await expect(link).toHaveAttribute('href', href);
      await expect(link).toHaveAttribute('target', '_blank');
    }
  });

  test('intro validates the address and opens the recap', async ({ page }) => {
    await open(page, '/');
    await page.getByLabel('Wallet address').fill('not-an-address');
    await page.getByRole('button', { name: 'Unwrap' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'address' })).toContainText("doesn't look like a gno.land address");
    await page.getByRole('button', { name: 'Active wallet' }).click();
    await page.getByRole('button', { name: 'Unwrap' }).click();
    await expect(page).toHaveURL(new RegExp(`/s1/${ADDR}`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Realm Hopper$/);
  });

  test('Connect Adena without the extension: install it, then reload; or paste an address', async ({ page }) => {
    await open(page, '/');
    await page.getByRole('button', { name: 'Connect Adena' }).click();
    const help = page.getByRole('dialog', { name: "Adena isn't installed" });
    await expect(help).toContainText('Get it from the Chrome Web Store, then reload this page to connect.');
    await expect(help.getByRole('link', { name: 'Install Adena' })).toHaveAttribute('href', /chromewebstore\.google\.com\/detail\/adena\//);
    await expect(help.getByRole('button', { name: 'Reload this page' })).toBeVisible();
    await help.getByRole('button', { name: 'Paste an address instead' }).click();
    await expect(help).toHaveCount(0);
    await expect(page.getByLabel('Wallet address')).toBeFocused();
  });

  test('an address the API has no recap for shows EmptyState', async ({ page }) => {
    await page.goto(`/s1/${UNKNOWN}`);
    await expect(page.getByText('Your story starts next season.')).toBeVisible();
  });
});

test.describe('Korean', () => {
  test('the toggle switches the page to Korean and remembers it', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    await page.getByRole('button', { name: 'Language: English' }).click();
    await page.getByRole('button', { name: '한국어' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/렐름 호퍼$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
    await expect(page.getByRole('region', { name: '시즌 한눈에 보기' })).toContainText('트랜잭션');
    await expect(page.getByText('트랜잭션의 99%가 성공했어요(실패 7건).')).toBeVisible();
    await page.reload();
    await page.locator('[data-hydrated]').waitFor();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/렐름 호퍼$/);
    await page.getByRole('button', { name: '언어: 한국어' }).click();
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Realm Hopper$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('a Korean browser still starts in English; once switched, the story and the share post are Korean', async ({ browser }) => {
    const ctx = await browser.newContext({ locale: 'ko-KR', viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await open(page, `/s1/${ADDR}?fixture=full`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Realm Hopper$/);
    await page.getByRole('button', { name: 'Language: English' }).click();
    await page.getByRole('button', { name: '한국어' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/렐름 호퍼$/);
    expect(await overflowing(page)).toEqual([]);
    const x = page.getByRole('link', { name: 'X에 공유' }).first();
    expect(decodeURIComponent((await x.getAttribute('href'))!)).toContain('나의 메인넷 시즌 1');
    await page.getByRole('button', { name: '스토리로 보기' }).click();
    const story = page.getByRole('dialog', { name: '시즌 스토리' });
    await expect(story).toContainText('gno.land에서 보낸 나의 메인넷 시즌 1');
    await page.keyboard.press('ArrowRight');
    await expect(story).toContainText('도착');
    await ctx.close();
  });
});

// A stand-in for the extension: window.adena answering AddEstablish and GetAccount as Adena does.
async function fakeAdena(page: Page, establish: object, account: object) {
  await page.addInitScript(([e, a]) => {
    (window as unknown as { adena: object; adenaCalls: number }).adenaCalls = 0;
    (window as unknown as { adena: object }).adena = {
      AddEstablish: async () => { (window as unknown as { adenaCalls: number }).adenaCalls++; return e; },
      GetAccount: async () => a,
    };
  }, [establish, account]);
}

test.describe('Connect Adena', () => {
  test.describe('on a phone', () => {
    test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
    test('says Adena runs on a computer and offers this page\'s link', async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await open(page, '/');
      await page.getByRole('button', { name: 'Connect Adena' }).click();
      const help = page.getByRole('dialog', { name: 'Adena runs on a computer' });
      await help.getByRole('button', { name: "Copy this page's link" }).click();
      await expect(help.getByRole('button', { name: 'Link copied' })).toBeVisible();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());
      await page.keyboard.press('Escape');
      await expect(help).toHaveCount(0);
    });
  });

  test.describe('in Firefox', () => {
    test.use({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:132.0) Gecko/20100101 Firefox/132.0' });
    test('without Adena: install from Firefox Add-ons', async ({ page }) => {
      await open(page, '/');
      await page.getByRole('button', { name: 'Connect Adena' }).click();
      const help = page.getByRole('dialog', { name: "Adena isn't installed" });
      await expect(help).toContainText('Get it from Firefox Add-ons');
      await expect(help.getByRole('link', { name: 'Install Adena' })).toHaveAttribute('href', 'https://addons.mozilla.org/firefox/addon/adena/');
    });
  });

  test('installed with no wallet: create one in Adena, then try again', async ({ page }) => {
    await fakeAdena(page, { status: 'failure', type: 'NO_ACCOUNT' }, { status: 'failure', type: 'NO_ACCOUNT' });
    await open(page, '/');
    await page.getByRole('button', { name: 'Connect Adena' }).click();
    const help = page.getByRole('dialog', { name: 'Adena has no wallet yet' });
    await expect(help.getByRole('list', { name: 'Steps' }).locator('li')).toHaveCount(3);
    await help.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('dialog', { name: 'Adena has no wallet yet' })).toBeVisible(); // still none
    expect(await page.evaluate(() => (window as unknown as { adenaCalls: number }).adenaCalls)).toBe(2);
  });

  test('rejected: says so under the field', async ({ page }) => {
    await fakeAdena(page, { status: 'failure', type: 'CONNECTION_REJECTED' }, {});
    await open(page, '/');
    await page.getByRole('button', { name: 'Connect Adena' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Adena' })).toHaveText('Adena connection was cancelled. Try again, or paste your address below.');
  });

  test('locked after connecting: unlock and try again', async ({ page }) => {
    await fakeAdena(page, { status: 'failure', type: 'ALREADY_CONNECTED' }, { status: 'failure', type: 'WALLET_LOCKED' });
    await open(page, '/');
    await page.getByRole('button', { name: 'Connect Adena' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Adena' })).toContainText('Adena is locked');
  });

  test('connected: opens the recap', async ({ page }) => {
    await fakeAdena(page, { status: 'success', type: 'CONNECTION_SUCCESS' }, { status: 'success', type: 'GET_ACCOUNT', data: { address: ADDR } });
    await open(page, '/');
    await page.getByRole('button', { name: 'Connect Adena' }).click();
    await expect(page).toHaveURL(`/s1/${ADDR}?fixture=full`);
  });
});

// The yearbook card: /api/claim stubbed (fixture mode answers "no claim"), and window.adena standing in
// for the extension, recording the transaction it was asked to sign.
const CLAIM = {
  season: 's1', root: 'ab'.repeat(32), dataAsOf: '2026-10-19', persona: 'realm-hopper',
  achievements: 'century,streak', stats: '77,12,9,100', index: 7, total: 5052, proof: 'cd'.repeat(64),
};

async function yearbook(page: Page, status: object, account = ADDR, tx: object = { status: 'success', type: 'TRANSACTION_SUCCESS', data: { hash: 'h', height: '1' } }) {
  await page.route('**/api/claim/**', (r) => r.fulfill({ json: status }));
  await page.addInitScript(([a, t]) => {
    const w = window as unknown as { adena: object; adenaTx?: object };
    w.adena = {
      AddEstablish: async () => ({ status: 'success', type: 'CONNECTION_SUCCESS' }),
      GetAccount: async () => ({ status: 'success', type: 'GET_ACCOUNT', data: { address: a } }),
      DoContract: async (req: object) => { w.adenaTx = req; return t; },
    };
  }, [account, tx] as const);
}

test.describe('demo yearbook', () => {
  test('anyone can sign the demo season from the no-activity screen, and sees the entry', async ({ page }) => {
    let sent = false;
    await page.exposeFunction('txSent', () => { sent = true; });
    await page.route('**/api/yearbook/demo/**', (r) => r.fulfill({ json: { signed: sent ? 'visitor' : null } }));
    await page.addInitScript(() => {
      const w = window as unknown as { adena: object; adenaTx?: object; txSent: () => void };
      w.adena = {
        AddEstablish: async () => ({ status: 'success', type: 'CONNECTION_SUCCESS' }),
        GetAccount: async () => ({ status: 'success', type: 'GET_ACCOUNT', data: { address: 'g1visitorqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq' } }),
        DoContract: async (req: object) => { w.adenaTx = req; w.txSent(); return { status: 'success', type: 'TRANSACTION_SUCCESS', data: { hash: 'h', height: '1' } }; },
      };
    });
    await page.goto(`/s1/${UNKNOWN}`);
    const demo = page.getByRole('region', { name: 'Try signing the yearbook' });
    await demo.getByLabel('Your line (optional)').fill('hello from the tavern');
    await demo.getByRole('button', { name: 'Sign the demo with Adena' }).click();
    await expect(demo).toContainText('Signed the demo yearbook.');
    await expect(demo.getByRole('link', { name: 'See your card on chain' })).toHaveAttribute('href', /\/wrapped\/v3:demo\/g1visitorq+$/);
    const tx = await page.evaluate(() => (window as unknown as { adenaTx: { messages: { value: { func: string; args: string[] } }[]; networkInfo: { chainId: string } } }).adenaTx);
    expect(tx.networkInfo.chainId).toBe('onyx-1');
    expect(tx.messages[0].value).toMatchObject({ func: 'SignDemo', args: ['hello from the tavern'] });
  });
});

test.describe('yearbook', () => {
  const card = (page: Page) => page.getByRole('region', { name: 'Sign the Season 1 yearbook' });

  test('signs the claim with Adena, on the yearbook chain, then shows the signature', async ({ page }) => {
    await yearbook(page, { claim: CLAIM, signed: null });
    await open(page, `/s1/${ADDR}?fixture=full`);
    await expect(card(page)).toContainText('Put your persona, Realm Hopper, and your achievements on chain');
    await expect(card(page)).toContainText('About 0.4 test GNOT');
    await card(page).getByLabel('Your line (optional)').fill('hello, season one');
    await card(page).getByRole('button', { name: 'Sign with Adena' }).click();
    await expect(card(page)).toContainText('Signed on chain as Realm Hopper.');
    await expect(card(page).getByRole('link', { name: 'See your card on chain' })).toHaveAttribute('href', new RegExp(`/wrapped/v3:s1/${ADDR}$`));
    const tx = await page.evaluate(() => (window as unknown as { adenaTx: { messages: { value: { func: string; caller: string; args: string[] } }[]; networkInfo: { chainId: string } } }).adenaTx);
    expect(tx.networkInfo.chainId).toBe('onyx-1');
    expect(tx.messages[0].value).toMatchObject({ func: 'Sign', caller: ADDR });
    expect(tx.messages[0].value.args).toEqual(['s1', 'realm-hopper', 'century,streak', '77,12,9,100', '7', '5052', CLAIM.proof, 'hello, season one']);
  });

  test('Adena never answers after the switch to Onyx: the chain shows the signature and the card follows', async ({ page }) => {
    // no signature on chain until the transaction is out; then the chain has it
    let sent = false;
    await page.exposeFunction('txSent', () => { sent = true; });
    await page.route('**/api/claim/**', (r) => r.fulfill({ json: { claim: CLAIM, signed: sent ? 'realm-hopper' : null } }));
    await page.addInitScript((a) => {
      const w = window as unknown as { adena: object; txSent: () => void };
      w.adena = {
        AddEstablish: async () => ({ status: 'success', type: 'CONNECTION_SUCCESS' }),
        GetAccount: async () => ({ status: 'success', type: 'GET_ACCOUNT', data: { address: a } }),
        DoContract: () => { w.txSent(); return new Promise(() => {}); }, // approved in the extension, never answered
      };
    }, ADDR);
    await open(page, `/s1/${ADDR}?fixture=full`);
    await card(page).getByRole('button', { name: 'Sign with Adena' }).click();
    await expect(card(page)).toContainText('Signed on chain as Realm Hopper.', { timeout: 15_000 });
  });

  test('already signed: shows it, with no form', async ({ page }) => {
    await yearbook(page, { claim: CLAIM, signed: 'realm-hopper' });
    await open(page, `/s1/${ADDR}?fixture=full`);
    await expect(card(page)).toContainText('Signed on chain as Realm Hopper.');
    await expect(card(page).getByRole('button')).toHaveCount(0);
  });

  test('Adena on another account: says to switch, signs nothing', async ({ page }) => {
    await yearbook(page, { claim: CLAIM, signed: null }, 'g1someoneelseqqqqqqqqqqqqqqqqqqqqqqqqqqq');
    await open(page, `/s1/${ADDR}?fixture=full`);
    await card(page).getByRole('button', { name: 'Sign with Adena' }).click();
    await expect(card(page).getByRole('alert')).toContainText("Switch to this recap's address in Adena");
    expect(await page.evaluate(() => (window as unknown as { adenaTx?: object }).adenaTx)).toBeUndefined();
  });

  test("the chain hasn't got the season's root: says to try later", async ({ page }) => {
    await yearbook(page, { claim: CLAIM, signed: null }, ADDR,
      { status: 'failure', type: 'TRANSACTION_FAILED', data: { log: 'panic: proof does not match the season root for this address' } });
    await open(page, `/s1/${ADDR}?fixture=full`);
    await card(page).getByRole('button', { name: 'Sign with Adena' }).click();
    await expect(card(page).getByRole('alert')).toHaveText("This season's data isn't on chain yet. Try again later.");
  });

  test('a line over 140 characters: counts it and holds the button', async ({ page }) => {
    await yearbook(page, { claim: CLAIM, signed: null });
    await open(page, `/s1/${ADDR}?fixture=full`);
    await card(page).getByLabel('Your line (optional)').fill('가'.repeat(141));
    await expect(card(page)).toContainText('141/140');
    await expect(card(page).getByRole('button', { name: 'Sign with Adena' })).toBeDisabled();
  });

  test("the testnet doesn't answer: says so, holds the button, and comes back by itself", async ({ page }) => {
    await page.clock.install();
    let down = true;
    await page.route('**/api/claim/**', (r) => r.fulfill({ json: { claim: CLAIM, signed: null, ...(down ? { chain: 'down' } : {}) } }));
    await open(page, `/s1/${ADDR}?fixture=full`);
    await expect(card(page).getByRole('status')).toHaveText("The gno.land testnet isn't answering right now, so signing is paused. This card checks again by itself.");
    await expect(card(page).getByRole('button', { name: 'Sign with Adena' })).toBeDisabled();
    down = false;
    await page.clock.runFor(30_000);
    await expect(card(page).getByRole('status')).toHaveCount(0);
    await expect(card(page).getByRole('button', { name: 'Sign with Adena' })).toBeEnabled();
  });

  test('no claim for the address: no card', async ({ page }) => {
    await yearbook(page, { claim: null, signed: null });
    await open(page, `/s1/${ADDR}?fixture=full`);
    await expect(page.getByRole('region', { name: 'Share' }).or(page.locator('#share'))).toBeVisible();
    await expect(card(page)).toHaveCount(0);
  });
});

test.describe('privacy', () => {
  test('linked from every footer; says what is and isn\'t collected', async ({ page }) => {
    await open(page, `/s1/${ADDR}?fixture=full`);
    await expect(page.locator('footer')).toContainText('No cookies or trackers');
    await page.locator('footer').getByRole('link', { name: 'Privacy' }).click();
    await expect(page).toHaveURL('/privacy');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('What Realm Wrapped knows about you');
    await expect(page.locator('.gw-privacy-item')).toHaveCount(8);
    await expect(page.getByRole('region', { name: 'Server logs' })).toContainText('your IP address');
    await expect(page.getByRole('region', { name: 'Visit counts' })).toContainText('Only the totals are kept: no IP address, wallet address');
    await expect(page.getByRole('link', { name: 'Open an issue' })).toHaveAttribute('href', 'https://github.com/wookja-0/realm-wrapped/issues');
  });

  test('in Korean, and fits a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => localStorage.setItem('gw-lang', 'ko'));
    await open(page, '/privacy');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Realm Wrapped가 아는 것');
    await expect(page.locator('footer')).toContainText('쿠키·추적 없음');
    expect(await overflowing(page)).toEqual([]);
  });
});

test.describe('other languages', () => {
  for (const locale of ['ko-KR', 'ja-JP', 'zh-CN', 'es-MX']) {
    test(`a ${locale} browser still starts in English`, async ({ browser }) => {
      const ctx = await browser.newContext({ locale });
      const page = await ctx.newPage();
      await open(page, '/');
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page.getByRole('button', { name: 'Unwrap', exact: true })).toBeVisible();
      await ctx.close();
    });
  }
  test('the menu lists the five languages and a pick is remembered', async ({ page }) => {
    await open(page, '/');
    await page.getByRole('button', { name: 'Language: English' }).click();
    const menu = page.getByRole('list', { name: 'Language' });
    await expect(menu.getByRole('button')).toHaveText(['EnglishEN', '한국어KO', '日本語JA', '中文ZH', 'EspañolES']);
    await menu.getByRole('button', { name: 'Español' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await page.reload();
    await page.locator('[data-hydrated], main').first().waitFor();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await page.getByRole('button', { name: /: Español$/ }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('list', { name: /./ }).filter({ has: page.getByRole('button', { name: '日本語' }) })).toHaveCount(0);
  });
});

test.describe('a persona in detail', () => {
  test('from /personas: its own page, with its card from the set; next and previous move along', async ({ page }) => {
    await page.goto('/personas');
    await page.locator('.gw-persona-card').first().waitFor();
    await page.getByRole('link', { name: 'Validator: details' }).click();
    await expect(page).toHaveURL('/personas/validator');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Validator');
    await expect(page.getByText('Checked 2nd, only if none of the 1 before it fit.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'How Validators spent the season' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Validator card: hold it up close' })).toBeVisible();
    await page.getByRole('link', { name: /^Next persona: Day-One Explorer/ }).click();
    await expect(page).toHaveURL('/personas/day-one-explorer');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Day-One Explorer');
  });

  test('a link straight to it is a full page', async ({ page }) => {
    await open(page, '/personas/realm-hopper');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Realm Hopper$/);
    await expect(page.getByRole('link', { name: '← All personas' })).toHaveAttribute('href', '/personas');
    await expect(page.getByText(/^The top 10% have \d[\d,]* or more different realms called\.$/)).toBeVisible();
    await expect(page.getByText('Anything counted over fewer than 5 addresses is left out; bots are left out too.')).toBeVisible();
    expect(await overflowing(page)).toEqual([]);
  });

  test('on a phone, in Korean', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => localStorage.setItem('gw-lang', 'ko'));
    await open(page, '/personas/defi-pilot');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('디파이 파일럿');
    await expect(page.getByRole('heading', { name: '디파이 파일럿은 이렇게 활동했어요' })).toBeVisible();
    expect(await overflowing(page)).toEqual([]);
  });

  test('an unknown persona is not found', async ({ page }) => {
    await page.goto('/personas/nope');
    await expect(page.getByRole('heading', { name: "There's nothing at this link." })).toBeVisible();
  });
});
