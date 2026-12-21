# Phase 3 — Adaptive Interview Coach

## Where to find it

Web: sidebar → Interview Coach, or Learning Hub / Interview Studio → Interview Coach.
The fixed Interview Studio packs and Coding Lab remain unchanged except that AI feedback shares the daily quota.

## Practice modes

- **Guided**: Six turns (three original base questions, each with a curated follow-up). Choose a 15- or 25-minute timer. Optional manual rating, references, saved history and topic summaries. No AI service receives text.
- **AI**: Optional Workers AI binding. Each consented answer receives accuracy, depth and clarity ratings, strengths, improvements and a generated follow-up. AI-generated follow-ups are used after each base question; the next base question maintains breadth. Failed inference preserves the answer and uses a curated follow-up. AI and self-ratings are never combined into one score.
- **Custom**: Specify a role and a sanitized job description or relevant resume skills (up to 1,500 characters). Guided selection matches keywords from the curated bank; AI feedback may additionally use the supplied context. There is no automatic resume file upload/parsing or internet retrieval.
- **Voice**: Read the prompt via browser speech synthesis, record and replay locally (60 seconds per clip). With transcription configured, explicitly send a clip and edit the returned English text before submitting. The app never stores raw audio or auto-submits transcripts. It does not assess pronunciation, accent, vocal tone or facial expression.

Original practice profiles: coding/API assessment (IBM-style, not actual IBM questions), backend/SDE II, enterprise consulting, system design, behavioral/project experience, and custom role. Includes triplet counting, pair counting, API contract/coupon validation and production projects. Results are coaching indicators only, not hiring predictions.

## Deploy safely

1. Back up/export the existing D1 database from your account; test the upgrade on a staging Worker or local database first. Do not reset or reseed production.
2. Install dependencies with the repository's pinned pnpm version, if not already installed.
3. Run the existing local migration command: `pnpm db:migrate:local`. In staging/production, after reviewing the target account/database, apply pending migrations with `pnpm db:migrate:remote`. Migration 0023 creates new tables and indexes only; it does not rewrite old tables.
4. Run `pnpm --filter api typecheck`, `pnpm --filter api test`, `pnpm --filter web typecheck`, and `pnpm build`. Test the coach in staging before deploying the Worker with the repository's existing workflow.
5. Guided and local recording modes work without AI credentials or provider setup. For actual AI, explicitly configure the Worker binding in `apps/api/wrangler.jsonc` (merge, do not replace existing settings):

```jsonc
"ai": { "binding": "AI" },
// Add the following only inside the existing "vars" object after selecting compatible models:
"INTERVIEW_AI_MODEL": "<Workers AI chat model supporting messages and JSON responses>",
"INTERVIEW_ASR_MODEL": "@cf/openai/whisper-large-v3-turbo"
```

Select a supported model in your Cloudflare account and verify the model contract and current usage pricing before enabling. The chat model must accept messages, max_tokens and temperature and produce a response string/object; the ASR model must accept base64 PCM WAV audio, task, language and vad_filter, and return text. If a model returns an invalid structure, the application falls back without inventing a rating. ASR can be enabled independently. Remove a model setting to disable that function. No provider was enabled or contacted during this upgrade.

Official provider reference: https://developers.cloudflare.com/workers-ai/models/whisper-large-v3-turbo/

## Privacy and recovery

- Session data is scoped to the authenticated account and included in account exports. New rows cascade on account deletion. Inputs are bounded; the server prevents stale writes and duplicate feedback requests.
- A combined maximum of 10 AI reservations per account per UTC day covers fixed-pack feedback, adaptive feedback and transcription. Failed requests count toward the cap. This is an application-level cap, not a provider billing guarantee; configure account-level controls as well.
- Each AI request requires explicit user consent. The model receives only the relevant question, rubric, role/context and submitted text; no account ID. Do not submit sensitive business data, patient/customer details, secrets, or unnecessary identifiers.
- Answers are saved before inference. Pending feedback interrupted for two minutes, or after the deadline, settles to an unscored guided result on the next read. An active session resumes after reload; drafts that were not submitted and locally recorded clips are not persisted.
- Recent readiness summarizes up to 20 newest sessions, completed or expired only, excluding unanswered/unrated answers from averages and reporting sample counts. No score is assigned by default.

## Verification

Run focused API tests: `pnpm --filter api test -- test/interview-coach.test.ts test/assessment-interviews.test.ts`.
Browser smoke test: `pnpm --filter web test:e2e -- --project=chromium e2e/smoke/interview-coach.spec.ts` after installing Playwright browser and starting the local test application per the existing README. Never point this test at production.

