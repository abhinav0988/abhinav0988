# Prompt — Generate a complete ProgressStack mobile app design

Copy everything inside the prompt block below into Figma AI, Galileo, v0, Stitch, ChatGPT, or any UI generator. Attach `docs/COMPLETE_FEATURE_CATALOG.md` if the tool accepts a file. The prompt is also self-contained.

---

```
You are a senior mobile product designer. Design a complete native-feeling mobile app for ProgressStack, a personal career operating system. Cover EVERY feature below. Do not skip a screen. Do not invent features that are not listed.

## Product
One person tracks job search, study, goals, notes, and developer growth. All data is the user’s real data. No fake demo content in empty states — use honest empty copy and an add button.

## Platforms
Design both:
1. iPhone (390 × 844, safe areas, home indicator)
2. Android (360 × 800, status bar + gesture nav)

Same information architecture. Platform-native patterns (iOS large titles / Android top app bar) are fine if navigation stays identical.

## Visual system
- Modern, calm, premium. Not a generic dashboard template.
- Light and dark for every screen.
- Primary accent: indigo/violet gradient on the main action only.
- One type family, clear hierarchy, 8px spacing grid.
- Status chips with distinct colors:
  - pending = amber, complete = green, cancel = slate
  - high = red, medium = amber, low = green
  - rejected/overdue = red, in progress = blue, completed = green
- Icons: one consistent outline set, 24px, aligned to text.
- Minimum touch target 44×44.
- No horizontal page scroll. Cards stack. Tables become lists.
- Forms: label above field, required star, error under field, sticky footer with Cancel + primary Save.

## App shell
Bottom navigation with 5 items:
1. Home (Dashboard)
2. Jobs (Companies, Applications, Interviews)
3. Learn (Study Plan, Daily Log, Resources)
4. Plan (Tasks, Targets, Calendar)
5. More

More contains: Notes, Analytics, Dev Journal group (Dev Dashboard, Code Changes, Daily Journal, Weak Points, Communication), Settings, and the user profile header.

Also design:
- Global search screen (opens from header)
- Notifications sheet
- Create menu (plus button): context-aware add for the current area, plus a full list of create actions

## Screens you must design (all of them)

### Auth
1. Login (email, password, show/hide, remember me, Google, GitHub, forgot password)
2. Sign up (name, email, password)
3. Forgot password
4. Reset password
5. 404

### Home
6. Dashboard with data (KPIs, today’s tasks with pending/complete checkbox, upcoming interviews, study progress vs goal, recent applications, targets, mini calendar, activity)
7. Dashboard empty
8. Dashboard error + Retry
9. Dashboard loading skeletons

### Jobs
10. Companies list + search
11. Company detail
12. Add/Edit company (name, website, industry, size, notes, logo)
13. Applications list with pipeline chips and filters
14. Application detail + timeline + documents
15. Add/Edit application (company, role, source, work mode, job type, location, CTC, dates, next step, priority, tags, notes, status)
16. Change application status sheet
17. Interviews list
18. Interview detail
19. Add/Edit interview (round, mode, datetime, duration, interviewer, link, prep, feedback, status)
20. Attach document sheet

### Learn
21. Study plan list + stats (streak, week, goal %, month hours)
22. Study topic detail with milestones
23. Add/Edit study topic
24. Daily log for a selected day (date switcher, time entries, today’s tasks)
25. Add/Edit daily log (category, start, end, topic, company, important)
26. Resources list (type chips, bookmark, search)
27. Add/Edit resource (type, url, category, topic, duration, file)

### Plan
28. Tasks list grouped: Overdue, Today, Upcoming, No due date
29. Tasks filters: category, priority, status (pending / complete / cancel), search
30. Completed and Cancelled collapsed sections with show/hide
31. Add/Edit task: title, category, priority, status select (pending, complete, cancel), due date, time, duration, linked target
32. Quick add task
33. Targets list with progress and status (in progress, behind, completed, overdue)
34. Target detail + milestones + bump progress
35. Add/Edit target
36. Calendar month
37. Day agenda
38. Add/Edit calendar event
39. Calendar type filters

### Content and insights
40. Notes list (pinned first, categories)
41. Note editor (rich text, category, links, tags, pin)
42. Analytics hub
43. Analytics: applications
44. Analytics: interviews
45. Analytics: study
46. Analytics: targets and time
47. Analytics: personal (journal, communication, code)
48. Analytics empty and error

### Dev Journal (inside More)
49. Dev dashboard (today glance, focus, week chart, streaks, quick actions)
50. Dev dashboard empty
51. Code change list + microservice chips
52. Add/Edit code change (title, service, environment, type, status, sprint, ticket, PR, commit, purpose, notes, files list)
53. Manage microservices
54. Journal week + entry list
55. Add/Edit journal (title, mood, categories, notes, reflection, learned, challenges, next steps with done + due date)
56. Weak points list + progress
57. Add/Edit weak point (levels, confidence, why, root cause, practice plan, review date, actions, milestones, links)
58. Weak point history
59. Communication home with kind tabs: Sentence, Thought, Vocabulary, Speaking, Grammar
60. Communication list + stats (streak, favorites, due review)
61. Add/Edit communication entry (kind-specific fields, favorite, done, review date, tags, optional audio for speaking)

### Settings
62. Settings home
63. Edit profile (avatar, headline, location, roles, bio, links) + profile summary
64. Appearance (theme, color, density, font, motion, contrast)
65. Preferences (timezone, dates, week start, study goal, language, job defaults, dashboard widgets)
66. Notifications (toggles, quiet hours, digest)
67. Connected accounts (Google, GitHub)
68. Change email / password
69. Export data
70. Delete account confirmation

### System states (show at least once, apply pattern everywhere)
71. Form validation errors
72. Offline / network error with Retry
73. Search with results and empty search
74. Notification list + empty
75. Confirm delete dialog

## Interaction rules
- Status on tasks is a select: Pending, Complete, Cancel. Checkbox on the list only toggles Pending ↔ Complete. Cancelled rows are struck through and the checkbox is disabled.
- Pipeline and status changes are one tap + confirm, not a desktop table.
- Deep links: tapping a calendar item or notification opens the matching detail.
- Primary button is always the single gradient action. Secondary is outline.
- Destructive actions are red and require confirm.
- Do not use a permanent left sidebar. Bottom nav + stack navigation only.

## Deliverables
1. Information architecture map
2. User flow: sign up → add company → add application → schedule interview → see it on dashboard and calendar
3. User flow: add study topic → log time → see goal progress
4. User flow: add task as pending → mark complete → cancel another task
5. Every screen listed above, light and dark, iPhone frame
6. Android equivalents for shell, dashboard, tasks, applications, and settings
7. Component sheet: buttons, inputs, selects, chips, cards, list rows, empty, error, sheets, bottom nav
8. Name each frame exactly as the screen number and title above

Do not stop after the dashboard. Finish all 75 screens.
```

---

## How to use it

1. Open `docs/COMPLETE_FEATURE_CATALOG.md` if you want the full field list beside the prompt.
2. Paste the prompt block into your design tool.
3. If the tool has a length limit, run it in three passes and keep the visual system + app shell in every pass:
   - Pass A: screens 1–27 (auth, home, jobs, learn)
   - Pass B: screens 28–48 (plan, notes, analytics)
   - Pass C: screens 49–75 (dev journal, settings, system states)
