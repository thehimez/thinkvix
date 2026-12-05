# Architecture — Thinkvix AI

## Stack
Next.js App Router, React, TypeScript, Tailwind CSS, Lucide React; Node.js serverless Route Handlers on Vercel; Groq SDK (`openai/gpt-oss-20b`), Zod, Vitest. Free-tier hosting/provider only. No database.

## Modules
- `components/`: Concept Explorer, Practice Problem, Tutor Chat, Session Counters, Concept Help Drawer, and Understanding Summary; root state-based navigation.
- `lib/`: immutable concept notes, deterministic session controller, shared fallback, client transport, and validation.
- `app/api/tutor/route.ts`: validated POST handler (Node.js runtime); `lib/groq.ts`: Groq adapter, with the dedicated prompt in `lib/tutor-prompt.ts` and output checks in `lib/coaching-guard.ts`. `app/page.tsx`: client workspace; `app/layout.tsx` and `app/globals.css`: shell and styles.
- `app/api/concept-help/route.ts`: separate validated endpoint that resolves server-owned question contexts and uses the shared Groq adapter. It receives no official practice trace.
- `lib/binary-search.ts`: deterministic, comparator-based trace generator and playback reducer for the separate numeric and symbolic learning simulator. Concept help may receive a scenario, stage, and optional sandbox target, which the server resolves locally.
- `tests/`: reducer, assessment, guardrails, fallback and API contract tests.
- The production build generates a service worker for the public shell and versioned static assets as a matched build. Updated workers wait for existing tabs to close. API responses and learner data stay outside the cache.

## Flow
1. Controller consumes one turn per submission (including empty); locks concurrent submissions and ignores stale responses after reset.
2. Explicit solution requests and unsafe/off-topic redirects follow the prescribed flow; normal attempts go to the secure API with bounded run context.
3. Groq receives the card, rubric, prior turns and allowed action; strict JSON returns a verdict, a misconception category, a proposed action, and bounded personalized coaching.
4. Validate the structured decision and supplied state. The controller checks generated coaching, falls back to approved text when needed, and enforces counters, labels and reveal. The prior transcript carries turn actions and misconception categories across engines.
5. Temporary provider failure/timeout/429 (including unusable provider output) uses shared server fallback; unreachable API uses same browser fallback. Label each source; retry AI on next eligible turn. Conservative fallback never credits uncertain reasoning as correct.
6. Correct response ends with deterministic label; authorized reveal uses canonical worked trace. Final unsuccessful turn ends with solution and summary; redirects themselves contain no clue.
7. No persistent learner data; reset invalidates pending requests. Keep key and system prompt server-side; do not send model reasoning or secrets to client.

## Configuration & deployment
- `.env.example` and ignored `.env.local`: `GROQ_API_KEY=` and `GROQ_MODEL=openai/gpt-oss-20b`. Never use `NEXT_PUBLIC_` for secrets.
- Deploy Next.js to Vercel on an eligible free plan; configure the same variables in Vercel and redeploy. No separate Express/Python server or authentication. Verify actual live AI before claiming it works.
