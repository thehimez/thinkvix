export const noStore = { 'Cache-Control': 'no-store' };

export async function readSameOriginJson(request: Request, maxBodyBytes: number): Promise<{ data: unknown } | { status: number }> {
  if (!request.headers.get('content-type')?.startsWith('application/json')) return { status: 415 };
  const origin = request.headers.get('origin');
  if (origin) {
    const url = new URL(request.url);
    const host = request.headers.get('host');
    const scheme = request.headers.get('x-forwarded-proto') === 'https' ? 'https:' : url.protocol;
    if (origin !== url.origin && (!host || origin !== `${scheme}//${host}`)) return { status: 403 };
  }

  if (request.headers.get('sec-fetch-site') === 'cross-site') return { status: 403 };
  if (Number(request.headers.get('content-length')) > maxBodyBytes) return { status: 413 };
  const reader = request.body?.getReader();
  if (!reader) return { status: 400 };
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
        return { status: 413 };
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
  } catch {
    return { status: 400 };
  } finally {
    reader.releaseLock();
  }
  let data: unknown;
  try { data = JSON.parse(body); } catch { return { status: 400 }; }
  return { data };
}
