# UI/UX — Thinkvix AI

## Visual style
Minimal white/slate surfaces (#F8FAFC, #FFFFFF), dark text (#0F172A), indigo accent (#5040E8). System sans-serif and monospace numbers. Clear borders, limited shadows, readable contrast.

## Single-page layout
- Header: logo, Learn Binary Search / AI Tutor segmented tabs, processing and engine status, plus a light/dark toggle. Same URL; preserve active run when switching modes.
- Explorer: Concept Card sidebar with progress, learn-first explanations, an interactive bar simulator, topic demonstrations, local checks and retry, and previous/next controls. Start guided practice opens the tutor.
- Concept assistant: a keyboard-accessible right-side drawer with contextual help, per-topic conversation and source labels. On mobile it fills the screen.
- AI Tutor: fixed array/target/task panel plus conversational tutor; on mobile keep compact array and target visible above scrollable chat.
- Show learner turns (0/3), hints (0/2 or reduced budget), clarification (0/1), and source per reply.
- Chat: concise tutor bubbles, learner bubbles, clearly marked Hint 1/2, neutral clarification and redirect states.
- Quick Ask chips fill input only (I don't know / I'm stuck / Check my reasoning). Submit counts one turn; empty submission also counts.
- Learner-facing controls contain no answer presets. Show Solution ends the run; no free clues in notices or UI. Concept notes are the supplied reference material only.
- End state: exact understanding label, evidence, one next step, authorized worked trace and Start New Run; disable input.

## Accessibility
Keyboard navigation, visible focus, labelled controls, live status announcements, 44px+ touch targets, responsive layout, reduced motion. No color-only status or arbitrary mastery percentage.
