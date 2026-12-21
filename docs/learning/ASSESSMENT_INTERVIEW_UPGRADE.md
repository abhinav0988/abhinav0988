# ProgressStack — Phase 2 & Phase 3 upgrade

This release builds on the previous Learning Hub upgrade. It retains the 30-day course, 210 activities, original career modules, private user progress and existing native mobile source. No production data or website was modified.

## What's included

| Area | Functionality |
|---|---|
| Coding Lab | 24 original JavaScript coding problems with 120 public test cases, categorized by difficulty and topic. |
| Test execution | Executes JavaScript in a QuickJS WebAssembly interpreter inside a disposable Web Worker; each case has its own runtime, 32 MiB guest memory limit, 512 KiB stack, approximately 350 ms interpreter deadline, and a 15-second outer run timeout. No host functions, network access or application storage are deliberately exposed to the guest. |
| Timed coding | Three two-question screens (60, 55, 70 minutes). Start/resume, persistent server deadline, optimistic-concurrency draft saves, score from saved browser-reported test counts, final read-only result. |
| DSA tracker | Topic, difficulty, search and completion filters; attempt history, solved/attempted/not-started statuses; saved code and test counts in each submitted session. |
| Interview Studio | 29 unique original technical and HR questions, six timed packs, rubrics, reference explanations, follow-up prompts, self-score and submission history. |
| Voice rehearsal | Read questions using the browser's speech synthesis if supported. With explicit microphone permission, optionally record and play up to 3 minutes locally; download if desired. The app never uploads, transcribes or AI-scores audio. |
| Optional AI feedback | Explicit per-answer consent after submission; real Cloudflare Workers AI integration, response-schema validation, separate coaching score, strengths, improvements, follow-up and sample answer. AI is **off by default**, and never simulated. |
| Existing workflow | Learning Hub, Study Plan, Practice Arena remain intact; new pages in sidebar and links from preparation pages. |
| Data | Additive migration 0022 creates three user-scoped tables and indexes; existing records are preserved; included in private personal export. |

### Important distinctions

- Coding scores are calculated in the user's browser and reported to the server; the API validates counts, ownership, question membership and deadlines. **Not a hardened or tamper-proof online judge.** All test cases and reference solutions are visible in the client bundle. The personal practice interface hides references during timed attempts, but this is not a proctored examination. JavaScript only. No arbitrary server-side code execution is provided.
- A WebAssembly interpreter places useful limits and separation on local JavaScript execution, but is not a guarantee against all sandbox or dependency vulnerabilities. Do not expose this as a public multi-tenant execution service or accept untrusted third-party code as a certified submission. Use a dedicated audited remote judge for that requirement.
- Save draft or run tests before leaving a question/attempt; submit saves outstanding local drafts. A server deadline continues to run even if you close the browser and blocks further edits after expiration. An expired attempt retains only previous successful saves. No invisible autosave on every keystroke.
- Interview self-score is manual and unrated/unanswered questions contribute zero. AI coaching is optional and advisory, never a prediction of hiring outcome. AI does not adaptively generate the timed packs or conduct real-time speech conversations. The app does not access a microphone until the user clicks Record and explicitly grants permission; local recording object URLs are revoked when leaving the question.
- The Web SPA security policy now permits same-origin microphone access and WebAssembly compilation; arbitrary host JavaScript eval and inline scripts remain blocked. No camera permissions were enabled.
- Optional AI uses the provider only after the user confirms consent on one submitted text answer. Do not include confidential employer data or sensitive personal information. Requests are limited to 10 per account per UTC day and one inference reservation per session/question, with repeated requests returning stored status/results. Failed/invalid responses produce a failed status, not invented feedback. Pending reservations older than two minutes expire without an automatic retry. The quota is per account, not global provider spending control.

## Local installation

Use Node.js according to the project's .nvmrc and the pinned pnpm version in package.json. With regular registry access:

```bash
pnpm install --frozen-lockfile
pnpm db:migrate:local
pnpm --filter web test:coding-runner
pnpm --filter api test
pnpm --filter api typecheck
pnpm --filter web typecheck
pnpm build
pnpm dev
```

