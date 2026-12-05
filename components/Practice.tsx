import { target, values, trace } from '../lib/concept-card';

export function ArrayView({ stage }: { stage?: (typeof trace)[number] }) {
  return <div className="array" role="list" aria-label="Sorted array and zero-based indices">
    {values.map((value, index) => {
      const middle = index === stage?.mid;
      const discarded = stage && (index < stage.low || index > stage.high);
      return <div key={value} role="listitem" className={'cell' + (discarded ? ' discarded' : '')}
        aria-label={`Index ${index}, value ${value}${middle ? ', middle' : ''}${discarded ? ', discarded' : ''}`}>
        <div className={'num' + (middle ? ' middle' : '')}>{value}</div><div className="idx">{index}</div>
      </div>;
    })}
  </div>;
}

export function PracticeProblem() {
  return <section className="card left" aria-labelledby="problem">
    <div className="eyebrow">Concept card</div><h2 id="problem">Binary Search</h2>
    <p className="muted">Find an element in a sorted array by narrowing the search range, rather than checking every element.</p>
    <div className="target">Find the target <b>{target}</b></div><ArrayView />
    <div className="instructions"><h3>Your task</h3><p className="muted">Explain how Binary Search locates {target}. Include:</p>
      <ol><li>Initial low and high indices.</li><li>Mid index and value at each step.</li><li>Updates to low or high.</li>
        <li>Final index of the target.</li><li>Number of middle elements inspected.</li></ol>
    </div>
    <details><summary>Review the concept notes</summary>
      <p>Start at the first and last indices. Calculate mid = floor((low + high) / 2). If the middle value is smaller than the target, set low = mid + 1. If larger, set high = mid − 1. Stop when the target is found or low &gt; high. Indices start at zero. Time: O(log n). Iterative auxiliary space: O(1).</p>
    </details>
  </section>;
}
