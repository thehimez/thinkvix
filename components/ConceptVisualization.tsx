import { useState } from 'react';
import { positions } from '../lib/binary-search';
import { lessons } from '../lib/concept-lessons';

const explanations = [
  '',
  'In ascending order, a comparison with the middle separates smaller values from larger ones. If the elements are out of order, a value you discard could still match.',
  'An index describes the position of a value. Counting from zero means the first value has index zero, and the last index is one less than the length.',
  'Low and high are indices. They mark the first and last positions that could still match. Every position between them is a candidate.',
  'Average the current low and high indices, then round down. Rounding down picks a whole position inside the current range.',
  'Compare the target with the middle value. If the target is smaller, keeping the left side is safe because the values to the right are larger.',
  'After a nonmatch, move the relevant boundary past the midpoint. Including the midpoint again would keep a value you have already ruled out.',
  'A match ends the search immediately. If the boundaries cross, there is no position left to inspect. Equal boundaries still leave one candidate.',
  'Each nonmatching comparison leaves about half the candidates. Repeated halving is why the number of comparisons grows logarithmically.',
  'Iterative Binary Search keeps a fixed number of working variables for the boundaries and midpoint. The number of variables stays the same as the array grows.',
] as const;

export function ConceptVisualization({ topic }: { topic: number }) {
  const [selected, setSelected] = useState<number>();
  const [low, setLow] = useState(1);
  const [high, setHigh] = useState(5);
  const lesson = lessons[topic];
  const mid = Math.floor((low + high) / 2);
  const rangeTopic = topic === 3 || topic === 4;
  const comparisonTopic = topic === 5 || topic === 6;
  const stopTopic = topic === 7;
  const barActivity = topic <= 8;
  const symbols = topic === 1 && selected === 0 ? ['C', 'A', 'D', 'B', 'F', 'E', 'G'] : positions.map(index => String.fromCharCode(65 + index));

  function cellState(index: number) {
    if (topic === 2 && index === selected) return 'middle';
    if (rangeTopic) return index === mid && topic === 4 ? 'middle' : index >= low && index <= high ? 'range' : 'discarded';
    if (comparisonTopic && selected !== undefined) {
      if (index === 3) return 'middle';
      return (selected === 0 ? index < 3 : index > 3) ? 'range' : 'discarded';
    }
    if (stopTopic && selected === 0) return index === 3 ? 'found' : 'discarded';
    if (stopTopic && selected === 1) return 'discarded';
    if (topic === 8 && selected !== undefined) return index < [7, 3, 1][selected] ? 'range' : 'discarded';
    return 'uninspected';
  }

  return <section className="lesson-teaching" aria-label="Explore this concept">
    <p>{explanations[topic]}</p>
    <div className="concept-board">
      <div className="board-controls">
        {topic === 1 && <><button type="button" className="btn" aria-pressed={selected !== 0} onClick={() => setSelected(1)}>Ascending order</button>
          <button type="button" className="btn" aria-pressed={selected === 0} onClick={() => setSelected(0)}>Mixed order</button></>}
        {rangeTopic && <>
          <label>Low <output>{low}</output><input type="range" aria-label="Low boundary" min="0" max={high} value={low} onChange={event => setLow(event.target.valueAsNumber)} /></label>
          <label>High <output>{high}</output><input type="range" aria-label="High boundary" min={low} max={positions.length - 1} value={high} onChange={event => setHigh(event.target.valueAsNumber)} /></label>
        </>}
        {comparisonTopic && <>{['Target is smaller', 'Target is larger'].map((label, i) => <button type="button" className="btn" key={label}
          aria-pressed={selected === i} onClick={() => setSelected(i)}>{label}</button>)}</>}
        {stopTopic && <>{['Match found', 'Range empty'].map((label, i) => <button type="button" className="btn" key={label}
          aria-pressed={selected === i} onClick={() => setSelected(i)}>{label}</button>)}</>}
        {topic === 8 && <button type="button" className="btn" onClick={() => setSelected(selected === undefined ? 1 : (selected + 1) % 3)}>
          {selected === 2 ? 'Restore full range' : 'Halve the range'}</button>}
      </div>
      {barActivity ? <div className="symbol-cells" role="group" aria-label={topic === 2 ? 'Select an ordered symbol to inspect its index' : 'Ordered positions illustration'}>
        {symbols.map((symbol, index) => <div key={index} className="symbol-cell">
          {topic === 2
            ? <button type="button" aria-label={`Inspect symbol ${symbol}`} aria-pressed={selected === index}
              className="symbol-box" data-state={cellState(index)} onClick={() => setSelected(index)}>{symbol}</button>
            : <span className="symbol-box" data-state={cellState(index)} aria-label={`${symbol}, ${cellState(index)}`}>{symbol}</span>}
          <small>{index}</small>
        </div>)}
      </div> : <div className="board-controls" role="group" aria-label="Working variables">
        {lesson.visuals.map((item, index) => <button key={item.label} className="btn" type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}>{item.label}</button>)}
      </div>}
      <div className="board-detail" aria-live="polite">
        {topic === 1 && (selected === 0 ? 'In mixed order, a smaller symbol can sit to the right of a larger one.' : 'Every symbol to the left comes before every symbol to its right.')}
        {topic === 2 && (selected === undefined ? 'Select a cell to inspect its index.' : `Symbol ${symbols[selected]} is at index ${selected}.`)}
        {topic === 3 && `Current range: indices ${low} through ${high}.`}
        {topic === 4 && `floor((${low} + ${high}) ÷ 2) = ${mid}`}
        {comparisonTopic && (selected === undefined ? 'Select how the target compares with the middle.' : topic === 5
          ? (selected === 0 ? 'Keep the left half.' : 'Keep the right half.')
          : (selected === 0 ? 'High moves to mid − 1.' : 'Low moves to mid + 1.'))}
        {stopTopic && (selected === undefined ? 'Explore the two conditions that stop the search.' : selected === 0 ? 'The middle value matches the target.' : 'Low has crossed high. Nothing remains to inspect.')}
        {topic === 8 && `${[7, 3, 1][selected ?? 0]} candidate positions remain in this symbolic range.`}
        {topic === 9 && (selected === undefined ? 'Inspect the three working variables.' : lesson.visuals[selected].detail)}
      </div>
    </div>
  </section>;
}
