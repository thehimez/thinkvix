# Thinkvix AI

Thinkvix AI teaches Binary Search through a ten-topic Concept Card with interactive visuals, checks and progress. The separate guided practice uses the official sorted array and target. The learner submits a trace, receives limited Socratic guidance, and gets an understanding summary with one next step. The worked trace includes an interactive three-iteration visualization.

## Run locally

Use Node.js 22 and npm.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Run the copy command only when setting up the file for the first time. Set `GROQ_API_KEY` in `.env.local` and leave `GROQ_MODEL=openai/gpt-oss-20b` for the default model. Open http://localhost:3000. Next.js exposes the credentials only to the server. With the key unset, the status shows that Groq is unconfigured and practice uses server fallback.

The app uses Next.js App Router, React, TypeScript, Tailwind CSS, Lucide, Groq SDK, Zod, and Vitest. Sessions live in browser memory. The app has no database or sign-in.

## Concept learning and help

Read the explanation, experiment with the illustration, and then answer the check. Binary Search Basics includes a local simulator with a 20-value numeric sandbox, symbolic cases, step controls, and adjustable playback speed. Type a number into **Find value** and choose **Binary Search** for automatic playback. The sandbox has its own sorted values and never displays the official exercise data. Checks, retries and progress use browser memory and remain available when switching tabs. Progress counts correctly completed checks.

Use **Ask AI** to open the concept drawer. After a wrong choice, **Ask AI to explain** sends the topic, choice, and any current simulator stage so the server can retrieve the official question and explain the misconception. Follow-ups stay on that topic. The separate `POST /api/concept-help` endpoint uses Groq or the shared concept explanation fallback. It has no official practice trace in its prompt and filters concrete exercise requests and responses. The app pauses the drawer and checks from the first submission of an active guided run until it finishes or resets. The run remains in browser memory.

## Tutoring flow

1. Every submitted message consumes a learner turn. Empty messages, irrelevant requests, and prompt injection receive a redirect without a hint.
2. Eligible attempts reach `POST /api/tutor`. The server adds the official card, fixed trace, and assessment rubric to the system prompt. The current attempt and bounded transcript enter as untrusted user data.
3. Groq GPT-OSS 20B uses one strict structured request to assess the trace, identify a misconception, and generate a Socratic question, observable evidence, and one next step. Zod checks the shape and lengths. The guard checks allowed actions, grounding and solution disclosure. When the wording fails a check, the controller uses an approved question or summary. The app independently controls counters, labels and reveal.
4. Each run allows three learner turns and two progressive hints. One neutral clarification can be used on the first turn and reduces that run’s hint limit to one. The official solution opens on an explicit request or after the final unsuccessful attempt. Reset discards the run and cancels pending work.
5. The summary reports **Demonstrated Understanding**, **Developing**, or **Getting Started**, with evidence from the assessed attempt and one recommendation tied to the Concept Card.

## Fallbacks and offline behavior

Provider failure, a timeout, a quota response, or an unusable model result activates **Server fallback**. A disconnected browser or unreachable endpoint activates **Offline fallback**. Both use the same conservative evaluator. It extracts trace fields from common prose and tables, checks explicit contradictions, and selects progressive guidance for the first missing or incorrect reasoning step. Prior learner attempts, tutor replies, and turn actions stay in memory across engine changes. Each eligible online attempt retries the live API. A missing API key is reported explicitly.

A production service worker precaches the public shell and matching versioned static assets. A replacement worker waits for older tabs to close before taking over. After the worker is ready, the lessons, checks, concept help, tutor, and worked solution can run offline, including after a reload. API responses and conversations stay outside the cache. Refreshing starts a fresh practice run and clears in-memory lesson progress and concept conversations.

## Verification

```sh
npm test
npm run typecheck
npm run lint
npm run build
```

The optimization suite adds generated-content safety, misconception detection, explicit-reveal wording, streamed request limits, and engine-switching tests to the original suite. The concept suite covers all ten lessons, contextual request payloads, answer-key validation, output filters, and reconnect behavior. All 275 automated tests, TypeScript checks, ESLint, and the production build passed. The automated API tests mock Groq. Separate live tests verified an AI-generated question and assessment. Chrome on the production build verified keyboard tab navigation, both themes, duplicate and stale submission handling, and a live → offline → live run. At 360 px, offline reload and the worked-solution controls passed, including the final-turn reveal. The production deployment uses the same build and service-worker generation.

The Vitest suite covers correct and equivalent answers, partial and incorrect traces, clarification and hint budgets, controlled reveals, redirects, fourth-turn prevention, reset and duplicate submissions, invalid model output, provider outages, and offline recovery.

## Security and privacy

The API checks request origin, limits bytes and history, validates prior action counts, uses a provider timeout, and returns no-store responses. A per-instance concurrent request cap protects a busy server instance. The project has no distributed rate limiter. Learner text stays in browser memory and is sent to Groq for eligible live assessments. The app does not log or persist conversations. The worked trace ships with the app for authorized offline display. The AI Tutor includes a developer-only Test scenarios panel when running `npm run dev`. Sample runs show a simulated outcome. The production UI excludes the panel.

## Alignment and limitations

The app uses the supplied ten topics and fixed practice problem. Assessment accepts equivalent prose and tables through Groq. The local evaluator supports common phrasings and table layouts and may mark an unfamiliar but valid answer incomplete. The app reports evidence and a single next step without numeric mastery scores. The hosted model receives each eligible practice submission, so enter practice reasoning only.

## Deployment

The public Vercel Hobby deployment serves the app, service worker, and tutoring endpoint. Desktop and mobile Chrome checks passed there, including a live Groq reply and offline reload. [Thinkvix AI](https://thinkvix-ai.vercel.app)

Deploy the Next.js project on Vercel Hobby. In the project dashboard, open **Settings → Environment Variables**, add `GROQ_API_KEY` as a sensitive Production variable and set `GROQ_MODEL` to `openai/gpt-oss-20b`. Redeploy after changing either variable. The API status endpoint reports configuration. A submitted attempt with the source **Groq AI** verifies a live model response.
