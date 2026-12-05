import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { askConcept, type ConceptHelpReply } from '../lib/concept-help';
import type { SimulationContext } from '../lib/binary-search';
import { lessons } from '../lib/concept-lessons';
import { SubmissionGate } from '../lib/client-tutor';

type Context = { topic: number; selected: number | null; simulation?: SimulationContext };
type Exchange = { user: string; reply: ConceptHelpReply };
export type ConceptDrawer = {
  open: (topic: number, selected: number | undefined, auto: boolean, simulation?: SimulationContext) => void;
  close: () => void;
};

export function ConceptHelpDrawer({ ref, locked }: { ref: Ref<ConceptDrawer>; locked: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const [context, setContext] = useState<Context>({ topic: 0, selected: null });
  const [history, setHistory] = useState<Partial<Record<number, Exchange[]>>>({});
  const [pending, setPending] = useState<string>();
  const [draft, setDraft] = useState('');
  const [gate] = useState(() => new SubmissionGate());
  const conversation = history[context.topic] ?? [];
  const lastSource = conversation.at(-1)?.reply.source;

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [history, pending, context]);

  useEffect(() => () => gate.reset(), [gate]);

  function close() {
    if (dialog.current?.open) dialog.current.close();
    gate.reset();
    setPending(undefined);
  }

  async function send(text: string, current = context) {
    const message = text.trim();
    if (locked || !message) return;
    const request = gate.begin();
    if (!request) return;
    setDraft('');
    setPending(message);
    try {
      const prior = (history[current.topic] ?? []).slice(-4).map(({ user, reply }) => ({ user, assistant: reply.explanation }));
      const reply = await askConcept({ ...current, practiceActive: locked, message, prior }, request.signal, navigator.onLine);
      if (!gate.isCurrent(request)) return;
      setHistory(existing => ({
        ...existing, [current.topic]: [...(existing[current.topic] ?? []), { user: message, reply }].slice(-24),
      }));
    } catch (error) {
      if (!request.signal.aborted) throw error;
    } finally {
      if (gate.isCurrent(request)) {
        gate.end(request);
        setPending(undefined);
      }
    }
  }

  useImperativeHandle(ref, () => ({
    open(topic, choice, auto, simulation) {
      if (locked || !dialog.current) return;
      const current = { topic, selected: choice ?? null, simulation };
      setContext(current);
      setDraft('');
      if (!dialog.current.open) dialog.current.showModal();
      input.current?.focus();
      if (auto) void send(choice === undefined ? 'Explain this concept simply.' : 'Explain why my selected answer fits or does not fit this check.', current);
    },
    close,
  }));

  return <dialog ref={dialog} className="helpdrawer" aria-labelledby="help-title"
    onCancel={event => { event.preventDefault(); close(); }}>
    <div className="drawerhead"><div><h2 id="help-title">✦ Thinkvix AI</h2><p className="fine">{lessons[context.topic].title}{context.simulation && ' · Search simulator'}</p></div>
      <button className="btn" aria-label="Close assistant" onClick={close}>×</button></div>
    <div className="helpstatus" role="status">{pending ? 'Preparing an explanation…' : lastSource ?? 'Concept Card assistance'}</div>
    <div ref={log} className="help-log" role="log" aria-live="polite" aria-label="Concept conversation">
      {!conversation.length && <div className="helpbubble">I can help explain this Concept Card topic.</div>}
      {conversation.map(({ user, reply }, index) => <div className="flex flex-col gap-2" key={index}>
        <div className="helpbubble helpuser">{user}</div>
        <div className="helpbubble"><div className="tag help-source">{reply.source}</div>{reply.explanation}</div>
      </div>)}
      {pending && <div className="helpbubble helpuser">{pending}</div>}
    </div>
    <div className="helpbottom">
      <div className="helpchips">
        <button className="btn" disabled={Boolean(pending)} type="button" onClick={() => void send('Explain simply.')}>Explain simply</button>
        <button className="btn" disabled={Boolean(pending) || context.selected === null} type="button"
          onClick={() => void send('Explain my selected answer.')}>Explain my answer</button>
      </div>
      <form onSubmit={event => { event.preventDefault(); void send(draft); }}>
        <label className="fine" htmlFor="concept-help-input">Ask about this concept</label>
        <div className="helpcompose"><input id="concept-help-input" ref={input} value={draft} onChange={event => setDraft(event.target.value)}
          placeholder="What would you like to understand?" maxLength={300} readOnly={Boolean(pending)} />
          <button className="btn primary" aria-label="Send question" disabled={!draft.trim() || Boolean(pending)}>↑</button></div>
      </form>
      <p className="fine">Concept Card only. Concept help pauses during guided practice.</p>
    </div>
  </dialog>;
}
