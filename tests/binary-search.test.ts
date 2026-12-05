import { describe, expect, it } from 'vitest';
import { advancePlayback, binarySearchTrace, frameExplanation, initialPlayback, numericTrace, playbackDelay, positions, sandboxValues, symbolicTrace } from '../lib/binary-search';
import { localConceptHelp, simulationExplanation } from '../lib/concept-help';

describe('symbolic binary search', () => {
  it('calculates the midpoint and tightens the matching boundary until it finds a key', () => {
    expect(symbolicTrace('present')).toEqual([
      { low: 0, high: 6, mid: null, comparisons: 0, outcome: 'ready' },
      { low: 0, high: 6, mid: 3, comparisons: 1, outcome: 'left' },
      { low: 0, high: 2, mid: 1, comparisons: 2, outcome: 'found' },
    ]);
  });

  it('tests both halves and ends an absent search only after the range crosses', () => {
    const frames = symbolicTrace('absent');
    expect(frames.slice(1).map(({ low, high, mid, outcome }) => [low, high, mid, outcome])).toEqual([
      [0, 6, 3, 'right'], [4, 6, 5, 'left'], [4, 4, 4, 'right'], [5, 4, null, 'absent'],
    ]);
    expect(frames.at(-1)?.comparisons).toBe(3);
    expect(frameExplanation(frames[4])).toMatch(/range is empty/);
  });

  it('uses the provided comparisons instead of a prerecorded trace', () => {
    const compared: number[] = [];
    const frames = binarySearchTrace(positions, rank => { compared.push(rank); return rank - positions.length + 1; });
    expect(compared).toEqual([3, 5, 6]);
    expect(frames.at(-1)?.outcome).toBe('found');
    expect(binarySearchTrace([], () => { throw new Error('Empty range was inspected'); }).at(-1)?.comparisons).toBe(0);
  });

  it('keeps symbolic context separate from the official exercise and grounded by topic', () => {
    const simulation = { scenario: 'absent', step: 2 } as const;
    expect(simulationExplanation(0, simulation)).toMatch(/midpoint of 4 through 6 is 5/);
    expect(simulationExplanation(1, simulation)).toBeUndefined();
    expect(simulationExplanation(0, { scenario: 'present', step: 4 })).toBeUndefined();
    const input = { topic: 0, simulation, selected: null, practiceActive: false, message: 'Explain the search stage.', prior: [] };
    expect(localConceptHelp(input)).toMatch(/Keep the left side/);
    expect(localConceptHelp({ ...input, practiceActive: true })).toMatch(/Finish or reset/);
    expect(localConceptHelp({ ...input, message: 'Show the official answer for 31.' })).not.toMatch(/midpoint of/);
  });
});

describe('visualization playback', () => {
  it('starts a manual inspection, moves in both directions, and resets with a new case', () => {
    let state = advancePlayback(initialPlayback, { type: 'start' });
    expect(state).toMatchObject({ step: 1, playing: false });
    state = advancePlayback(state, { type: 'next' });
    expect(state.step).toBe(2);
    expect(advancePlayback(state, { type: 'next' }).step).toBe(2);
    state = advancePlayback(state, { type: 'previous' });
    expect(state.step).toBe(1);
    state = advancePlayback(state, { type: 'scenario', scenario: 'absent' });
    expect(state).toMatchObject({ step: 0, playing: false, scenario: 'absent' });
  });

  it('plays until the terminal frame, pauses without ticking, and stops on reset', () => {
    let state = advancePlayback(initialPlayback, { type: 'toggle' });
    state = advancePlayback(state, { type: 'tick' });
    expect(state).toMatchObject({ step: 1, playing: true });
    state = advancePlayback(state, { type: 'toggle' });
    expect(advancePlayback(state, { type: 'tick' })).toBe(state);
    state = advancePlayback(advancePlayback(state, { type: 'toggle' }), { type: 'tick' });
    expect(state).toMatchObject({ step: 2, playing: false });
    expect(advancePlayback(advancePlayback(state, { type: 'reset' }), { type: 'tick' })).toEqual(initialPlayback);
  });

  it('decreases the animation delay when the learner increases the speed', () => {
    const faster = advancePlayback(initialPlayback, { type: 'speed', speed: 2 });
    expect(playbackDelay(faster.speed)).toBeLessThan(playbackDelay(initialPlayback.speed));
  });
});

it('searches an entered sandbox value without the official exercise data', () => {
  expect(numericTrace(2).at(-1)).toMatchObject({ mid: 3, outcome: 'found' });
  expect(numericTrace(5).at(-1)?.outcome).toBe('absent');
  expect(numericTrace(-3).at(-1)).toMatchObject({ mid: 1, outcome: 'found' });
  expect(sandboxValues).toHaveLength(20);
  expect(sandboxValues).not.toContain(31);
  expect(numericTrace(99).at(-1)).toMatchObject({ mid: 19, outcome: 'found' });
  const absent = numericTrace(100);
  expect(absent.at(-1)).toMatchObject({ high: 19, low: 20, outcome: 'absent' });
  expect(simulationExplanation(0, { scenario: 'present', step: absent.length - 1, numericTarget: 100 })).toMatch(/range is empty/);
});

it('stops autoplay and resets comparisons when a numeric target changes', () => {
  const running = advancePlayback({ ...initialPlayback, numericTarget: 5 }, { type: 'run' });
  expect(running).toMatchObject({ step: 1, playing: true });
  expect(advancePlayback(running, { type: 'target', target: 2 })).toMatchObject({ numericTarget: 2, step: 0, playing: false });
  expect(advancePlayback({ ...running, numericTarget: sandboxValues[9] }, { type: 'run' })).toMatchObject({ step: 1, playing: false });
});
