import { signedPersona } from '@/lib/chain';
import { FIXTURES_ENABLED } from '@/lib/data';
import { limited, limits } from '@/lib/rateLimit';
import { ADDRESS_RE } from '@/lib/wrapped';
import { DEMO_SEASON } from '@/lib/yearbook';

/** Whether an address has signed the yearbook's demo season, read off the realm (PersonaOf). */
export async function GET(req: Request, { params }: RouteContext<'/api/yearbook/demo/[address]'>) {
  const tooMany = limited(req, limits.claim);
  if (tooMany) return tooMany;
  const address = (await params).address.toLowerCase();
  if (!ADDRESS_RE.test(address)) return Response.json({ error: 'invalid address' }, { status: 400 });
  // Fixture mode (dev, e2e) never reaches the chain: tests stub this route.
  if (FIXTURES_ENABLED) return Response.json({ signed: null });
  try {
    return Response.json({ signed: await signedPersona(DEMO_SEASON, address) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'unavailable' }, { status: 503 });
  }
}
