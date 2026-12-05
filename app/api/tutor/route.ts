import { intent, localAssessment } from '../../../lib/fallback';
import { groqAssessment } from '../../../lib/groq';
import { requestSchema, type TutorReply } from '../../../lib/validation';

export const runtime = 'nodejs';
export const maxDuration = 15;
const headers = { 'Cache-Control': 'no-store' };
const key = () => process.env.GROQ_API_KEY?.trim();
const invalid = (status = 400) => Response.json({ error: 'Invalid tutoring request' }, { status, headers });

export function GET() {
  return Response.json({ configured: Boolean(key()) }, { headers });
}

export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) return invalid(415);
  const origin = request.headers.get('origin');
  if (origin) {
    const url = new URL(request.url);
    const host = request.headers.get('host');
    const scheme = request.headers.get('x-forwarded-proto') === 'https' ? 'https:' : url.protocol;
    if (origin !== url.origin && (!host || origin !== `${scheme}//${host}`)) return invalid(403);
  }

  const body = await request.text().catch(() => '');
  if (body.length > 24000) return invalid(413);
  let data: unknown;
  try { data = JSON.parse(body); } catch { return invalid(); }
  const parsed = requestSchema.safeParse(data);
  if (!parsed.success || intent(parsed.data.attempt) === 'solution') return invalid();

  const input = parsed.data;
  const apiKey = key();
  let reply: TutorReply;
  try {
    if (!apiKey || intent(input.attempt) === 'redirect') throw new Error('Local assessment required');
    reply = { assessment: await groqAssessment(input, apiKey), source: 'Groq AI', configured: true };
  } catch {
    reply = { assessment: localAssessment(input), source: 'Server fallback', configured: Boolean(apiKey) };
  }
  return Response.json(reply, { headers });
}
