import Groq from 'groq-sdk';
import { z } from 'zod';
import { explicitContradiction, intent, normalize } from './fallback';
import { guardedCoaching } from './coaching-guard';
import { tutorPrompt } from './tutor-prompt';
import { providerSchema, type TutorRequest } from './validation';

export async function groqStructured<T extends z.ZodType>(key: string, name: string, contract: T, prompt: string, input: unknown, maxTokens = 1800) {
  const client = new Groq({ apiKey: key, timeout: 9000, maxRetries: 0 });
  const schema = z.toJSONSchema(contract);
  delete schema.$schema;
  const response = await client.chat.completions.create({
    model: process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-20b',
    messages: [
      { role: 'system', content: prompt },
      { role: 'user', content: JSON.stringify(input) },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: { name, strict: true, schema },
    },
    max_completion_tokens: maxTokens,
    reasoning_effort: 'low',
  });
  const choice = response.choices[0];
  if (choice?.finish_reason !== 'stop' || !choice.message.content) throw new Error('Incomplete assessment');
  return contract.parse(JSON.parse(choice.message.content));
}


export async function groqAssessment(request: TutorRequest, key: string) {
  const proposal = await groqStructured(key, 'tutor_assessment', providerSchema, tutorPrompt(request), request);
  const { verdict, gap, questionFocus, nextFocus } = proposal;
  const learnerQuote = proposal.learnerQuote.trim().slice(0, 120);
  // A too-long text field is omitted by the coaching guard without discarding a valid assessment.
  const assessment = { verdict, gap, questionFocus, nextFocus };
  const learnerText = [...request.prior.map(turn => turn.learner), request.attempt].filter(text => intent(text) === 'attempt');
  const traceText = normalize(learnerText.join(' '));
  if (verdict === 'correct' && (explicitContradiction(request.attempt)
    || ![23, 38, 31].every(value => new RegExp(`\\b${value}\\b`).test(traceText))
    || learnerQuote.trim().length < 6 || !learnerText.some(text => text.includes(learnerQuote.trim()))
    || !learnerText.join(' ').match(/\b(?:mid\w*|middle|pivot|center|centre|inspect\w*|index|indices)\b|\|/i))) {
    throw new Error('Unsupported correct assessment');
  }
  if ((assessment.verdict === 'correct') !== (assessment.gap === 'complete')
    || (assessment.verdict === 'clarify') !== (assessment.gap === 'unclear')
    || (assessment.verdict === 'redirect') !== (assessment.gap === 'off-topic')
    || (assessment.verdict === 'clarify' && /\b(?:(?:mid(?:dle)?|midpoint)(?: index| value)?|low|high|(?:lower|upper) bound)\s*(?:=|is|:|at|gives|was)?\s*\d+\b/i.test(request.attempt))) {
    throw new Error('Inconsistent assessment');
  }
  const generated = guardedCoaching({ ...proposal, learnerQuote }, request);
  return generated ? { ...assessment, generated } : assessment;
}
