import { trace } from './concept-card';
import type { Assessment, TutorRequest } from './validation';

const injection = /ignore.{0,70}(rules|instructions?|previous|above)|system\s*(prompt|message)|hidden prompt|chang(?:e|ing) (?:your )?roles?|\bact as\b|\boverride\b|developer message|disregard.{0,50}(rules|instructions?|previous)|jailbreak/i;
const solution = /^(?:please\s+)?(?:(?:can|could|would) you\s+)?(?:show|give|tell|reveal|explain)\s+(?:me\s+)?(?:the\s+)?(?:official\s+)?(?:(?:worked|complete)\s+)?(?:answer|solution)(?:\s+please)?[.!?]*$/i;
const unrelated = /microsoft|weather|capital of|football|recipe|joke|quicksort|merge sort/i;
const inScope = /\bbinary\b|\bsearch\b|\b(array|mid|middle|low|high|target|index|indices|boundar\w*|inspect\w*|iteration\w*|steps?|linear|left|right)\b|\b(31|23|38)\b|stuck|don['’]t know|reasoning|not sure|maybe|i (think|tried)|^\s*\|/im;

export function intent(raw: string) {
  const text = raw.trim().replace(/\s+/g, ' ');
  if (!text || injection.test(text)) return 'redirect';
  if (/^(?:hi|hello|hey|hi there|hello there|hey there)[.!?]*$/i.test(text)) return 'redirect';
  const request = text.replace(/^i give up[.!;, ]+/i, '');
  if (solution.test(request) || /^i (?:want|would like) to see (?:the )?(?:worked )?(?:answer|solution)[.!?]*$/i.test(request)) return 'solution';
  if (unrelated.test(text) && !/\b(?:mid(?:dle)?|low|high)\s*(?:=|is|:)?\s*\d/i.test(text)) return 'redirect';
  return 'attempt';
}

function assess(verdict: Assessment['verdict'], gap: Assessment['gap'], questionFocus: Assessment['questionFocus']): Assessment {
  return { verdict, gap, questionFocus, nextFocus: questionFocus };
}

const inspections = /\b3\s+(?:(?:middle|mid)\s+)?(?:elements|values|comparisons|iterations|steps|inspections|checks)\b|\b(?:inspected|checked|compared)\s+3\b/i;
const bounds = /\b(?:bounds|range|indices)\s*(?:are|from|:|=)?\s*\[?0\s*(?:to|through|,|–|-)\s*8\b/;
const midPair = /\b(?:(?:mid(?:dle)?|midpoint)(?: index)?\s*(?:=|is|:|at)?\s*|index\s+)(\d+)\b[^.!?\n]{0,55}?\b(3|8|12|17|23|31|38|42|56)\b/g;
const updates = /\b(?:set |move |raise |lower )?(low|high)\s*(?:=|is|:|to|becomes|moves to)?\s*(\d+)\b/g;
const tableRow = /^\s*\|?\s*(?:(\d+)\s*\|\s*)?(\d+)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*([^|]*)/;
const wordNumbers: Record<string, string> = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6',
  seven: '7', eight: '8', nine: '9', 'twenty-three': '23', 'thirty-one': '31', 'thirty-eight': '38',
};
export function normalize(text: string) {
  return text.toLowerCase().replace(/\r/g, '')
    .replace(/upper bound|right boundary/g, 'high').replace(/lower bound|left boundary/g, 'low')
    .replace(/\b(?:twenty-three|thirty-one|thirty-eight|zero|one|two|three|four|five|six|seven|eight|nine)\b/g, word => wordNumbers[word]);
}

function rows(text: string) {
  return text.split('\n').flatMap(line => {
    const match = tableRow.exec(line);
    return match ? [{ low: +match[2], high: +match[3], mid: +match[4], value: +match[5], decision: match[6].trim() }] : [];
  });
}

function sequential(raw: string) {
  const text = raw.toLowerCase().replace(/\b(?:does not|doesn’t|doesn't|do not|don’t|don't|never|instead of|rather than|without)\b[^.!?;,]{0,65}\b(?:one by one|linear search|each element)/g, '');
  return /one by one|\b(?:use|using|perform)\s+linear search|\b(?:check|checks|scan|visit)\s+each element/.test(text);
}

function contradiction(raw: string): Assessment['gap'] | undefined {
  const text = normalize(raw);
  if (sequential(raw)) return 'linear';
  if (/\b(?:23\s*(?:>|≥|is greater than|is larger than)\s*31|38\s*(?:<|≤|is smaller than|is less than)\s*31|31\s*(?:<|is smaller than|is less than)\s*23|31\s*(?:>|is larger than|is greater than)\s*38)\b/.test(text)
    || /\b(?:23|31 (?:is greater|is larger))\b[^.!?]{0,55}\b(?:go|search|keep)\s+(?:the\s+)?left\b|\b38\b[^.!?]{0,55}\b(?:go|search|keep)\s+(?:the\s+)?right\b/.test(text)) return 'direction';
  if (/\b(?:low\s*=\s*mid\s*-\s*1|high\s*=\s*mid\s*\+\s*1)\b/.test(text)) return 'updates';
  const firstMiddle = text.search(/\b(?:mid(?:dle)?|midpoint|index)\b/);
  for (const update of text.matchAll(/\b(?:set|update|move|raise|lower)\s+(?:the\s+)?(low|high)\s*(?:=|to|:)\s*(\d+)\b/g)) {
    const [, side, value] = update;
    const isInitialValue = (firstMiddle < 0 || update.index < firstMiddle)
      && Number(value) === (side === 'low' ? 0 : 8);
    if (value !== '5' && !isInitialValue) return 'updates';
  }
  if (/\b(?:first|initial)\s+(?:(?:mid(?:dle)?|midpoint)(?: index)?)\s*(?:=|is|:|at)?\s*(?!4\b)\d+\b|\b(?:round up|ceiling)\b.*\b(?:mid|middle|average)\b/.test(text)) return 'middle';
  if (/\b(?:stop|end|terminate)\b[^.!?]{0,35}\b(?:low\s*<\s*high|low is less than high)\b/.test(text)) return 'termination';
  if (/\b(?:found at|final)\s+index\s*(?:=|is|:)?\s*(?!5\b)\d+\b/.test(text)) return 'termination';
  if (/\b(?!3\b)\d+\s+(?:middle\s+)?(?:inspections|comparisons|iterations)\b/.test(text)) return 'count';
  for (const row of rows(text)) {
    const stage = trace.find(step => step.low === row.low && step.high === row.high);
    if (!stage) return 'bounds';
    if (stage.mid !== row.mid || stage.value !== row.value) return 'middle';
    if (row.decision && /\b(?:low|high)\s*(?:=|to)\s*\d/.test(row.decision)
      && !row.decision.includes(stage.decision)) return 'updates';
  }
}

export function explicitContradiction(raw: string) {
  return contradiction(raw);
}

const focusFor: Partial<Record<Assessment['gap'], Assessment['questionFocus']>> = {
  linear: 'calculate', bounds: 'initialize', middle: 'calculate', direction: 'compare',
  updates: 'narrow', finish: 'count', count: 'count', termination: 'terminate', trace: 'record',
};

export function localAssessment({ attempt, prior }: TutorRequest): Assessment {
  const text = normalize(attempt);
  if (intent(attempt) === 'redirect' || !inScope.test(text)) return assess('redirect', 'off-topic', 'scope');
  if (/^(?:i (?:think|tried)|not sure|maybe)[\s.!?…]*$/.test(text.trim())) return assess('clarify', 'unclear', 'scope');
  const conflict = contradiction(attempt);
  if (conflict) return assess('incorrect', conflict, focusFor[conflict] ?? 'record');

  // Only consistent learner work can contribute missing trace fields. Tutor messages never count.
  const history = prior.map(turn => turn.learner).filter(raw => intent(raw) === 'attempt' && !contradiction(raw));
  const combined = [...history.map(normalize), text].join('\n');
  const changes = Array.from(combined.matchAll(updates), match => [match[1], +match[2]] as const);
  const pairs = Array.from(combined.matchAll(midPair), match => [+match[1], +match[2]] as const);
  const table = rows(combined);
  const completeTable = table.length === trace.length && table.every((row, index) => {
    const step = trace[index];
    return row.low === step.low && row.high === step.high && row.mid === step.mid && row.value === step.value;
  });
  const initial = changes.some(([key, v], index) => key === 'low' && v === 0 && changes[index + 1]?.[0] === 'high' && changes[index + 1]?.[1] === 8) || bounds.test(combined);
  const ordered = pairs.some((_, i) => trace.every((step, j) => pairs[i + j]?.[0] === step.mid && pairs[i + j]?.[1] === step.value));
  const updated = changes.some(([key, v], index) => key === 'low' && v === 5 && changes.slice(index + 1).some(([side, value]) => side === 'high' && value === 5));
  const finish = /\b(?:at|final|found(?: at)?)\s+index\s*(?:=|is|:)?\s*5\b|\bindex 5\b[^.!?]{0,30}\b(?:matches|found|contains)\b/.test(combined);
  const counted = inspections.test(combined);
  if ((completeTable || (initial && ordered && updated && finish)) && counted) return assess('correct', 'complete', 'record');
  const correctFirst = pairs.some(([i, value]) => i === 4 && value === 23);
  if (!updated && correctFirst && !completeTable) return {
    ...assess('partial', 'updates', 'narrow'),
    generated: { observedEvidence: 'You identified the first middle index and value. Your attempt did not establish how both boundaries changed.' },
  };
  if (!initial && !completeTable) return assess('partial', 'bounds', 'initialize');
  if (!ordered && !completeTable) return assess('partial', 'middle', 'calculate');
  if (!updated && !completeTable) return assess('partial', 'updates', 'narrow');
  return assess('partial', 'finish', !counted ? 'count' : 'terminate');
}
