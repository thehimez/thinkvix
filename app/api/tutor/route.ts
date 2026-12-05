import { noStore, readSameOriginJson } from '../../../lib/server-json';
import { intent, localAssessment } from '../../../lib/fallback';
import { groqAssessment } from '../../../lib/groq';
import { requestSchema, type TutorReply } from '../../../lib/validation';

export const runtime = 'nodejs';
export const maxDuration = 15;
const maxBodyBytes = 24000;
const maxConcurrentProviderCalls = 6;
let activeProviderCalls = 0;
const headers = noStore;
const key = () => process.env.GROQ_API_KEY?.trim();
const invalid = (status = 400) => Response.json({ error: 'Invalid tutoring request' }, { status, headers });

export function GET() {
  return Response.json({ configured: Boolean(key()) }, { headers });
}

export async function POST(request: Request) {
  const body = await readSameOriginJson(request, maxBodyBytes);
  if ('status' in body) return invalid(body.status);
  const parsed = requestSchema.safeParse(body.data);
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
