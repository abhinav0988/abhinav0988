# Phase 5 — Career Intelligence

## Start here

Web sidebar → Career → Career Intelligence. Also available from Applications, Interviews and the application row action "Prepare for role." Role matching, preparation plans, follow-ups and career analytics are integrated into the existing account. Salary Intelligence, Revision Center, Coding Lab and Interview Coach remain intact.

### Role matching and resume

- Select an already analyzed resume from Salary Intelligence (up to 20 recent records), or add one by pasting text or extracting a PDF in the browser. File size limit 10 MB; no OCR for scanned/image-based resumes. Text is capped at 60,000 characters; inspect/clean the extracted text before saving. The new screen sends only text and a label to the existing private resume API, not the PDF file itself. Existing resumes can be managed in Salary Intelligence.
- Link to an existing application, select a saved job description from Salary Intelligence (up to 50 recent job posts), or paste a job description of 30–20,000 characters with company and role. When a linked application is selected, its company/role take precedence; a linked job post must not belong to a different application. A pasted description can override the selected saved job post. Remove confidential or unnecessary personal data.
- Preview a transparent ATS-style text match. The catalogue extends the existing salary skill catalogue with SQL, Swagger/OpenAPI, Python, React/Next.js, DSA, payments, OAuth, Git, Linux, observability and additional role skills. It detects explicit mentions using bounded regular expressions. Recognized mentions are not guaranteed to be mandatory requirements; it does not interpret all synonyms, negation, preferred vs required language, experience thresholds, degrees or company-specific criteria.
- Keyword coverage = number of recognized JD skills found in the resume / all recognized JD skills x 100. Evidence score = weighted coverage (work-experience section 1.0, project section 0.7, mention elsewhere 0.4, not found 0). Both are null/unavailable when no supported skills are found. These are local heuristics, not a genuine third-party ATS rating, employment verification or hiring probability. Resume checks look for standard section headings and a simple numeric-impact signal. They do not inspect PDF formatting or authenticate claims; never invent skills or metrics.
- The report includes prioritized gap evidence, original bank questions plus role/skill-specific template prompts, reference/checklist answers and a 3-, 5- or 7-day prep plan. The plan focuses on highest-priority detected skills with up to two per day and a final mock. Other skills remain visible in the full report. It does not retrieve actual employer questions or automatically research a company. Prepared questions are original practice prompts.

### Save and practice

- Click Save preparation plan after preview. The server recomputes and verifies the reviewed snapshot's hash; if source inputs changed, preview again. Request IDs prevent duplicate saves. A plan stores company/role and JD snapshot, derived skill evidence, original practice questions and checklist, plus references to the canonical source records. It does not duplicate raw resume text or resume evidence snippets. Deleting a source resume/application/job post nulls its reference; the derived snapshot remains until you delete it.
- Open a saved plan and check off preparation days. Archive/restore or explicitly delete the plan. Deleting or archiving the plan does not delete source records or already created native tasks. Checkmarks are self-tracked and do not automatically mark My Schedule tasks complete.
- Optionally choose a start date from today through the next 180 days and explicitly schedule all plan days. A retry-safe ID per plan/day creates one native interview-preparation task (60 minutes per preparation day, 90 for the final mock). Existing task dates/status are not overwritten: use My Schedule to edit, reschedule or remove them. Adding tasks does not reset the existing 30-day course.
- Open role in Interview Coach from a saved plan. Click Use role & skills to fill the custom target role and detected skill labels; full resume and JD are not copied into the coach. The coach still uses its original six-turn experience and separate optional AI model/consent. Phase 5 performs no new AI calls.

### Follow-ups and analytics

- Follow-ups tab shows overdue, due-today and next-14-day counts plus up to 100 closest pending follow-ups. Set/reschedule or clear the existing application next step/date. This updates the same fields already used by the Calendar and existing notification workflow. Terminal selected/rejected/withdrawn applications are excluded. Stale updates are rejected.
- Reminder delivery uses the existing application calendar/notification system. Scheduled Worker crons were disabled in the baseline to protect the D1 budget, and remain disabled. Phase 5 adds an in-app queue, not automatic email, SMS, push or re-enabled background cron.
- Dashboard uses actual current application status counts and recorded job-interview outcome counts. These are not a historical conversion funnel. Practice performance summarizes up to 30 completed/expired sessions per module: browser-reported coding score %, fixed interview self-assessment %, adaptive AI coaching /10 and adaptive self-score /10 (separate, with sample counts). Adaptive topic data includes only rated answers. No hiring outcome or score guarantee.
- The dashboard uses up to 150 recently updated applications for the selection menu, 100 latest saved plans, 20 recent resumes and 50 recent saved job posts. Existing canonical application and interview pages retain all their original list/search tools.

## Data and privacy

Migration 0025 creates career_plans with user scope, foreign keys, versioned checklist/archive, request deduplication, and snapshot content. It does not modify or delete existing tables/records. Application follow-ups intentionally update only next_step, next_step_date and updated_at after explicit user action. Plan schedules create native tasks. All new plan records participate in account export and cascade on account deletion. No live credentials, production records, actual company assessment content or paid AI inference included. No third-party job scraping.

## Safe deployment

- Use the existing pinned Node/pnpm workflow. Back up the current project and D1 database before local/staging upgrade.
- Apply local pending migrations with pnpm db:migrate:local and run pnpm --filter api test, API/web typechecks and pnpm build. Use a disposable account.
- Browser smoke test: pnpm --filter web exec playwright test --project=chromium e2e/smoke/career-intelligence.spec.ts (after installing Chromium and starting the local app as documented).
- Verify actual resume text extraction, match preview, saved plan/checklist, role prefill, scheduling and follow-up calendar in staging. Then apply pending production migration(s) with pnpm db:migrate:remote to the reviewed database before deploying the Worker via the existing deployment workflow. Do not reset or reseed production.
- Web UI only for new functionality; existing mobile source is preserved. No live site deployment or background reminders enabled during this source release.
