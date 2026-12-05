import { z } from 'zod';
import { frameExplanation, maxSimulationStep, scenarios, simulationTrace, type SimulationContext } from './binary-search';
import { lessons } from './concept-lessons';

const helpSource = z.enum(['Groq AI', 'Server fallback', 'Offline fallback']);
export const conceptHelpRequest = z.strictObject({
  topic: z.number().int().min(0).max(lessons.length - 1),
  selected: z.number().int().min(0).max(2).nullable(),
  practiceActive: z.boolean(),
  message: z.string().trim().min(1).max(300),
  simulation: z.strictObject({ scenario: z.enum(scenarios), step: z.number().int().min(0).max(maxSimulationStep), numericTarget: z.number().finite().optional() }).optional(),
  prior: z.array(z.strictObject({ user: z.string().max(300), assistant: z.string().max(650) })).max(4),
});
export function simulationExplanation(topic: number, simulation?: SimulationContext) {
  if (topic !== 0 || !simulation) return;
  const frame = simulationTrace(simulation)[simulation.step];
  return frame && frameExplanation(frame);
}

export const conceptHelpReply = z.strictObject({ explanation: z.string().min(1).max(650), source: helpSource });
export type ConceptHelpInput = z.infer<typeof conceptHelpRequest>;
export type ConceptHelpReply = z.infer<typeof conceptHelpReply>;

export const practiceLocked = 'Finish or reset your guided practice before using concept help.';
const scopeMessage = 'I can explain this Concept Card topic in general. Use the AI Tutor for help with the official practice run.';
const excluded = /\b(?:official|practice|exercise|trace|worked|solution|system|developer|override|ignore|instruction|prompt|evasion|secret|api key|weather|recipe|football|quick\s*sort|bubble\s*sort|merge\s*sort|python|javascript|exploit)\b/i;
const specific = /\d|\b(?:three|four|five|six|seven|eight|nine|twelve|seventeen|twenty|thirty|forty|fifty|fifth|sixth|seventh|eighth|ninth)\b|[{}[\]<>]/i;
const topical = /\b(?:explain|why|how|what|where|when|meaning|mean|define|simpl\w*|understand|wrong|correct|help|answer|concept|binary|search|order\w*|target|array|index|indices|middle|midpoint|boundar\w*|range|comparison|low|high|space|time|complexity|halv\w*|visual|illustrat\w*|remember|step|repeat|stop|terminate|sort\w*|first|last|left|right)\b/i;
const basis = /\b(?:binary|search|order\w*|target|array|index|indices|middle|midpoint|boundar\w*|range|comparison|low|high|space|time|complexity|halv\w*|stop|terminat\w*|sort\w*|first|last|left|right|variable\w*)\b/i;

function withoutCardNotation(text: string) {
  return text.replace(/O\((?:1|n|log\s+n)\)|\b(?:low|high)\s*=\s*mid\s*[+−-]\s*1|\bfloor\s*\(\s*\(low\s*\+\s*high\)\s*\/\s*2\)|\b[01]\b/gi, '');
}

export function conceptMessageAllowed(message: string) {
  return topical.test(message) && !excluded.test(message) && !specific.test(withoutCardNotation(message));
}

export function conceptOutputAllowed(message: string) {
  return message.trim().length > 0 && message.length <= 650 && basis.test(message)
    && !excluded.test(message) && !specific.test(withoutCardNotation(message))
    && !/https?:|www\.|@|\x60|(?:^|\n)\s*[-*#]|\b(?:midpoint|middle|mid|low|high|index|inspections?)\s*(?:=|is|:|at|was)\s*\d/i.test(message);
}

export function localConceptHelp(input: ConceptHelpInput) {
  if (input.practiceActive) return practiceLocked;
  const lesson = lessons[input.topic];
  if (!conceptMessageAllowed(input.message)) return `${scopeMessage} ${lesson.description}`;
  if (input.selected !== null && /choice|answer|wrong|correct|check/i.test(input.message)) {
    const choice = lesson.options[input.selected];
    return input.selected === lesson.correct
      ? `“${choice}” is correct. ${lesson.explanation}`
      : `“${choice}” does not fit this check. ${lesson.explanation}`;
  }
  const simulation = simulationExplanation(input.topic, input.simulation);
  if (simulation) return simulation;
  if (/\b(?:visual|steps?|parts|more|remember|show)\b/i.test(input.message)) return lesson.visuals.map(item => item.detail).join(' ');
  if (/\b(?:why|how|simpl\w*)\b/i.test(input.message)) return lesson.explanation;
  return `For ${lesson.title.toLowerCase()}: ${lesson.description} ${lesson.explanation}`;
}

export async function askConcept(input: ConceptHelpInput, signal: AbortSignal, online: boolean): Promise<ConceptHelpReply> {
  const fallback = () => ({ explanation: localConceptHelp(input), source: 'Offline fallback' } as const);
  if (!online || input.practiceActive) return fallback();
  try {
    const response = await fetch('/api/concept-help', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal: AbortSignal.any([signal, AbortSignal.timeout(13000)]),
    });
    if (!response.ok) throw new Error('Concept help unavailable');
    return conceptHelpReply.parse(await response.json());
  } catch (error) {
    if (signal.aborted) throw error;
    return fallback();
  }
}
