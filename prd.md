# Product Requirements — Thinkvix AI

## Purpose
An AI learning companion that teaches Binary Search through guided reasoning, not premature answers. Target users: beginners and hackathon evaluators.

## Core experience
- Learn Binary Search: a ten-topic Concept Card path with progressive explanations, a local symbolic search simulator, interactive visuals, local checks, retries and completion progress.
- Concept help: an in-page drawer explains selected answers and general follow-ups through live Groq or labeled fallback. It pauses during an active guided run.
- AI Tutor: persistent official array [3,8,12,17,23,31,38,42,56], target 31, task requirements, written attempts and contextual guidance.
- Accept equivalent written explanations or tables; evaluate against the official trace, not exact wording.
- Three learner turns maximum; two progressive hints maximum; one neutral clarification only on turn 1, reducing the hint budget to one.
- Correct answer ends the run; partial answers count as incorrect. Explicit Show Solution or unsuccessful final turn reveals the worked reference solution.
- Empty, off-topic and injection inputs consume a turn and receive a clue-free redirect; an unsuccessful final turn closes the run.
- Summary: Demonstrated Understanding (correct without hints), Developing (correct with hints), Getting Started (solution required); evidence and exactly one relevant next step.
- Start New Run resets all counters, messages and assessment; no fourth turn.

- Test fixtures stay in the developer test suite. The learner interface offers Quick Ask prompts and reveals the worked solution only at the allowed point.

## Scope
Groq GPT-OSS 20B is the primary tutor; clearly labelled limited fallback only on failures. No accounts, database, external topics or arbitrary code execution. Interactive visual worked trace after permitted reveal; optional extensions only after core tests pass.
