import { limited, limits } from '@/lib/rateLimit';

const API_URL = process.env.WRAPPED_API_URL ?? 'http://localhost:8080';
const EVENTS = new Set(['card', 'image', 'x', 'discord', 'copy', 'adena', 'story']);

/** A button press from track(): its name is added to the day's count (api/stats.go). */
export async function POST(req: Request) {
  const tooMany = limited(req, limits.event);
  if (tooMany) return tooMany;
  const name = (await req.text()).slice(0, 32);
  if (!EVENTS.has(name)) return new Response(null, { status: 400 });
  if (process.env.WRAPPED_FIXTURES !== '1') {
    await fetch(`${API_URL}/internal/event`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }),
      signal: AbortSignal.timeout(2000),
    }).catch(() => {});
  }
  return new Response(null, { status: 204 });
}
