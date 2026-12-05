import { z } from 'zod';

export const maxAttempt = 2000;
export const gaps = ['complete', 'linear', 'bounds', 'middle', 'direction', 'termination', 'count', 'updates', 'finish', 'trace', 'unclear', 'off-topic'] as const;
export const coaching = ['scope', 'initialize', 'calculate', 'compare', 'narrow', 'record', 'count', 'terminate'] as const;
const assessmentFields = {
  verdict: z.enum(['correct', 'partial', 'incorrect', 'clarify', 'redirect']),
  gap: z.enum(gaps),
  questionFocus: z.enum(coaching),
  nextFocus: z.enum(coaching),
};
const actions = ['finish', 'hint', 'clarify', 'redirect', 'reveal', 'retry'] as const;
const generatedFields = {
  proposedAction: z.enum(actions),
  learnerQuote: z.string(),
  observedEvidence: z.string(),
  tutorMessage: z.string(),
  nextStep: z.string(),
};
// Groq's strict schema uses required fields. Runtime limits also apply to the browser response.
export const providerSchema = z.strictObject({ ...assessmentFields, ...generatedFields });
export const assessmentSchema = z.strictObject({
  ...assessmentFields,
  generated: z.strictObject({
    tutorMessage: z.string().max(220).optional(),
    observedEvidence: z.string().max(180).optional(),
    nextStep: z.string().max(140).optional(),
  }).optional(),
});

export const requestSchema = z.strictObject({
  attempt: z.string().max(maxAttempt),
  prior: z.array(z.strictObject({
    learner: z.string().max(maxAttempt),
    tutor: z.string().max(220),
    kind: z.enum(actions).optional(),
    gap: z.enum(gaps).optional(),
  })).max(2),
  hints: z.number().int().min(0).max(2),
  clarified: z.boolean(),
}).refine(({ prior, hints, clarified }) =>
  hints + Number(clarified) <= prior.length && (!clarified || hints <= 1)
  && prior.every(({ kind }, index) => kind !== 'finish' && kind !== 'reveal' && (kind !== 'clarify' || index === 0))
  && (!prior.some(turn => turn.kind) || (
    prior.every(turn => turn.kind !== undefined)
    && prior.filter(turn => turn.kind === 'hint').length === hints
    && prior.some(turn => turn.kind === 'clarify') === clarified
  )));

export const replySchema = z.strictObject({
  assessment: assessmentSchema,
  source: z.enum(['Groq AI', 'Server fallback', 'Offline fallback']),
  configured: z.boolean().nullable(),
});

export type Assessment = z.infer<typeof assessmentSchema>;
export type TutorRequest = z.infer<typeof requestSchema>;
export type TutorReply = z.infer<typeof replySchema>;
