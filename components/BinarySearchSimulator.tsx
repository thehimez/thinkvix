import { useEffect, useReducer } from 'react';
import { advancePlayback, frameExplanation, initialPlayback, playbackDelay, positions, symbolicTrace, type SimulationContext } from '../lib/binary-search';

const states = [
  ['uninspected', 'Uninspected'], ['range', 'In range'], ['middle', 'Midpoint'],
  ['discarded', 'Discarded'], ['found', 'Found'],
] as const;

export function BinarySearchSimulator({ onContext }: { onContext: (context: SimulationContext) => void }) {
  const [state, dispatch] = useReducer(advancePlayback, initialPlayback);
  const frames = symbolicTrace(state.scenario);
  const frame = frames[state.step];
  const last = state.step === frames.length - 1;
  useEffect(() => {
    onContext({ scenario: state.scenario, step: state.step });
  }, [onContext, state.scenario, state.step]);
  useEffect(() => {
    if (!state.playing) return;
    const timer = window.setTimeout(() => dispatch({ type: 'tick' }), playbackDelay(state.speed));
    return () => window.clearTimeout(timer);
  }, [state.playing, state.speed, state.step]);

  return <section className="search-lab" aria-labelledby="search-lab-title">
    <div className="lab-heading">
      <div><h3 id="search-lab-title">Try the search</h3>
      <p className="muted">The bars show ordered symbols. Step through the comparisons or play them at your own speed.</p></div>
      <label>Search case<select value={state.scenario} onChange={event =>
        dispatch({ type: 'scenario', scenario: event.target.value === 'absent' ? 'absent' : 'present' })}>
        <option value="present">Key matches a symbol</option><option value="absent">Key falls between symbols</option>
      </select></label>
    </div>
    <div className="lab-metrics">
      <div><span>Target key</span><strong>{state.scenario === 'present' ? 'B' : 'Between E and F'}</strong></div>
      <div><span>Inspecting</span><strong>{frame.mid === null ? '—' : String.fromCharCode(65 + frame.mid)}</strong></div>
      <div><span>Comparisons</span><strong>{frame.comparisons}</strong></div>
      <div><span>Status</span><strong>{frame.outcome === 'ready' ? 'Ready' : frame.outcome === 'found' ? 'Found' : frame.outcome === 'absent' ? 'Absent' : 'Comparing'}</strong></div>
    </div>
    <div className="lab-chart" role="list" aria-label="Ordered symbols and search states">
      {positions.map(index => {
        const appearance = frame.mid === index ? frame.outcome === 'found' ? 'found' : 'middle'
          : index < frame.low || index > frame.high ? 'discarded'
          : frame.outcome === 'ready' ? 'uninspected' : 'range';
        const symbol = String.fromCharCode(65 + index);
        return <div className="lab-column" key={index} role="listitem" aria-label={`${symbol}, index ${index}, ${appearance}`}>
          <div className="lab-bar" data-state={appearance} style={{ height: `${34 + index * 11}%` }}>
            <span>{symbol}</span>
            {frame.mid === index && <small>{frame.outcome === 'found' ? '✓' : 'mid'}</small>}
          </div>
          <span className="lab-index">{index}</span>
        </div>;
      })}
    </div>
    <ul className="lab-legend" aria-label="Bar legend">{states.map(([key, label]) =>
      <li key={key}><span data-state={key} aria-hidden="true" />{label}</li>)}</ul>
    <div className="lab-operation" aria-live="polite" aria-atomic="true">
      <p className="lab-bounds"><strong>Low</strong> {frame.low} <strong>Mid</strong> {frame.mid ?? '—'} <strong>High</strong> {frame.high}</p>
      <p>{frameExplanation(frame)}</p>
    </div>
    <div className="lab-controls">
      <button type="button" className="btn primary" onClick={() => dispatch({ type: 'start' })}>Start search</button>
      <button type="button" className="btn" disabled={last} onClick={() => dispatch({ type: 'toggle' })}>{state.playing ? 'Pause' : 'Play'}</button>
      <button type="button" className="btn" disabled={state.step === 0} onClick={() => dispatch({ type: 'previous' })}>Previous step</button>
      <button type="button" className="btn" disabled={last} onClick={() => dispatch({ type: 'next' })}>Next step</button>
      <button type="button" className="btn" onClick={() => dispatch({ type: 'reset' })}>Reset</button>
      <label className="lab-speed">Speed <output>{state.speed}×</output>
        <input type="range" aria-label="Animation speed" min="0.5" max="2" step="0.25" value={state.speed}
          onChange={event => dispatch({ type: 'speed', speed: event.target.valueAsNumber })} />
      </label>
    </div>
  </section>;
}
