import { intent, localAssessment } from './fallback';
import type { Assessment, TutorReply, TutorRequest } from './validation';

export const maxTurns = 3;

export type Turn = { learner: string; tutor: string; tag: string; kind: NonNullable<TutorRequest['prior'][number]['kind']>; gap?: Assessment['gap']; source?: TutorReply['source'] };
type Summary = {
  label: 'Demonstrated Understanding' | 'Developing' | 'Getting Started';
  evidence: string;
  recommendation: string;
  reveal: boolean;
};

export type Run = {
  turns: Turn[];
  hints: number;
  clarified: boolean;
  summary?: Summary;
  assessment?: Assessment;
};

export const newRun = (): Run => ({ turns: [], hints: 0, clarified: false });
export const hintLimit = (run: Run) => run.clarified ? 1 : 2;

const questions: Record<Assessment['questionFocus'], [string, string]> = {
  scope: ['Which part of your reasoning have you completed so far?', 'Can you describe the comparison and how it changes the remaining range?'],
  initialize: [' Which indices mark the ends of the sorted array?', 'Use the first and last indices as boundaries, then calculate the floor of their average.'],
  calculate: ['How can you use both current boundaries to choose the middle?', 'Calculate the floor of the average of the boundaries, then compare the middle value with the target.'],
  compare: ['How does comparing the middle value with the target help you choose a half?', 'Use the ordering to discard the half that cannot contain the target, including the inspected element.'],
  narrow: ['Which boundary should change after your comparison?', 'Move the appropriate boundary one index past the inspected middle, then calculate a new middle.'],
  record: ['What would you record for each iteration?', 'Make a row for low, high, mid, the middle value, and the boundary change after each inspection.'],
  terminate: ['What tells you that the current comparison should end the search?', 'Stop when the middle value matches or when low exceeds high. Which condition applies?'],
  count: ['How many times did you inspect a middle value?', 'Count each middle element you compared, including the final match.'],
};

const evidence: Record<Assessment['gap'], string> = {
  complete: 'Your trace included the initial bounds, middle indices and values, boundary updates, final index, and inspection count.',
  linear: 'Your attempt checked elements in sequence instead of narrowing the sorted range after each comparison.',
  bounds: 'Your attempt did not establish both initial search boundaries.',
  middle: 'Your attempt did not establish the complete sequence of middle indices and values.',
  updates: 'Your attempt did not establish how both search boundaries changed.',
  direction: 'Your attempt chose a direction inconsistent with the comparison.',
  termination: 'Your attempt did not establish the correct stopping condition or final index.',
  count: 'Your inspection count did not match the middle elements checked.',

  finish: 'Your attempt did not establish both the final index and the inspection count.',
  trace: 'Your attempt did not establish the complete search trace.',
  unclear: 'Your message did not yet show a trace to assess.',
  'off-topic': 'The last message did not provide reasoning for this practice problem.',
};

const next: Record<Assessment['nextFocus'], string> = {
  scope: 'Replay the worked solution and write down the boundaries at each iteration.',
  initialize: 'Mark the first and last valid indices in the practice array before calculating the middle.',
  calculate: 'Recalculate the middle index from the current boundaries at each iteration.',
  compare: 'Explain which half can be discarded after each comparison in this trace.',
  narrow: 'Replay the trace and record which boundary moves after each comparison.',
  record: 'Rewrite this trace as a table with one row per middle-element inspection.',
  terminate: 'Explain how the loop would stop if the target were absent.',
  count: 'Count the middle-element inspections in the walkthrough, including the match.',
};

export function requestFor(run: Run, attempt: string): TutorRequest {
  return {
    attempt,
    prior: run.turns.map(({ learner, tutor, kind, gap }) => ({ learner, tutor, kind, gap })),
    hints: run.hints,
    clarified: run.clarified,
  };
}

function finish(assessment: Assessment | undefined, hints: number, correct: boolean, explicit = false): Summary {
  return {
    label: correct ? (hints ? 'Developing' : 'Demonstrated Understanding') : 'Getting Started',
    evidence: assessment ? assessment.generated?.observedEvidence ?? evidence[assessment.gap] : explicit
      ? 'You chose to view the worked solution before showing a complete trace.'
      : 'The run ended without a complete trace.',
    recommendation: assessment?.generated?.nextStep ?? next[correct ? 'terminate' : assessment?.nextFocus ?? 'scope'],
    reveal: !correct,
  };
}

export function advance(run: Run, learner: string, reply?: TutorReply, show = false): Run {
  if (run.summary || run.turns.length >= maxTurns) return run;
  const mode = show ? 'solution' : intent(learner);
  const assessment = reply?.assessment ?? localAssessment(requestFor(run, learner));
  const last = run.turns.length + 1 === maxTurns;
  const turn: Turn = { learner, source: reply?.source, tag: '', tutor: '', kind: 'retry' };
  const result: Run = { ...run, turns: [...run.turns, turn] };
  const previous = run.assessment;

  if (mode === 'solution') {
    turn.kind = 'reveal';
    turn.tag = 'Worked solution';
    turn.tutor = 'Follow how each comparison narrows the remaining range.';
    result.summary = finish(previous, run.hints, false, true);
    return result;
  }

  const verdict = mode === 'redirect' ? 'redirect' : assessment.verdict;
  if (verdict !== 'redirect' && verdict !== 'clarify') turn.gap = assessment.gap;
  const latest = verdict === 'redirect' || verdict === 'clarify' ? previous : assessment;
  result.assessment = latest;
  if (verdict === 'redirect') {
    turn.kind = 'redirect';
    turn.tag = 'Redirect';
    turn.tutor = 'Please share your reasoning for this Binary Search problem or use Show solution.';
  } else if (verdict === 'correct') {
    turn.kind = 'finish';
    turn.tag = 'Run complete';
    turn.tutor = 'Your trace includes the expected steps.';
    result.summary = finish(assessment, run.hints, true);
    return result;
  } else if (last) {
    turn.kind = 'reveal';
    turn.tag = 'Worked solution';
    turn.tutor = 'Follow the search range in the worked solution below.';
  } else if (verdict === 'clarify' && run.turns.length === 0) {
    result.clarified = true;
    turn.kind = 'clarify';
    turn.tag = 'Clarification';
    turn.tutor = questions.scope[0];
  } else if (run.hints < hintLimit(run)) {
    result.hints++;
    turn.kind = 'hint';
    turn.tag = 'Hint ' + result.hints;
    const focus = assessment.questionFocus === 'scope' ? 'record' : assessment.questionFocus;
    const generated = assessment.generated?.tutorMessage;
    const firstHint = run.turns.find(item => item.kind === 'hint');
    const priorText = firstHint?.tutor.trim().toLowerCase();
    const template = questions[focus][result.hints - 1].trim();
    turn.tutor = generated && generated.trim().toLowerCase() !== priorText ? generated : template;
    if (turn.tutor.toLowerCase() === priorText) turn.tutor = questions.record[1];
  } else {
    turn.tag = 'Try again';
    turn.tutor = 'Submit your revised reasoning when you’re ready.';
  }

  if (last) result.summary = finish(latest, run.hints, false);
  return result;
}
