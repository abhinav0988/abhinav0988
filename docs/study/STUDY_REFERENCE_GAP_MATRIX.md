# Study reference gap matrix — 21 October 2026

The primary reference is the user-attached 1536×1024 nine-layout board. This audit distinguishes present implementation, actual interactions and missing acceptance. No route is marked complete merely because it renders.

## 1. Web dashboard

- Existing web: `/study-plan` → StudyDashboard.
- Existing Android: Study tab.
- Backend support: topics/stats, Schedule items/tasks, Targets, Notes, Resources, timer, practice.
- Design implementation: Six KPIs, vector hero, four-column layout, timeline, chart periods, subject progress, actions, current topic and deadlines.
- Missing elements/operations or qualifications: Equivalent hero rather than identical artwork; existing shell geometry retained.
- Shared records: Canonical topics/milestones; Tasks; Daily Log; Targets; attempts.
- Required integrations: preserve these same IDs across clients; no duplicate time or task creation.
- Actual evidence: Browser create/capture/runtime/canonical JSON; related Playwright smoke regressions. See [parity report](STUDY_REFERENCE_PARITY.md) and the linked JSON evidence for current statuses.

## 2. Android dashboard

- Existing web: StudyDashboard equivalents.
- Existing Android: StudyDashboardScreen / Study tab.
- Backend support: topics/stats, Schedule items.
- Design implementation: Today/Week/Month, ring, streak/topic/overall summaries, plan and quick navigation.
- Missing elements/operations or qualifications: Native bottom navigation and scrolling differ from miniature board.
- Shared records: Same topics, Daily Log and Tasks as web.
- Required integrations: preserve these same IDs across clients; no duplicate time or task creation.
- Actual evidence: Android initial and capture evidence; native runtime capture results. See [parity report](STUDY_REFERENCE_PARITY.md) and the linked JSON evidence for current statuses.

## 3. Add Study Task

- Existing web: StudyTaskForm sheet.
- Existing Android: /study/task.
- Backend support: retry-safe /tasks/study-session.
- Design implementation: Topic/subtopic, date/time, duration, type, notes, reminder, Save.
- Missing elements/operations or qualifications: Activity type is encoded in canonical title; reminder delivery is not verified by toggle.
- Shared records: One canonical Task keyed by operationId; Schedule and Calendar derive it.
- Required integrations: preserve these same IDs across clients; no duplicate time or task creation.
- Actual evidence: Android canonical results and browser canonical retry/delete test. See [parity report](STUDY_REFERENCE_PARITY.md) and the linked JSON evidence for current statuses.

## 4. Topic list

- Existing web: Existing StudyPlanLibrary.
- Existing Android: /study/topics.
- Backend support: /study-topics with milestones.
- Design implementation: Search, saved category filters, subject icons, subtopic counts and progress.
- Missing elements/operations or qualifications: Native horizontal filters and existing add editor.
- Shared records: Study topics/milestones only.
- Required integrations: preserve these same IDs across clients; no duplicate time or task creation.
- Actual evidence: Actual native web-created topic reading; list screenshot. See [parity report](STUDY_REFERENCE_PARITY.md) and the linked JSON evidence for current statuses.

## 5. Topic details

- Existing web: Existing TopicDrawer/editor.
- Existing Android: /study/topic.
- Backend support: topics, milestones, Notes, saved topic resourceLinks.
- Design implementation: Overview/Subtopics/Notes, counts, progress, completion, resource/history links.
- Missing elements/operations or qualifications: Saved resource URLs are selectable; no new resource records.
- Shared records: Canonical topic/milestone IDs and topic-linked Note IDs.
- Required integrations: preserve these same IDs across clients; no duplicate time or task creation.
- Actual evidence: Native initial/canonical results; browser native-update verification. See [parity report](STUDY_REFERENCE_PARITY.md) and the linked JSON evidence for current statuses.

## 6. Study timer

- Existing web: StudyTimer sheet.
- Existing Android: /study/timer.
- Backend support: /study-timer plus Tasks and deterministic Daily Log.
- Design implementation: Circular elapsed progress, start/pause/resume/complete, focus/short/long break, goal.
- Missing elements/operations or qualifications: Persistent original database migration awaits approval; disposable runtime is available.
- Shared records: Task owns focus time; timer-controls table owns mode/version/break time.
- Required integrations: preserve these same IDs across clients; no duplicate time or task creation.
- Actual evidence: Six Study API tests, actual browser reload recovery, Android runtime results. See [parity report](STUDY_REFERENCE_PARITY.md) and the linked JSON evidence for current statuses.

## 7. Study Notes

- Existing web: Canonical Notes page/editor.
- Existing Android: /study/notes.
- Backend support: /notes with topicId.
- Design implementation: Title, topic, multiline editor, Save and existing history/edit/delete navigation.
- Missing elements/operations or qualifications: Dedicated editor uses the existing Markdown adapter for supported headings, marks and lists; there is no rich toolbar.
- Shared records: Same canonical Note records on both clients.
- Required integrations: preserve these same IDs across clients; no duplicate time or task creation.
- Actual evidence: Actual native save and browser same-ID verification; native component tests. See [parity report](STUDY_REFERENCE_PARITY.md) and the linked JSON evidence for current statuses.

## 8. Practice Test

- Existing web: StudyPractice sheet.
- Existing Android: /study/practice.
- Backend support: study-practice tests/attempts, Weak Points.
- Design implementation: Authored bank, option state, question counter, previous/next, submit/results/review.
- Missing elements/operations or qualifications: Prepared new contracts are needed because no equivalent practice bank existed; persistent migration approval outstanding.
- Shared records: New authored content and immutable attempt snapshots link canonical topics/Weak Points.
- Required integrations: preserve these same IDs across clients; no duplicate time or task creation.
- Actual evidence: API grading/ownership/stale-write tests; actual browser submission/review; Android runtime results. See [parity report](STUDY_REFERENCE_PARITY.md) and the linked JSON evidence for current statuses.

## 9. Progress & Goals

- Existing web: Study dashboard chart/goals and existing Targets.
- Existing Android: /study/progress.
- Backend support: stats, topics, attempts, Targets.
- Design implementation: Hours/topics/tests/goals, period filters, real chart/goal comparisons and Targets navigation.
- Missing elements/operations or qualifications: Full native goal-edit/delete UI run is not established.
- Shared records: Daily Log durations, canonical topic progress, saved attempts and Targets.
- Required integrations: preserve these same IDs across clients; no duplicate time or task creation.
- Actual evidence: Android progress screenshots, Targets browser runtime, API/native regression tests. See [parity report](STUDY_REFERENCE_PARITY.md) and the linked JSON evidence for current statuses.

All layouts reuse existing Study Plan, My Schedule, Daily Log, Targets, Notes, Resources, Weak Points and Calendar. The prepared migration adds only authored practice content/attempts and task-bound timer controls. Only disposable test storage was initialized; existing persistent data is unchanged.
