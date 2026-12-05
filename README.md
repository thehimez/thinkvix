# Thinkvix AI

Thinkvix AI teaches Binary Search with a ten-topic Concept Card and a guided practice run on the supplied sorted array and target. The learner submits a trace, receives limited Socratic guidance, and gets an understanding summary with one next step. The worked trace includes an interactive three-iteration visualization.

## Run locally

Use Node.js 22 and npm.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Run the copy command only when setting up the file for the first time. Set `GROQ_API_KEY` in `.env.local` and leave `GROQ_MODEL=openai/gpt-oss-20b` for the default model. Open http://localhost:3000. Next.js exposes the credentials only to the server. With the key unset, the status shows that Groq is unconfigured and practice uses server fallback.

The app uses Next.js App Router, React, TypeScript, Tailwind CSS, Lucide, Groq SDK, Zod, and Vitest. Sessions live in browser memory. The app has no database or sign-in.

## Tutoring flow

1. Every submitted message consumes a learner turn. Empty messages, irrelevant requests, and prompt injection receive a redirect without a hint.
2. Eligible attempts reach `POST /api/tutor`. The server adds the official card, fixed trace, and assessment rubric to the system prompt. The current attempt and bounded transcript enter as untrusted user data.
3. Groq GPT-OSS 20B assesses the reasoning and selects a misconception, question focus, and recommendation focus. Strict JSON and Zod validate the decision. The application renders approved Socratic wording from those selections and controls hint specificity, counters, and reveal independently.
4. Each run allows three learner turns and two progressive hints. One neutral clarification can be used on the first turn and reduces that run’s hint limit to one. The official solution opens on an explicit request or after the final unsuccessful attempt. Reset discards the run and cancels pending work.
5. The summary reports **Demonstrated Understanding**, **Developing**, or **Getting Started**, with evidence from the assessed attempt and one recommendation tied to the Concept Card.

## Fallbacks and offline behavior

Provider failure, a timeout, a quota response, or an unusable model result activates **Server fallback**. A disconnected browser or unreachable endpoint activates **Offline fallback**. Both use the same conservative local evaluator. Each eligible online attempt retries the live API. A missing API key is reported explicitly.

A production service worker precaches the public shell and versioned static assets. After the worker is ready, the explorer, tutor, and worked solution can run offline, including after a reload. API responses and conversations stay outside the cache. Refreshing the page starts a new run.

## Verification

```sh
npm test
npm run typecheck
npm run lint
npm run build
```

The local verification run passed all 32 Vitest tests, TypeScript, ESLint, and the production build. Desktop Chrome verified keyboard navigation and submission, theme switching, reset, and a live Groq response. At a 360 px mobile viewport, Chrome verified that the page fits without horizontal scrolling and that offline reload, hinting, and the worked walkthrough function after the service worker installs.

The Vitest suite covers correct and equivalent answers, partial and incorrect traces, clarification and hint budgets, controlled reveals, redirects, fourth-turn prevention, reset and duplicate submissions, invalid model output, provider outages, and offline recovery.

## Alignment and limitations

The app uses the supplied ten topics and fixed practice problem. Assessment accepts equivalent prose and tables through Groq. The local evaluator supports common phrasings and table layouts and may mark an unfamiliar but valid answer incomplete. The app reports evidence and a single next step without numeric mastery scores. The hosted model receives each eligible practice submission, so enter practice reasoning only.

## Deployment

The public Vercel Hobby deployment serves the app, service worker, and tutoring endpoint. Desktop and mobile Chrome checks passed there, including a live Groq reply and offline reload. [Thinkvix AI](https://thinkvix-ai.vercel.app)

Deploy the Next.js project on Vercel Hobby. In the project dashboard, open **Settings → Environment Variables**, add `GROQ_API_KEY` as a sensitive Production variable and set `GROQ_MODEL` to `openai/gpt-oss-20b`. Redeploy after changing either variable. The API status endpoint reports configuration. A submitted attempt with the source **Groq AI** verifies a live model response.
