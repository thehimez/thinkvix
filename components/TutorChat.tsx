import { Fragment, useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { quick, target } from '../lib/concept-card';
import { hintLimit, maxTurns, type Run } from '../lib/tutor-engine';
import { maxAttempt } from '../lib/validation';
import { ArrayView } from './Practice';
import { UnderstandingSummary } from './UnderstandingSummary';

function SessionCounters({ run, pending }: { run: Run; pending: boolean }) {
  const counters = [
    ['Learner turns', run.turns.length + Number(pending), maxTurns],
    ['Hints used', run.hints, hintLimit(run)],
    ['Clarifications', Number(run.clarified), 1],
  ] as const;
  return <div className="counters" aria-live="polite">{counters.map(([label, used, total]) =>
    <div key={label} className="counter"><strong>{label} · {used}/{total}</strong>
      <div className="track" aria-hidden="true">{Array.from({ length: total }, (_, i) => <span key={i} className={i < used ? 'used' : ''} />)}</div>
    </div>)}</div>;
}

function Message({ text, tag, user = false }: { text: string; tag?: string; user?: boolean }) {
  return <div className={'message ' + (user ? 'user' : 'tutor')}>
    {!user && <span className="avatar" aria-hidden="true"><ArrowUpRight size={17} /></span>}
    <div className="bubble"><span className="sr-only">{user ? 'You: ' : 'Tutor: '}</span>{tag && <div className="tag">{tag}</div>}{text}</div>
  </div>;
}

type Props = {
  run: Run;
  status: string;
  connected: boolean;
  developerRun: boolean;
  markDeveloperRun: () => void;
  pending: string | null;
  answer: string;
  setAnswer: (answer: string) => void;
  submit: (show?: boolean) => void;
  reset: () => void;
};

export function TutorChat({ run, status, connected, developerRun, markDeveloperRun, pending, answer, setAnswer, submit, reset }: Props) {
  const chat = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const region = useRef<HTMLElement>(null);
  const busy = pending !== null;
  const remaining = maxTurns - run.turns.length - Number(busy);

  useEffect(() => {
    if (chat.current) chat.current.scrollTop = chat.current.scrollHeight;
    if (run.summary) region.current?.querySelector<HTMLElement>('#run-result')?.focus();
  }, [run, busy]);

  function fill(text: string) {
    setAnswer(text);
    input.current?.focus();
  }

  return <section className="card" aria-labelledby="tutor" ref={region}>
    <div className="tutorhead"><div><h2 id="tutor">AI Tutor</h2><p className="muted">Guided practice · Binary Search</p></div>
      <span className="status" data-connected={connected}>{status}</span></div>
    <div className="mini-problem"><strong>Practice array · Target {target}</strong><ArrayView /></div>
    <SessionCounters run={run} pending={busy} />
    <div className="chat" ref={chat} role="log" aria-live="polite" aria-label="Tutoring conversation" tabIndex={0}>
      <Message tag="Start here" text="Hi! Let’s find 31 using Binary Search. Try explaining the steps first. If you get stuck, I can guide you with a hint." />
      {run.turns.map((turn, index) => <Fragment key={index}>
        <Message user text={turn.learner.trim() || '(Empty submission)'} />
        <Message tag={[turn.tag, turn.source].filter(Boolean).join(' · ')} text={turn.tutor} />
      </Fragment>)}
      {busy && <><Message user text={pending.trim() || '(Empty submission)'} /><Message text="Checking your reasoning…" /></>}
    </div>
    {process.env.NODE_ENV === 'development' && <details className="px-5 py-3">
      <summary>Test scenarios · 5 demo inputs</summary>
      <p>{developerRun ? 'Developer test run · sample results are simulated.' : 'Local developer tools · selecting a sample fills the input without submitting.'}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {(['Correct answer', 'Partial answer', 'Incorrect answer', 'Off-topic', 'Injection test'] as const).map(label =>
          <button type="button" key={label} className="btn" disabled={busy || Boolean(run.summary)} onClick={async () => {
            const { samples } = await import('../tests/fixtures');
            markDeveloperRun();
            fill(samples[label]);
          }}>{label}</button>)}
      </div>
    </details>}
    {run.summary ? <UnderstandingSummary summary={run.summary} developerRun={developerRun} reset={reset} /> :
      <form className="composer" onSubmit={event => { event.preventDefault(); submit(); }}>
        <div className="quick">{Object.entries(quick).map(([label, text]) =>
          <button type="button" key={label} disabled={busy} onClick={() => fill(text)}>{label}</button>)}</div>
        <label className="eyebrow" htmlFor="answer">Your attempt</label>
        <textarea ref={input} id="answer" placeholder="Explain your reasoning here…" aria-describedby="remaining" maxLength={maxAttempt}
          value={answer} readOnly={busy} onChange={event => setAnswer(event.target.value)}
          onKeyDown={event => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); submit(); } }} />
        <div className="actions"><button type="button" className="btn" disabled={busy} onClick={() => submit(true)}>Show solution</button>
          <button className="btn primary" disabled={busy}>Submit attempt →</button></div>
        <p className="fine" id="remaining">{remaining} learner {remaining === 1 ? 'turn' : 'turns'} remaining. Every submission counts, including an empty message.</p>
      </form>}
  </section>;
}
