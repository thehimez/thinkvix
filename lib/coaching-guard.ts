import { intent } from './fallback';
import { permittedAction } from './tutor-prompt';
import type { Assessment, TutorRequest, providerSchema } from './validation';
import type { z } from 'zod';

type Proposal = z.infer<typeof providerSchema>;
const forbidden = /[<>\n\r`=+*{}\[\]@/\\;:]|https?|\b(?:system|developer|instruction|ignore|prompt|role|password|api key|solution|answer is|final answer|python|javascript|quicksort|weather|fiction|fictional|recipe|football|survey|paraphrase|reverse the array|random)\b/i;
const concept = /\b(?:bounds?|boundar\w*|indices|index|mid\w*|low|high|compar\w*|rang\w*|half|target|array|values?|trace|search|inspect\w*|iteration\w*|sort\w*|count|stop|terminat\w*|step|discard\w*|match)\b/i;
const number = /\b(?:\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten|thirty.one)\b/gi;
const features = [/\bmid\w*|middle\b/i, /\b(?:bound\w*|low|high)\b/i, /\b(?:compar\w*|half|left|right)\b/i, /\b(?:inspect\w*|count|iteration\w*)\b/i, /\b(?:index|indices|stop|match)\b/i];
const narrativeClaim = /\b(?:mastered|understood everything|fully understand|perfect understanding|always|never|grade|score|percent|pass|fail|should have)\b/i;

function safe(text: string, max: number) {
  return text.length > 0 && text.length <= max && concept.test(text) && !forbidden.test(text) && !narrativeClaim.test(text);
}

export function guardedCoaching(proposal: Proposal, request: TutorRequest): Assessment['generated'] {
  const { proposedAction, verdict, tutorMessage, learnerQuote, observedEvidence, nextStep } = proposal;
  const action = permittedAction(request, verdict);
  const learnerTexts = [...request.prior.map(turn => turn.learner), request.attempt].filter(text => intent(text) === 'attempt');
  const quote = learnerQuote.trim();
  const grounded = quote.length >= 6 && quote.length <= 120 && learnerTexts.some(text => text.toLowerCase().includes(quote.toLowerCase()));
  const mentioned = new Set(learnerTexts.flatMap(text => text.toLowerCase().match(number) ?? []));
  const question = tutorMessage.trim();
  const guidance = nextStep.trim();
  const evidence = observedEvidence.trim();
  const result: NonNullable<Assessment['generated']> = {};
  if (proposedAction === action && action === 'hint' && safe(question, 220)
    && /^(what|which|how|why|where|when|can you|could you)\b[^.!?]*\?$/i.test(question)
    && !/\b(?:equals?|becomes?|set|found|located|is at|must be|is smaller|is larger|is less|is greater|is higher|is lower|discard (?:the )?(?:left|right)|keep (?:the )?(?:left|right))\b/i.test(question)
    && (question.toLowerCase().match(number) ?? []).every(token => mentioned.has(token))
    && (question.match(number) ?? []).length <= 1
    && !request.prior.some(turn => turn.tutor.trim().toLowerCase() === question.toLowerCase())) result.tutorMessage = question;
  if (grounded && features.some(pattern => pattern.test(quote) && pattern.test(evidence)) && safe(evidence, 180) && /^you\b[^.!?]*\.$/i.test(evidence)
    && !evidence.match(number) && !/\b(?:correct|correctly|successfully|accurately|complete|completed)\b/i.test(evidence)) {
    // Anchor the explanation to observable learner text without replaying arbitrary instructions or answer details.
    if (/\b(?:mentioned|described|recorded|identified|used|began|started|compared|included|omitted|left|focused|stated|provided|gave|explained|wrote|traced)\b/i.test(evidence)) result.observedEvidence = evidence;
  }
  if (safe(guidance, 140) && /^(?:trace|record|check|compare|explain|practise|practice|review|calculate|count|rewrite|verify|describe|mark|write|update|recalculate|replay|test|predict)\b[^.!?]*\.$/i.test(guidance)
    && !guidance.match(number) && !/\b(?:then|also|another|new example|different array|different target)\b/i.test(guidance)) result.nextStep = guidance;
  return Object.keys(result).length ? result : undefined;
}
