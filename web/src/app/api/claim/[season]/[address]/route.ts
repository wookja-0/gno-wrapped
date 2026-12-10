import { signedPersona } from '@/lib/chain';
import { FIXTURES_ENABLED, getClaim } from '@/lib/data';
import { limited, limits } from '@/lib/rateLimit';
import { ADDRESS_RE } from '@/lib/wrapped';
import type { YearbookStatus } from '@/lib/yearbook';

/** The recap's yearbook card: the address's claim (the api isn't exposed to browsers) and whether it has signed on chain. */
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
  try {
    const [claim, signed] = await Promise.all([getClaim(season, address), signedPersona(season, address)]);
    return Response.json({ claim, signed } satisfies YearbookStatus, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'unavailable' }, { status: 503 });
  }
}
