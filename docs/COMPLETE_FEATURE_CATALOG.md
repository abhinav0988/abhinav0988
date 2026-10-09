# ProgressStack — Complete Feature Catalog

Everything that exists in the website today. Use this as the source of truth when designing a mobile app.

Live site: https://progressstack.blobforges.workers.dev

---

## What the product is

ProgressStack is a personal career OS. One signed-in user tracks job search, study, goals, notes, and developer growth. All data is real and per-user (no demo/fake business data).

---

## Navigation (current website)

### Main
1. Dashboard
2. Companies
3. Applications
4. Interviews
5. Study Plan
6. Daily Log
7. Targets
8. Tasks
9. Analytics
10. Calendar
11. Notes
12. Resources

### Dev Journal
13. Dev Dashboard
14. Code Change Log
15. Daily Journal
16. Weak Points
17. Communication

### Account
18. Settings (profile, appearance, preferences, notifications, connections, data)

### Auth (logged out)
19. Login
20. Sign up
21. Forgot password
22. Reset password
23. 404

### Global chrome (every signed-in screen)
- Sidebar / mobile menu
- Top search
- Command menu (Ctrl/Cmd+K)
- Notifications bell
- Theme (light / dark / system)
- User menu → Settings
- Empty, loading, and error+retry states
- Add/edit sheets and dialogs (`?new=1` and `?id=`)

---

## 1. Authentication

| Capability | Details |
|---|---|
| Sign up | Full name, email, password |
| Log in | Email + password |
| Remember me | Longer session vs browser session |
| Log out | Clears session |
| Forgot password | Request reset |
| Reset password | Token page |
| Google / GitHub | Optional when secrets are configured |
| Rate limits | Signup, login, forgot password |
| Validation errors | Shown on the form |

---

## 2. Dashboard

- Greeting + user name
- KPIs: companies applied, this week, offers, rejected, interviews, upcoming interviews, study today, study month vs goal
- Today’s tasks (checkbox toggles pending ↔ complete)
- Today’s time by category
- Recent applications
- Study topics in progress
- Active targets
- Week time chart
- Upcoming interviews
- Application status donut
- Recent activity
- Mini calendar
- Widget visibility from Settings
- Error + retry

---

## 3. Companies

- List, search, create, edit, delete
- Fields: name (unique per user), website, industry, size, notes, logo upload
- Shows latest application status and counts
- Deleting a company cascades related applications and interviews

---

## 4. Applications

- Pipeline: wishlist → applied → OA → technical → HR → offer → selected / rejected / withdrawn
- Fields: company (or create inline), role, source (LinkedIn, referral, Naukri, Indeed, company site, other), work mode (remote, hybrid, onsite), job type (full time, internship, contract, part time), location, CTC, applied date, next step + next step date, priority, tags, notes, status note
- Filters, search, pagination, stats, timeline
- Documents attached to an application

---

## 5. Interviews

- Linked to an application (or company + role)
- Fields: round (OA, technical, HR, managerial, final), mode (online, onsite), date/time, duration, interviewer, meeting link, prep notes, feedback, status (upcoming, completed, selected, rejected, cancelled), priority, tags
- Stats
- Appears on dashboard and calendar
- Documents attached to an interview

---

## 6. Study Plan

- Topics: name, category (backend, frontend, system design, DSA, devops/cloud, databases, testing, soft skills, other), status (not started, in progress, completed), estimated hours, start date, target date, milestones
- Stats: streak, this week, daily goal %, month hours, hours by topic
- Upcoming study tasks
- Search and filters

---

## 7. Daily Log

- Date navigator (previous / next day)
- Log entry: category (study, job search, interview prep, other), start time, end time, duration, description, linked topic, linked company, important flag
- Today’s tasks on the same page (complete / pending)
- Feeds study KPIs, streaks, and analytics

---

## 8. Targets

- Create, edit, delete, bump progress
- Fields: title, category (job search, study, interview, projects, personal), type (count or hours), period (daily, weekly, monthly, custom), target value, current value, start date, target date, priority, auto-track, milestones
- Status (derived): in progress, completed, behind, overdue
- Charts by category and month
- Upcoming deadlines
- Deep link `?id=` opens the editor
- Deadlines also appear on the calendar

---

## 9. Tasks

- Quick add for today
- Create / edit / delete
- Fields: title, category (application, study, career, interview, personal), priority (low, medium, high), **status (pending, complete, cancel)**, due date, time, duration, linked target
- Groups: overdue, today, upcoming, no due date
- Show/hide completed and cancelled
- Filters: category, priority, status, search
- Checkbox toggles pending ↔ complete (disabled when cancelled)
- Status badge on each row
- Due-today reminders

---

## 10. Analytics

Sections (charts + numbers, date range, CSV export):

- Overview
- Applications
- Interviews
- Study
- Activity
- Targets
- Time
- Personal (journal, communication, code changes)

Each section has loading, empty, and error+retry.

---

## 11. Calendar

- Month view
- Manual events: title, type (application, interview, study, personal, follow-up, task), start, end, description
- Also shows derived items:
  - Interviews
  - Application applied dates
  - Follow-ups
  - Tasks (cancelled tasks hidden)
  - Study logs
  - Target deadlines
  - Study topic deadlines
