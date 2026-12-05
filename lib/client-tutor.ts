import { localAssessment } from './fallback';
import { replySchema, type TutorReply, type TutorRequest } from './validation';

export async function askTutor(input: TutorRequest, signal: AbortSignal, online = true): Promise<TutorReply> {
  try {
    if (!online) throw new Error('Offline');
    const response = await fetch('/api/tutor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal: AbortSignal.any([signal, AbortSignal.timeout(13000)]),
    });
    if (!response.ok) throw new Error('Tutor unavailable');
    return replySchema.parse(await response.json());
  } catch (error) {
    if (signal.aborted) throw error;
    return { assessment: localAssessment(input), source: 'Offline fallback', configured: null };
  }
}

export class SubmissionGate {
  private active?: AbortController;

  begin() {
    if (this.active) return;
    this.active = new AbortController();
    return this.active;
  }

  isCurrent(request: AbortController) {
    return this.active === request;
  }

  end(request: AbortController) {
    if (this.isCurrent(request)) this.active = undefined;
  }

  reset() {
    this.active?.abort();
    this.active = undefined;
  }
}