Open the web URL printed by Vite. Use a disposable local account. On the left sidebar:
1. Open **Coding Lab**. Select Two Sum or a triplet/coupon task, write the solve function and click Run test cases. Save and submit to see progress/history.
2. Open Timed assessments. Start the backend coding screen; save the solution or run tests before expiration. Scores are based on public browser tests.
3. Open **Interview Studio**. Choose Backend fundamentals or API, payments & security. Type answers, optionally record audio locally, self-rate, save and finish. Review rubrics and follow-ups afterward.
4. AI coaching is unavailable until a provider is configured. The rest of the app functions without any AI credentials or AI usage.

## Enable genuine optional AI coaching

The backend supports an optional Workers AI binding. This is intentionally not enabled automatically; enabling it can consume Cloudflare AI usage or incur charges according to the account's plan. Review costs, model limits and abuse protection first. For an externally accessible signup-enabled app, apply account-wide rate/billing controls or restrict access before enabling.

In the existing apps/api/wrangler.jsonc:
- Add a top-level AI binding: `"ai": { "binding": "AI" }`.
- Add the following variable to the **existing** vars object without removing any existing vars: `"INTERVIEW_AI_MODEL": "@cf/meta/llama-3.1-8b-instruct"` (or another compatible text-generation model managed by your account).
- Verify model availability and account configuration. Cloudflare's Workers AI binding documentation: https://developers.cloudflare.com/workers-ai/configuration/bindings/
- Cloudflare's model example: https://developers.cloudflare.com/workers-ai/get-started/rest-api/
- Do not store or share production API tokens/passwords in client code or the ZIP. The optional binding avoids needing a browser-side API key.

Workers AI calls can execute remotely even during local development; enable remote bindings only deliberately if testing a real provider. With neither binding nor variable configured, the backend returns an explicit unavailable status and the UI uses curated reference explanations, not a fake AI result. The mocked binding contract and failure/quota paths are covered by automated tests; the real Cloudflare AI service was **not called** in this workspace.

## Deploy safely

1. Keep the currently deployed source and privately back up your production D1 database. Export your ProgressStack account if desired. Review migration 0021 (if not already applied) and new additive 0022.
2. Install dependencies, apply migrations locally, verify test runner, backend tests, build and browser smoke tests. To run new E2E coverage on a suitable machine, install Chromium and execute:
   ```bash
   pnpm --filter web exec playwright install chromium
   pnpm --filter web exec playwright test e2e/smoke/assessment-studio.spec.ts --project=chromium
   ```
3. After checking the correct Cloudflare account/D1 binding and backup, apply pending remote migrations and deploy:
   ```bash
   pnpm db:migrate:remote
   pnpm deploy
   ```
4. Test course progress and existing records, completion statuses, the coding WASM runner under deployed CSP, expired attempts, microphone permission and optional AI feedback. Do not enable the AI binding until you deliberately decide to use it.

## Verification

- Complete API regression suite: **341 passing tests (33 files)**, including five new assessment/interview integration tests with real local D1 and a mocked optional AI binding.
- JavaScript runner: all **120/120** reference cases passed in the actual WASM interpreter; tests also cover incorrect outputs, nonfinite JSON values, missing host fetch/document/process/WebSocket, infinite loop interruption, memory-limit failures, and recovery on a new runtime.
- Both web and API TypeScript checks passed. Production web build passed with one release-sync WASM asset (~507 KiB) and lazy Web Worker bundle. Dependency lockfile preserved all prior dependency resolutions and passed the environment's supply-chain policy check.
- Migration 0022 simulation preserved pre-existing study records and passed foreign-key checks. Local workerd tests applied all migrations.
- Added two Playwright end-to-end test cases for real browser workflow, but Chromium executable was missing in this environment. Browser, microphone on real hardware, live AI provider, external resource link and native mobile UI testing remain pending. The deployed CSP integration has not been browser-tested here.
- No cloud deployment, real AI inference, credentials, browser session storage or production dataset included.

## Scope for future phases

| Pending | Recommendation |
|---|---|
| Server-owned hidden tests, support for TypeScript/Python/SQL execution | Dedicated audited remote judge; enforce quotas and resource isolation. |
| Adaptive AI interview conversation, real speech-to-text and voice-specific evaluation | Add separately with provider choice, explicit consent, cost limits and recording privacy controls. |
| Resume ATS, job matching, bulk company-specific question packs | Career intelligence phase. |
| Automatic timetable generation, rescheduling, adaptive course plan, readiness analytics | Smart planning phase. |
| Native mobile Coding Lab and Interview Studio, production browser QA, backups and monitoring | Release hardening phase. |
