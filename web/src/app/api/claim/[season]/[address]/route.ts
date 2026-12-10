import { signedPersona } from '@/lib/chain';
import { FIXTURES_ENABLED, getClaim } from '@/lib/data';
import { limited, limits } from '@/lib/rateLimit';
import { ADDRESS_RE } from '@/lib/wrapped';
import type { YearbookStatus } from '@/lib/yearbook';

/** The recap's yearbook card: the address's claim (the api isn't exposed to browsers) and whether it has signed on chain
 *  (`chain: 'down'` when that can't be read). */
export async function GET(req: Request, { params }: RouteContext<'/api/claim/[season]/[address]'>) {
  const tooMany = limited(req, limits.claim);
  if (tooMany) return tooMany;
  const { season, address: raw } = await params;
  const address = raw.toLowerCase();
  if (!/^s\d+$/.test(season) || !ADDRESS_RE.test(address)) {
    return Response.json({ error: 'invalid season or address' }, { status: 400 });
  }
  // Fixture mode (dev, e2e) never reaches the chain: no card unless a test stubs this route.
  if (FIXTURES_ENABLED) return Response.json({ claim: null, signed: null } satisfies YearbookStatus);
  // Our api is needed for the card; the chain isn't: when Onyx doesn't answer, the card still shows,
  // says so and holds signing until it does.
  const [claim, signed] = await Promise.allSettled([getClaim(season, address), signedPersona(season, address)]);
  if (claim.status === 'rejected') return Response.json({ error: 'unavailable' }, { status: 503 });
  const body: YearbookStatus = signed.status === 'fulfilled'
    ? { claim: claim.value, signed: signed.value }
    : { claim: claim.value, signed: null, chain: 'down' };
  return Response.json(body, { headers: { 'Cache-Control': 'no-store' } });
}
