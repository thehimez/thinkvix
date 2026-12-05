'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Moon, Sun } from 'lucide-react';
import { PracticeProblem } from '../components/Practice';
import { ConceptExplorer } from '../components/ConceptExplorer';
import { ConceptHelpDrawer, type ConceptDrawer } from '../components/ConceptHelpDrawer';
import { TutorChat } from '../components/TutorChat';
import { askTutor, SubmissionGate } from '../lib/client-tutor';
import { intent } from '../lib/fallback';
import { advance, newRun, requestFor } from '../lib/tutor-engine';
import type { TutorReply } from '../lib/validation';

export default function Home() {
  const [view, setView] = useState<'explore' | 'mentor'>('explore');
  const [dark, setDark] = useState(false);
  const [run, setRun] = useState(newRun);
  const [answer, setAnswer] = useState('');
  const [developerRun, setDeveloperRun] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [source, setSource] = useState<TutorReply['source']>();
  const [gate] = useState(() => new SubmissionGate());
  const currentRun = useRef(run);
  const exploreTab = useRef<HTMLButtonElement>(null);
  const mentorTab = useRef<HTMLButtonElement>(null);
  const conceptDrawer = useRef<ConceptDrawer>(null);
  const practiceActive = !run.summary && (run.turns.length > 0 || pending !== null);

  useEffect(() => {
    const controller = new AbortController();
    function syncNetwork() {
      setOnline(navigator.onLine);
      if (navigator.onLine) {
        void fetch('/api/tutor', { cache: 'no-store', signal: controller.signal })
          .then(response => response.json()).then(data => {
            if (typeof data.configured === 'boolean') setConfigured(value => value ?? data.configured);
          }).catch(() => {});
      }
    }
    syncNetwork();
    function reconnect() {
      setSource(undefined);
      syncNetwork();
    }
    window.addEventListener('online', reconnect);
    window.addEventListener('offline', syncNetwork);
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    return () => {
      controller.abort();
      gate.reset();
      window.removeEventListener('online', reconnect);
      window.removeEventListener('offline', syncNetwork);
    };
  }, [gate]);

  function updateRun(next: typeof run) {
    currentRun.current = next;
    setRun(next);
  }

  function reset() {
    gate.reset();
    updateRun(newRun());
    setDeveloperRun(false);
    setAnswer('');
    setPending(null);
    document.getElementById('reset-run')?.focus();
  }

  async function submit(show = false) {
    const snapshot = currentRun.current;
    if (snapshot.summary) return;
    const submission = gate.begin();
    if (!submission) return;
    const text = show ? 'Show solution' : answer;
    setAnswer('');
    try {
      if (show || intent(text) !== 'attempt') {
        updateRun(advance(snapshot, text, undefined, show));
        return;
      }

      setPending(text);
      const reply = await askTutor(requestFor(snapshot, text), submission.signal, navigator.onLine);
      if (!gate.isCurrent(submission)) return;
      if (reply.configured !== null) setConfigured(reply.configured);
      setSource(reply.source);
      updateRun(advance(snapshot, text, reply));
    } catch (error) {
      if (!submission.signal.aborted) throw error;
    } finally {
      if (gate.isCurrent(submission)) {
        gate.end(submission);
        setPending(null);
      }
    }
  }

  function navigate(next: typeof view, focus = false) {
    if (next === 'mentor') conceptDrawer.current?.close();
    setView(next);
    window.scrollTo(0, 0);
    if (focus) (next === 'explore' ? exploreTab : mentorTab).current?.focus();
  }

  const connected = pending === null && online && configured !== false && source === 'Groq AI';
  const status = pending !== null ? 'Processing attempt…' : !online ? 'Offline fallback' : configured === false ? 'AI unconfigured'
    : connected ? 'AI connected' : source ?? 'AI not verified';

  return <div className={dark ? 'dark app-frame' : 'app-frame'}>
    <header><div className="top">
      <div className="brand"><span className="logo" aria-hidden="true"><ArrowUpRight size={23} /></span>
        <div>Thinkvix AI<div className="sub">AI Learning Companion · Teach, don’t tell</div></div>
      </div>
      <div className="nav" role="tablist" aria-label="Workspace" onKeyDown={event => {
        if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
          event.preventDefault();
          navigate(event.key === 'Home' || (event.key !== 'End' && view === 'mentor') ? 'explore' : 'mentor', true);
        }
      }}>
        <button ref={exploreTab} id="exploreTab" role="tab" aria-controls="explore" aria-selected={view === 'explore'} tabIndex={view === 'explore' ? 0 : -1} onClick={() => navigate('explore')}>◈ Learn Binary Search</button>
        <button ref={mentorTab} id="mentorTab" role="tab" aria-controls="mentor" aria-selected={view === 'mentor'} tabIndex={view === 'mentor' ? 0 : -1} onClick={() => navigate('mentor')}>▣ AI Tutor</button>
      </div>
      <div className="status" role="status" data-connected={connected}>{status}</div>
      <button className="btn theme" aria-label="Toggle dark mode" aria-pressed={dark} onClick={() => setDark(!dark)}>
        {dark ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    </div></header>
    <main className="wrap">
      <section id="explore" role="tabpanel" aria-labelledby="exploreTab" hidden={view !== 'explore'}>
        <ConceptExplorer visible={view === 'explore'} locked={practiceActive} onStart={() => navigate('mentor', true)}
          onHelp={(topic, selected, auto, simulation) => conceptDrawer.current?.open(topic, selected, auto, simulation)} />
      </section>
      <section id="mentor" role="tabpanel" aria-labelledby="mentorTab" hidden={view !== 'mentor'}>
        <div className="intro"><div><div className="eyebrow">Guided practice / 01</div>
          <h1>Guided Binary Search practice</h1><p className="muted">Explain your reasoning. Discover the answer step by step.</p></div>
          <button className="btn" id="reset-run" onClick={reset}>↻ Start new run</button>
        </div>
        <div className="layout"><PracticeProblem />
          <TutorChat run={run} status={status} connected={connected} developerRun={developerRun} markDeveloperRun={() => setDeveloperRun(true)} pending={pending} answer={answer} setAnswer={setAnswer} submit={submit} reset={reset} />
        </div>
      </section>
    </main>
    <ConceptHelpDrawer ref={conceptDrawer} locked={practiceActive} />
  </div>;
}
