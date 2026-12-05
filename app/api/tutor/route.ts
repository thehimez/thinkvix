import { intent, localAssessment } from '../../../lib/fallback';
import { groqAssessment } from '../../../lib/groq';
import { requestSchema, type TutorReply } from '../../../lib/validation';

export const runtime = 'nodejs';
export const maxDuration = 15;
const maxBodyBytes = 24000;
const maxConcurrentProviderCalls = 6;
let activeProviderCalls = 0;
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

  if (request.headers.get('sec-fetch-site') === 'cross-site') return invalid(403);
  if (Number(request.headers.get('content-length')) > maxBodyBytes) return invalid(413);
  const reader = request.body?.getReader();
  if (!reader) return invalid();
  const decoder = new TextDecoder();
  let body = '';
  let bytes = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBodyBytes) {
        await reader.cancel().catch(() => {});
        return invalid(413);
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
  } catch {
    return invalid();
  } finally {
    reader.releaseLock();
  }
  let data: unknown;
  try { data = JSON.parse(body); } catch { return invalid(); }
  const parsed = requestSchema.safeParse(data);
  if (!parsed.success || intent(parsed.data.attempt) === 'solution') return invalid();

  const input = parsed.data;
  const apiKey = key();
  const fallback = () => Response.json({
    assessment: localAssessment(input), source: 'Server fallback', configured: Boolean(apiKey),
  } satisfies TutorReply, { headers });
  if (!apiKey || intent(input.attempt) === 'redirect' || activeProviderCalls >= maxConcurrentProviderCalls) return fallback();

  activeProviderCalls++;
  try {
    const assessment = await groqAssessment(input, apiKey);
    return Response.json({ assessment, source: 'Groq AI', configured: true } satisfies TutorReply, { headers });
  } catch {
    return fallback();
  } finally {
    activeProviderCalls--;
  }
}
