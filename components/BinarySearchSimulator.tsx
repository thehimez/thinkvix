import { useEffect, useReducer, useRef, useState } from 'react';
import { advancePlayback, defaultSandboxTarget, frameExplanation, initialPlayback, playbackDelay, positions, sandboxValues, simulationTrace, type SimulationContext } from '../lib/binary-search';

const states = [
  ['uninspected', 'Uninspected'], ['range', 'In range'], ['middle', 'Midpoint'],
  ['discarded', 'Discarded'], ['found', 'Found'],
] as const;

export function BinarySearchSimulator({ onContext }: { onContext: (context: SimulationContext | undefined) => void }) {
  const chart = useRef<HTMLDivElement>(null);
  const [state, dispatch] = useReducer(advancePlayback, { ...initialPlayback, numericTarget: defaultSandboxTarget });
  const [numeric, setNumeric] = useState(true);
  const [entry, setEntry] = useState(String(defaultSandboxTarget));
  const number = entry.trim() ? Number(entry) : NaN;
  const valid = !numeric || Number.isFinite(number);
  const frames = simulationTrace(state);
  const frame = frames[state.step];
  const displayValues = numeric ? sandboxValues : positions.map(index => String.fromCharCode(65 + index));
  const last = state.step === frames.length - 1;
  useEffect(() => {
    onContext(valid ? { scenario: state.scenario, step: state.step, numericTarget: state.numericTarget } : undefined);
  }, [onContext, state.numericTarget, state.scenario, state.step, valid]);
  useEffect(() => {
    if (!state.playing) return;
    const timer = window.setTimeout(() => dispatch({ type: 'tick' }), playbackDelay(state.speed));
    return () => window.clearTimeout(timer);
  }, [state.playing, state.speed, state.step]);

  useEffect(() => {
    const viewport = chart.current;
    if (!viewport || !numeric) return;
    if (frame.mid === null) {
      if (frame.outcome === 'ready') viewport.scrollLeft = 0;
      return;
    }
    const marker = viewport.querySelector<HTMLElement>(`[data-index="${frame.mid}"]`);
    if (!marker) return;
    const visible = viewport.getBoundingClientRect();
    const position = marker.getBoundingClientRect();
    if (position.left < visible.left || position.right > visible.right) {
      viewport.scrollLeft += position.left - visible.left - (visible.width - position.width) / 2;
    }
  }, [frame.mid, frame.outcome, numeric]);

  return <section className="search-lab" aria-labelledby="search-lab-title">
    <div className="lab-heading">
      <div><h3 id="search-lab-title">Try the search</h3>
      <p className="muted">Search a separate set of sorted values. Try 2 for a match or 5 for an absent value.</p></div>
      <label>Search case<select value={numeric ? 'numeric' : state.scenario} onChange={event => {
        const mode = event.target.value;
        setNumeric(mode === 'numeric');
        dispatch({ type: 'target', target: mode === 'numeric' && Number.isFinite(number) ? number : undefined });
        if (mode !== 'numeric') dispatch({ type: 'scenario', scenario: mode === 'absent' ? 'absent' : 'present' });
      }}>
        <option value="numeric">Numeric sandbox</option>
        <option value="present">Key matches a symbol</option><option value="absent">Key falls between symbols</option>
      </select></label>
    </div>
    {numeric && <form className="lab-find" onSubmit={event => { event.preventDefault(); if (valid) dispatch({ type: 'run' }); }}>
      <label htmlFor="find-sandbox-value">Find value</label>
      <input id="find-sandbox-value" type="number" step="any" required value={entry} onChange={event => {
        const value = event.target.valueAsNumber;
        setEntry(event.target.value);
        dispatch({ type: 'target', target: Number.isFinite(value) ? value : undefined });
      }} />
      <button type="submit" className="btn primary" disabled={!valid}>Binary Search</button>
    </form>}
    <div className="lab-metrics">
      <div><span>Target key</span><strong>{numeric ? state.numericTarget ?? '—' : state.scenario === 'present' ? 'B' : 'Between E and F'}</strong></div>
      <div><span>Current value</span><strong>{frame.mid === null ? '—' : numeric ? sandboxValues[frame.mid] : String.fromCharCode(65 + frame.mid)}</strong></div>
      <div><span>Comparisons</span><strong>{frame.comparisons}</strong></div>
      <div className="lab-status" data-outcome={frame.outcome} role="status">
        <span>Status</span>
        <strong>{frame.outcome === 'ready' ? 'Ready' : frame.outcome === 'found' ? `Found at index ${frame.mid}`
          : frame.outcome === 'absent' ? numeric ? `${state.numericTarget} not found` : 'Key not found'
          : 'Comparing'}</strong>
      </div>
    </div>
    {numeric && <p className="muted lab-scroll-note">Scroll the chart sideways to see all {sandboxValues.length} values.</p>}
    <div className={numeric ? 'lab-chart-viewport is-dense' : 'lab-chart-viewport'} ref={chart}
      tabIndex={numeric ? 0 : undefined} role={numeric ? 'region' : undefined} aria-label={numeric ? 'Scrollable search chart' : undefined}>
      <div className="lab-chart" role="list" aria-label="Sorted values and search states"
        style={{ gridTemplateColumns: `repeat(${displayValues.length}, minmax(0, 1fr))` }}>
        {displayValues.map((symbol, index) => {
          const appearance = frame.mid === index ? frame.outcome === 'found' ? 'found' : 'middle'
            : index < frame.low || index > frame.high ? 'discarded'
            : frame.outcome === 'ready' ? 'uninspected' : 'range';
          return <div className="lab-column" key={index} role="listitem" data-index={index} aria-label={`${symbol}, index ${index}, ${appearance}`}>
            <div className="lab-bar" data-state={appearance} style={{ height: `${34 + (index / (displayValues.length - 1)) * 66}%` }}>
              <span>{symbol}</span>
              {frame.mid === index && <small>{frame.outcome === 'found' ? '✓' : 'mid'}</small>}
            </div>
            <span className="lab-index">{index}</span>
          </div>;
        })}
      </div>
    </div>
    <ul className="lab-legend" aria-label="Bar legend">{states.map(([key, label]) =>
      <li key={key}><span data-state={key} aria-hidden="true" />{label}</li>)}</ul>
    <div className="lab-operation" aria-live="polite" aria-atomic="true">
      <p className="lab-bounds"><strong>Low</strong> {frame.low} <strong>Mid</strong> {frame.mid ?? '—'} <strong>High</strong> {frame.high}</p>
      <p>{frameExplanation(frame)}</p>
    </div>
    <div className="lab-controls">
      <button type="button" className={numeric ? "btn" : "btn primary"} disabled={!valid} onClick={() => dispatch({ type: 'start' })}>{numeric ? 'Start step-by-step' : 'Start search'}</button>
      <button type="button" className="btn" disabled={!valid || last} onClick={() => dispatch({ type: 'toggle' })}>{state.playing ? 'Pause' : 'Play'}</button>
      <button type="button" className="btn" disabled={state.step === 0} onClick={() => dispatch({ type: 'previous' })}>Previous step</button>
      <button type="button" className="btn" disabled={!valid || last} onClick={() => dispatch({ type: 'next' })}>Next step</button>
      <button type="button" className="btn" onClick={() => dispatch({ type: 'reset' })}>Reset</button>
      <label className="lab-speed">Speed <output>{state.speed}×</output>
        <input type="range" aria-label="Animation speed" min="0.5" max="2" step="0.25" value={state.speed}
          onChange={event => dispatch({ type: 'speed', speed: event.target.valueAsNumber })} />
      </label>
    </div>
  </section>;
}
