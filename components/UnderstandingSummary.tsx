import { useState } from 'react';
import { trace } from '../lib/concept-card';
import type { Run } from '../lib/tutor-engine';
import { ArrayView } from './Practice';

function SolutionVisualizer() {
  const [index, setIndex] = useState(0);
  const stage = trace[index];
  return <>
    <div className="solution"><table>
      <caption className="sr-only">Official worked Binary Search trace</caption>
      <thead><tr>{['Step', 'Low', 'High', 'Mid', 'Value', 'Decision'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{trace.map((row, i) => <tr key={row.mid}>
        <td>{i + 1}</td><td>{row.low}</td><td>{row.high}</td><td>{row.mid}</td><td>{row.value}</td><td>{row.decision}</td>
      </tr>)}</tbody>
    </table><p className="fine">Target found at index 5 after inspecting 3 middle elements.</p></div>
    <div className="visual">
      <div className="visual-head"><h3>Visual walkthrough</h3><span className="fine">Iteration {index + 1}/{trace.length}</span></div>
      <ArrayView stage={stage} />
      <div aria-live="polite"><p className="muted">Low: {stage.low} · Mid: {stage.mid} · High: {stage.high}</p>
        <p className="visual-explain">{stage.explanation}</p></div>
      <div className="actions">
        <button className="btn" disabled={index === 0} onClick={() => setIndex(index - 1)}>← Previous</button>
        <button className="btn primary" disabled={index === trace.length - 1} onClick={() => setIndex(index + 1)}>Next →</button>
      </div>
    </div>
  </>;
}

export function UnderstandingSummary({ summary, developerRun, reset }: { summary: NonNullable<Run['summary']>; developerRun: boolean; reset: () => void }) {
  return <section className="result" aria-labelledby="run-result">
    <div className="eyebrow">{developerRun ? 'Simulated test outcome' : 'Understanding summary'}</div><h2 id="run-result" tabIndex={-1}>{summary.label}</h2>
    <p className="muted">{developerRun ? 'This run used a developer fixture. The outcome is for testing.' : summary.evidence}</p>
    {summary.reveal && <SolutionVisualizer />}
    <div className="next"><h3>One next step</h3><p className="muted">{summary.recommendation}</p></div>
    <button className="btn primary" onClick={reset}>Start new run →</button>
  </section>;
}
