import type { NextFetchEvent, NextRequest } from 'next/server';

// Counts page views: each page request is handed to the api, which keeps only per-day totals
// (api/stats.go). The browser gets no cookie and no script; nothing is awaited, so a slow or
// missing api never delays a page.
const API_URL = process.env.WRAPPED_API_URL ?? 'http://localhost:8080';

const ADDRESS = /^g1[02-9ac-hj-np-z]{38}$/;

/** The page's kind, and the address for a recap. */
function classify(path: string): { kind: string; address?: string } {
  const [a, b] = path.split('/').filter(Boolean);
  if (!a) return { kind: 'home' };
  if (a === 'personas' || a === 'season' || a === 'privacy') return { kind: a };
  if (/^s\d+$/.test(a)) {
    if (b === 's') return { kind: 'share' };
    if (b === 'wallets') return { kind: 'wallets' };
    if (b === 'compare') return { kind: 'compare' };
    if (b && ADDRESS.test(b.toLowerCase())) return { kind: 'recap', address: b.toLowerCase() };
  }
  return { kind: 'other' };
}

export function proxy(req: NextRequest, event: NextFetchEvent) {
  const h = req.headers;
  // a page someone opened or navigated to, not a prefetch of a link they might follow
  const page = h.get('sec-fetch-dest') === 'document' || h.get('rsc') === '1';
  if (!page || h.has('next-router-prefetch') || h.get('purpose') === 'prefetch' || req.method !== 'GET') return;
  if (process.env.WRAPPED_FIXTURES === '1') return; // dev and e2e runs on fixtures count nothing

  let ref = '';
  try {
    const r = new URL(h.get('referer') ?? '');
    if (r.host !== req.nextUrl.host) ref = r.hostname; // moving around the site isn't a source
  } catch {}
  // on a client-side navigation the referrer is this site, so a first page's source stays its own
  event.waitUntil(
    fetch(`${API_URL}/internal/hit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...classify(req.nextUrl.pathname),
        ref,
        ua: h.get('user-agent') ?? '',
        // Caddy sets X-Forwarded-For to the client's address; the api hashes it and keeps only counts
        ip: h.get('x-forwarded-for')?.split(',')[0].trim() ?? '',
        lang: h.get('accept-language') ?? '',
      }),
      signal: AbortSignal.timeout(2000),
    }).catch(() => {}),
  );
}

export const config = {
  // pages only: not the app's assets, the api routes, or files with an extension
  matcher: ['/((?!_next/|api/|favicon\\.ico|.*\\.[a-z0-9]+$).*)'],
};
