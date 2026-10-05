# ProgressStack — Feature list

Everything the app ships today, grouped by area. Live at [progressstack.blobforges.workers.dev](https://progressstack.blobforges.workers.dev).

For the frontend → API → DB → tests → dynamic-status map, see [COMPLETE_FEATURE_ANALYSIS.md](./COMPLETE_FEATURE_ANALYSIS.md).

---

## Platform

| Feature | What you get |
| --- | --- |
| Single Cloudflare Worker | API (Hono) + React SPA from one deploy |
| D1 database | Per-user data in SQLite at the edge |
| R2 file storage | Avatars, logos, and uploads |
| Shared Zod schemas | Same validation on API and forms |
| Dark / light / system theme | Instant theme + primary color |
| Responsive shell | Sidebar (expanded / collapsed), mobile menu, command search |
| Global search (Ctrl/Cmd+K) | FTS5 search across companies, applications, topics, notes, and more |
| In-app notifications | Bell menu; hourly cron creates reminders |
| Activity feed | Recent actions on the dashboard |
| CSV export | Download your data from Settings |
| Account delete | Full wipe with password / re-auth confirmation |

---

## Authentication & account

| Feature | What you get |
| --- | --- |
| Email + password signup / login | PBKDF2 password hashing, httpOnly session cookie |
| Remember me | Longer session vs browser session |
| Rate limiting | Login, signup, re-auth, and forgot-password throttles (D1-backed) |
| Google / GitHub OAuth | Optional; enable with Worker secrets ([setup guide](./OAUTH_SETUP.md)) |
| Link / unlink providers | Connect accounts in Settings; last-login-method protected |
| Fresh re-auth | OAuth-only accounts re-sign-in for sensitive changes |
| Change email / password | Confirmed with current password or fresh OAuth session |
| Forgot / reset password | Token-based reset pages; email via Resend when configured |
| Auth capabilities API | UI knows which OAuth / reset options are live |

---

## Job search

### Companies
- Create, edit, delete companies (unique name per user)
- Logo upload, website, industry, size, notes
- List with latest application status and counts

### Applications
- Pipeline statuses: wishlist → applied → OA → technical → HR → offer / selected / rejected / withdrawn
- Company link (or create company inline), role, source, work mode, job type, location, CTC, dates, tags, notes
- Status updates with optional note
- Filters, search, ownership isolation

### Interviews
- Linked to applications (or company + role)
- Round, mode (online / onsite), schedule, duration, interviewer, meeting link, prep, feedback, status
- Shows on dashboard upcoming list and calendar

### Documents
- Attach files to applications / interviews via uploads API

---

## Learning & productivity

### Study plan
- Topics with category, status, milestones, target dates
- Live stats: streak, week activity, daily goal %, month hours, hours by topic
- Upcoming study tasks

### Daily log
- Timed sessions (study, job search, interview prep, other)
- Link to topic and/or company
- Feeds dashboard study KPIs and streaks

### Targets
- Count or hours goals; periods (daily / weekly / monthly / custom)
- Auto status: in progress / behind / completed / overdue
- Progress rings on profile; deadlines on calendar

### Tasks
- Checklist with category, priority, due date/time, duration
- Link to a target; complete from dashboard or Tasks page
- Due-today reminders via cron

---

## Content

### Calendar
- Manual events plus derived items: interviews, tasks, application follow-ups, target / study deadlines
- Range filters by type

### Notes
- Rich text (TipTap JSON)
- Categories; optional links to company, application, or topic

### Resources
- Videos, articles, PDFs, links
- Category, topic link, duration estimate, https URLs only

### Tags
- Shared tags across applications, interviews, topics, logs, targets, notes, resources, journal

---

## Analytics & dashboard

### Dashboard
- KPIs: applications, offers, interviews, study today / month vs goal
- Upcoming interviews and tasks
- Mini calendar, activity feed, widget visibility preferences
- Error state with retry

### Analytics
- Overview, applications, interviews, study, activity, targets, time, personal
- Date ranges, funnels, charts, top companies, insights
- Per-section loading / error / retry

---

## Dev journal

### Dev dashboard
- Aggregate-only view: today at a glance, focus list, week stats, streaks, recent activity, microservice/env charts, study + communication + tasks/goals
- Quick actions into Add screens (`?new=1`); empty states with CTAs

### Code change log
- Microservices registry
- Changes: title, purpose, type, environment, status, sprint, ticket, PR, commit hash/message, notes, tags, files (kind including renamed, lines, note, optional diff text)
- Stats for profile / analytics

### Daily journal
- Title, mood, categories, main notes, reflection summary, tags
- Learned / challenges / next steps (next steps support done + due date)
- Optional link to a code change
- Summary stats (no invented hours)

### Weak points
- Expanded planner: levels, confidence, why/root cause, practice plan, review cadence
- Nested action items, milestones, typed links; practice logs with history / improvement

### Communication practice
- Server-backed typed entries: sentence, thought, vocabulary, speaking, grammar
- Kind-specific fields, review dates, tags, favourites/done, optional speaking audio metadata (R2 upload)
- Server stats (totals, practiced, favorites, due review, streak)

---

## Profile & settings

### Profile
- Name, headline, location, experience, roles, career goal, bio, social links, avatar
- Profile summary: career, learning, productivity, personal development, active targets

### Preferences
- Timezone, date / time format, week start, daily study goal
- Language (en, hi, es, fr, de, pt) — sets document language
- Application defaults (job type, work mode, location, CTC)
- Dashboard widget toggles

### Appearance
- Theme, primary color, density, font size, sidebar style
- Reduce motion, high contrast

### Notifications
- Toggles: interview, follow-up, target, task reminders
- Quiet hours (local timezone window)
- Digest frequency: hourly / daily / weekly (09:00 local; weekly uses week-start day)

### Connections
- Google / GitHub link and disconnect

### Data & privacy
- Export CSV entities
- Delete account (password or fresh OAuth)

---

## Automation (hourly cron)

Creates idempotent in-app notifications for:

1. Interviews in the next 24 hours  
2. Application follow-ups due today / tomorrow  
3. Overdue targets  
4. Tasks due today  

Also cleans expired sessions, rate-limit rows, used/expired password-reset tokens, and old read notifications. Respects per-user reminder toggles, quiet hours, and digest frequency.

---

## Security highlights

See [SECURITY.md](./SECURITY.md) for full detail.

- Session tokens hashed at rest; rotate on credential change  
- Ownership on every row (same 404 for missing vs other user)  
- Strict input validation (dates, ranges, http(s) URLs, file key prefixes)  
- SPA CSP and security headers  
- Sandboxed SVG downloads  

---

## Optional / needs configuration

| Capability | How to enable |
| --- | --- |
| Google / GitHub login buttons | `wrangler secret put` client id + secret ([OAUTH_SETUP.md](./OAUTH_SETUP.md)) |
| Password-reset emails | `RESEND_API_KEY` + `EMAIL_FROM` |
| Full UI translation | Language preference saves today; strings are still English |

---

## Tech stack (quick)

React 19 · Vite · Tailwind v4 · TanStack Query · Recharts · TipTap · Hono · Drizzle · Cloudflare Workers / D1 / R2 · Vitest (workerd)