- Filter by type
- Tap an item opens the related screen (`?id=` where supported)

---

## 12. Notes

- List with pin, search, category filter
- Categories: study, interview, company, personal, ideas
- Rich text editor
- Optional links: company, application, study topic
- Tags
- Deep link `?id=`

---

## 13. Resources

- Types: video, article, PDF, link
- Categories: backend, system design, devops/cloud, interview prep, career/jobs, others
- Fields: title, URL (http/https only), topic, duration, bookmark, notes, tags, optional file
- Stats
- “Add to study plan”
- Search and filters

---

## 14. Dev Dashboard

Dark aggregate screen:

- Today at a glance: code changes, study minutes, tasks done/total, journal, weak-point practice, communication
- Today’s focus list (overdue tasks, due today, weak-point reviews, communication reviews, study gap, missing journal)
- Week stats and charts (by day, microservice, environment)
- Streaks: coding, study, journaling, communication, task completion
- Recent code changes, journal, weak points, upcoming tasks, goals
- Quick actions: add code change, journal, weak point, communication, study log, task
- Empty states with CTAs
- Error + retry

---

## 15. Code Change Log

- Microservices: create, rename, delete
- Code change fields: title, microservice, environment (dev, UAT, prod), change type (feature, bug, chore, refactor), status (in progress, in review, completed, deployed), sprint, ticket, PR link, commit hash, commit message, purpose, additional notes, changed-at time, tags
- Files: path, kind (added, modified, deleted, renamed), additions, deletions, note, optional diff text
- Stats: total, this week, sprint
- List, search, edit, delete

---

## 16. Daily Journal

- Week navigator
- Entry: date, title, mood, categories, main notes, reflection summary, tags
- Items: learned, challenges, next steps (next steps have done + due date)
- Optional link to a code change
- Summary: streak, mood, category counts (no invented hours)
- Create, edit, delete

---

## 17. Weak Points

- Title, category, priority, status, progress
- Current level, target level, confidence
- Why it matters, root cause, success criteria, action plan
- Identified source (type + text), practice method, time commitment, review frequency, next review date
- Nested: action items, milestones, typed links (journal, resource, task, topic)
- Practice logs and history / improvement
- Stats

---

## 18. Communication practice

Kinds:

- Sentence
- Thought
- Vocabulary
- Speaking
- Grammar

Shared: title, body, status, priority, difficulty, confidence, source, favorite, done, entry date, next review date, duration, tags, links to weak point / journal / study topic / task / interview

Kind-specific extras (examples): part of speech, example sentence, speaking audio upload, grammar notes

Stats: totals, practiced, favorites, due review, streak  
List filters, search, speak button, edit, delete

---

## 19. Global search and notifications

### Search
- Command menu and top search
- Finds companies, applications, interviews, topics, notes, resources, code changes, journal, and more
- Opens the matching screen

### Notifications
- Bell list, mark one read, mark all read
- Created by hourly job:
  1. Interview in the next 24 hours
  2. Application follow-up due today or tomorrow
  3. Overdue targets
  4. Tasks due today (pending only)
- Respects reminder toggles, quiet hours, and digest frequency (hourly / daily / weekly)

### Activity
- Recent created/completed actions on the dashboard

---

## 20. Settings

### Profile
Name, headline, location, experience, current role, target role, career goal, bio, social links, avatar upload  
Profile summary cards: career, learning, productivity, personal development, active targets

### Appearance
Theme (light / dark / system), primary color, density, font size, sidebar style, reduce motion, high contrast

### Preferences
Timezone, date format, time format, week start, daily study goal, language (en, hi, es, fr, de, pt — UI strings are still English), default job type / work mode / location / CTC, dashboard widget toggles

### Notifications
Interview, follow-up, target, and task reminder toggles; quiet hours; digest frequency

### Connections
Link or disconnect Google / GitHub (cannot remove the last sign-in method)

### Account
Change email, change or set password, re-auth for sensitive actions

### Data
Export CSV (and JSON) of your data  
Delete account (password or fresh sign-in) — wipes data and files

---

## 21. Shared behaviors every screen must keep

- Signed-in only (except auth pages)
- Your data only (another user’s id looks like “not found”)
- Create and edit in a sheet or full-screen form
- Required labels, validation errors, Cancel and Save
- Loading skeletons
- Empty states with a clear add action
- Errors with Retry
- Search debounce
- Filters that do not clip on a phone
- Dates and times in the user’s timezone
- Light and dark theme
- Touch targets large enough for a thumb

---

## Status values (do not invent new ones)

| Area | Values |
|---|---|
| Application | wishlist, applied, oa, technical, hr, offer, selected, rejected, withdrawn |
| Interview | upcoming, completed, selected, rejected, cancelled |
| Study topic | not_started, in_progress, completed |
| Target | in_progress, completed, behind, overdue |
| Task | pending, complete, cancel |
| Priority | low, medium, high |
| Code change | in_progress, in_review, completed, deployed |
| Environment | dev, uat, prod |
| Communication kinds | sentence, thought, vocabulary, speaking, grammar |

---

## Out of scope for design

Do not add features that are not in this catalog (chat, social feed, payments, multi-user teams, AI chat). Language strings stay English even if a language preference exists.
