import { useState } from 'react';
import { checkedCount, isCorrect, lessons, type Selections } from '../lib/concept-lessons';

type Props = {
  locked: boolean;
  onStart: () => void;
  onHelp: (topic: number, selected: number | undefined, auto: boolean) => void;
};

export function ConceptExplorer({ locked, onStart, onHelp }: Props) {
  const [topic, setTopic] = useState(0);
  const [selections, setSelections] = useState<Selections>({});
  const [visual, setVisual] = useState<number>();
  const lesson = lessons[topic];
  const checked = checkedCount(selections);
  const selected = selections[topic];
  const correct = isCorrect(topic, selected);

  function move(index: number, focus = false) {
    setTopic(index);
    setVisual(undefined);
    if (focus) document.getElementById('lesson-title')?.focus();
  }

  return <>
    <div className="learnhead"><div><div className="eyebrow">Concept Card / Binary Search</div>
      <h1>Learn Binary Search</h1><p className="muted">Understand the idea, check your knowledge, then practise with the tutor.</p>
    </div><button className="btn primary" onClick={onStart}>Start guided practice →</button></div>
    <div className="learnlayout">
      <aside className="card lessonnav">
        <div className="eyebrow">Your learning path</div><h2>Concept Card</h2>
        <p className="muted" aria-live="polite">{checked} of {lessons.length} topics checked</p>
        <div className="lessontrack" aria-hidden="true"><div style={{ width: (checked / lessons.length) * 100 + '%' }} /></div>
        <nav aria-label="Concept topics">{lessons.map(({ title }, index) => <button type="button" key={title}
          className="lessonlink" aria-current={topic === index ? 'step' : undefined} onClick={() => move(index, true)}>
          <span aria-hidden="true">{isCorrect(index, selections[index]) ? '✓' : String(index + 1).padStart(2, '0')} </span>
          {title}{isCorrect(index, selections[index]) && <span className="sr-only">, checked</span>}
        </button>)}</nav>
        <div className="rule" /><p className="muted">Ready to apply what you learned?</p>
        <button className="btn wide" onClick={onStart}>Guided practice →</button>
      </aside>
      <article className="card lesson" aria-labelledby="lesson-title">
        <div className="lessonmeta"><span className="eyebrow">Topic {String(topic + 1).padStart(2, '0')} / {lessons.length}</span>
          <span className="fine">Read · Understand · Check</span></div>
        <div className="lesson-note"><h2 id="lesson-title" tabIndex={-1} className="outline-offset-4">{lesson.title}</h2><p>{lesson.description}</p></div>
        <div className="lessonvisual" role="group" aria-label="Explore the concept illustration">
          {lesson.visuals.map(({ label }, index) => <button type="button" key={label} aria-pressed={visual === index}
            onClick={() => setVisual(visual === index ? undefined : index)}>{label}</button>)}
        </div>
        <div aria-live="polite">{visual !== undefined && <p className="muted visual-detail">{lesson.visuals[visual].detail}</p>}</div>
        <div className="rule" /><div className="eyebrow">Check your understanding</div>
        <h3 id="concept-question">{lesson.question}</h3>
        {locked && <p className="muted mb-3">Finish or reset guided practice to resume checks and Ask AI.</p>}
        <div className="options" role="group" aria-labelledby="concept-question">
          {lesson.options.map((answer, index) => <button type="button" className={`option${selected === index && !locked ? correct ? ' good' : ' bad' : ''}`}
            disabled={locked} aria-pressed={!locked && selected === index} key={answer}
            onClick={() => setSelections(current => ({ ...current, [topic]: index }))}>{String.fromCharCode(65 + index)}. {answer}</button>)}
        </div>
        {!locked && selected !== undefined && <div className={`feedback ${correct ? 'good' : 'bad'}`}>
          <div role="status"><strong>{correct ? 'Correct — well done!' : 'Not quite. Try again.'}</strong>
          <p>{correct ? lesson.explanation : 'Review the concept above or ask the assistant to explain your choice.'}</p></div>
          {!correct && <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={() => onHelp(topic, selected, true)}>✦ Ask AI to explain</button>
            <button className="btn" onClick={event => {
              const options = event.currentTarget.closest('article')?.querySelector<HTMLButtonElement>('.option');
              setSelections(current => ({ ...current, [topic]: undefined }));
              options?.focus();
            }}>Try again</button>
          </div>}
        </div>}
        <div className="lessonactions"><button className="btn" disabled={locked} onClick={() => onHelp(topic, selected, true)}>✦ Ask AI</button>
          <div className="spacer" /><button className="btn" disabled={!topic} onClick={() => move(topic - 1, true)}>← Previous</button>
          <button className="btn primary" onClick={() => topic === lessons.length - 1 ? onStart() : move(topic + 1, true)}>
            {topic === lessons.length - 1 ? 'Start guided practice →' : 'Next concept →'}</button>
        </div>
      </article>
    </div>
    <button className="askfloat" disabled={locked} aria-label="Open AI concept assistant" onClick={() => onHelp(topic, selected, false)}>✦ Ask AI</button>
  </>;
}
