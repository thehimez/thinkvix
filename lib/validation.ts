import { z } from 'zod';

export const maxAttempt = 2000;
export const gaps = ['complete', 'linear', 'bounds', 'middle', 'updates', 'finish', 'trace', 'unclear', 'off-topic'] as const;
export const coaching = ['scope', 'initialize', 'calculate', 'compare', 'narrow', 'record', 'count'] as const;
export const assessmentSchema = z.strictObject({
  verdict: z.enum(['correct', 'partial', 'incorrect', 'clarify', 'redirect']),
  gap: z.enum(gaps),
  questionFocus: z.enum(coaching),
  nextFocus: z.enum(coaching),
});

export const requestSchema = z.strictObject({
  attempt: z.string().max(maxAttempt),
  prior: z.array(z.strictObject({
    learner: z.string().max(maxAttempt),
    tutor: z.string().max(1000),
  })).max(2),
  hints: z.number().int().min(0).max(2),
  clarified: z.boolean(),
}).refine(({ prior, hints, clarified }) =>
  hints + Number(clarified) <= prior.length && (!clarified || hints <= 1));

export const replySchema = z.strictObject({
  assessment: assessmentSchema,
  source: z.enum(['Groq AI', 'Server fallback', 'Offline fallback']),
  configured: z.boolean().nullable(),
});

export type Assessment = z.infer<typeof assessmentSchema>;
export type TutorRequest = z.infer<typeof requestSchema>;
export type TutorReply = z.infer<typeof replySchema>;
