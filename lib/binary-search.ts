export type SearchFrame = {
  low: number;
  high: number;
  mid: number | null;
  comparisons: number;
  outcome: 'ready' | 'left' | 'right' | 'found' | 'absent';
};

export function binarySearchTrace<T>(items: readonly T[], compareToTarget: (item: T) => number): SearchFrame[] {
  let low = 0;
  let high = items.length - 1;
  let comparisons = 0;
  const frames: SearchFrame[] = [{ low, high, mid: null, comparisons, outcome: 'ready' }];

  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2);
    const order = compareToTarget(items[mid]);
    comparisons++;
    const outcome = order === 0 ? 'found' : order > 0 ? 'left' : 'right';
    frames.push({ low, high, mid, comparisons, outcome });
    if (outcome === 'found') return frames;
    if (outcome === 'left') high = mid - 1;
    else low = mid + 1;
  }
  frames.push({ low, high, mid: null, comparisons, outcome: 'absent' });
  return frames;
}

export const positions = [0, 1, 2, 3, 4, 5, 6] as const;
export const scenarios = ['present', 'absent'] as const;
export type SearchScenario = typeof scenarios[number];
export type SimulationContext = { scenario: SearchScenario; step: number; numericTarget?: number };
export const sandboxValues = [-8, -3, 0, 2, 7, 14, 21, 26, 34, 40, 45, 49, 53, 60, 65, 71, 79, 86, 93, 99] as const;
export const maxSimulationStep = Math.floor(Math.log2(sandboxValues.length)) + 2;
export const defaultSandboxTarget = 2;

export function numericTrace(target: number) {
  return binarySearchTrace(sandboxValues, value => value - target);
}

export function simulationTrace(context: SimulationContext) {
  return context.numericTarget === undefined ? symbolicTrace(context.scenario) : numericTrace(context.numericTarget);
}

export function symbolicTrace(scenario: SearchScenario) {
  // Compare ordinal positions. No practice values or numeric learner target are used.
  return binarySearchTrace(positions, rank => scenario === 'present' ? rank - 1 : rank <= 4 ? -1 : 1);
}

export function frameExplanation(frame: SearchFrame) {
  const { low, high, mid, outcome } = frame;
  if (outcome === 'ready') return 'Set low to the first index and high to the last. Every position is a candidate.';
  if (outcome === 'absent') return `Low (${low}) is greater than high (${high}). The range is empty, so the key is absent.`;
  const midpoint = `The midpoint of ${low} through ${high} is ${mid}.`;
  if (outcome === 'found') return `${midpoint} Its value matches the key, so the search stops.`;
  if (outcome === 'left') return `${midpoint} The middle value is larger than the key. Keep the left side and move high just before the midpoint.`;
  return `${midpoint} The middle value is smaller than the key. Keep the right side and move low just past the midpoint.`;
}

export const playbackDelay = (speed: number) => Math.round(1150 / speed);

export type Playback = SimulationContext & { playing: boolean; speed: number };
type Action = { type: 'target'; target: number | undefined } | { type: 'scenario'; scenario: SearchScenario } | { type: 'speed'; speed: number }
  | { type: 'start' | 'run' | 'toggle' | 'next' | 'previous' | 'reset' | 'tick' };

export const initialPlayback: Playback = { scenario: 'present', step: 0, playing: false, speed: 1 };

export function advancePlayback(state: Playback, action: Action): Playback {
  const last = simulationTrace(state).length - 1;
  switch (action.type) {
    case 'target': return { ...state, numericTarget: action.target, step: 0, playing: false };
    case 'scenario': return { ...state, scenario: action.scenario, step: 0, playing: false };
    case 'speed': return { ...state, speed: Math.min(2, Math.max(0.5, action.speed)) };
    case 'run': return { ...state, step: 1, playing: last > 1 };
    case 'start': return { ...state, step: 1, playing: false };
    case 'toggle': return state.step === last ? state : { ...state, playing: !state.playing };
    case 'next': return { ...state, step: Math.min(last, state.step + 1), playing: false };
    case 'previous': return { ...state, step: Math.max(0, state.step - 1), playing: false };
    case 'reset': return { ...state, step: 0, playing: false };
    case 'tick': return state.playing && state.step < last
      ? { ...state, step: state.step + 1, playing: state.step + 1 < last }
      : state;
  }
}
