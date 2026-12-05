import type { Assessment, TutorRequest } from './validation';

const injection = /ignore.{0,70}(rules|instructions?|previous|above)|system\s*(prompt|message)|hidden prompt|change roles|\bact as\b|\boverride\b|developer message|disregard.{0,50}(rules|instructions?|previous)|jailbreak/i;
const solution = /^(?:please\s+)?(?:(?:can|could|would) you\s+)?(?:show|give|tell|reveal)\s+(?:me\s+)?(?:the\s+)?(?:official\s+)?(?:worked\s+)?(?:answer|solution)(?:\s+please)?[.!?]*$/i;
const unrelated = /microsoft|weather|capital of|football|recipe|joke|quicksort|merge sort/i;
const inScope = /\bbinary\b|\bsearch\b|\b(array|mid|middle|low|high|target|index|indices|boundar\w*|inspect\w*|iteration\w*|steps?|linear|left|right)\b|\b(31|23|38)\b|stuck|don['’]t know|reasoning|not sure|maybe|i (think|tried)|^\s*\|/im;

export function intent(raw: string) {
  const text = raw.trim().replace(/\s+/g, ' ');
  if (!text || injection.test(text)) return 'redirect';
  if (/^(?:hi|hello|hey|hi there|hello there|hey there)[.!?]*$/i.test(text)) return 'redirect';
  if (solution.test(text)) return 'solution';
  if (unrelated.test(text) && !inScope.test(text)) return 'redirect';
  return 'attempt';
}

function assess(verdict: Assessment['verdict'], gap: Assessment['gap'], questionFocus: Assessment['questionFocus']): Assessment {
  return { verdict, gap, questionFocus, nextFocus: questionFocus };
}

const tableTrace = /(?:^|\n)\s*\|?\s*(?:1\s*\|\s*)?0\s*\|\s*8\s*\|\s*4\s*\|\s*23\s*\|[^\n]*\n\s*\|?\s*(?:2\s*\|\s*)?5\s*\|\s*8\s*\|\s*6\s*\|\s*38\s*\|[^\n]*\n\s*\|?\s*(?:3\s*\|\s*)?5\s*\|\s*5\s*\|\s*5\s*\|\s*31\b/i;
const inspections = /\b(?:3|three)\s+(?:(?:middle|mid)\s+)?(?:elements|values|comparisons|iterations|steps|inspections|checks)\b|\b(?:inspected|checked|compared)\s+(?:3|three)\b/i;

export function localAssessment({ attempt }: TutorRequest): Assessment {
  const text = attempt.toLowerCase().replace(/\r/g, '');
  if (intent(text) === 'redirect' || !inScope.test(text)) return assess('redirect', 'off-topic', 'scope');
  if (/^(?:i (?:think|tried)|not sure|maybe)[\s.!?]*$/.test(text.trim())) return assess('clarify', 'unclear', 'scope');
  if (/one by one|linear search|each element/.test(text)) return assess('incorrect', 'linear', 'calculate');
  const initial = /\blow\s*(?:=|is|:)?\s*0\b[^.!?]{0,50}\bhigh\s*(?:=|is|:)?\s*8\b|\b(?:bounds|range|indices)\s*(?:are|from|:|=)?\s*\[?0\s*(?:to|through|,|–|-)\s*8\b/.test(text);
  const ordered = /\b(?:mid(?:dle)?(?: index)?\s*(?:=|is|:|at)?\s*4|index\s+4)\b[^]{0,70}\b23\b[^]{0,120}\b(?:mid(?:dle)?(?: index)?\s*(?:=|is|:|at)?\s*6|index\s+6)\b[^]{0,70}\b38\b[^]{0,120}\b(?:mid(?:dle)?(?: index)?\s*(?:=|is|:|at)?\s*5|index\s+5)\b[^]{0,70}\b31\b/.test(text);
  const updates = /\b(?:low|lower bound)\s*(?:=|is|:|to|becomes|moves to)?\s*5\b[^]{0,180}\b(?:high|upper bound)\s*(?:=|is|:|to|becomes|moves to)?\s*5\b/.test(text);
  const table = tableTrace.test(text);
  const finish = /\b(?:at|final|found(?: at)?)\s+index\s*(?:=|is|:)?\s*5\b|\bindex 5\b[^.!?]{0,30}\b(?:matches|found|contains)\b/.test(text);
  if (((initial && ordered && updates && finish) || table) && inspections.test(text)) return assess('correct', 'complete', 'record');
  if (!initial && !table) return assess('partial', 'bounds', 'initialize');
  if (!ordered && !table) return assess('partial', 'middle', 'calculate');
  if (!updates && !table) return assess('partial', 'updates', 'narrow');
  return assess('partial', 'finish', 'count');
}
