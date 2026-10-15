# Mobile screen inventory

Expo Router routes below exclude layout files and tests. They share native tokens, Screen, Card, Text, Button, fields and sheets. Shared resource templates expand into the existing registry entries.

| Route source | Visual composition / scope |
|---|---|
| `apps/mobile/src/app/(app)/(tabs)/index.tsx` | Native screen with shared primitives |
| `apps/mobile/src/app/(app)/(tabs)/jobs.tsx` | Native screen with shared primitives |
| `apps/mobile/src/app/(app)/(tabs)/more.tsx` | Native screen with shared primitives |
| `apps/mobile/src/app/(app)/(tabs)/schedule.tsx` | Native screen with shared primitives |
| `apps/mobile/src/app/(app)/(tabs)/study.tsx` | Native screen with shared primitives |
| `apps/mobile/src/app/(app)/analytics.tsx` | Native screen with shared primitives |
| `apps/mobile/src/app/(app)/calendar.tsx` | Native screen with shared primitives |
| `apps/mobile/src/app/(app)/dashboard/customise.tsx` | Native screen with shared primitives |
| `apps/mobile/src/app/(app)/dev.tsx` | Native screen with shared primitives |
| `apps/mobile/src/app/(app)/notifications.tsx` | Native screen with shared primitives |
| `apps/mobile/src/app/(app)/r/[resource]/[id].tsx` | Registry-driven list/detail/create/edit template; preserves each resource schema |
| `apps/mobile/src/app/(app)/r/[resource]/edit.tsx` | Registry-driven list/detail/create/edit template; preserves each resource schema |
| `apps/mobile/src/app/(app)/r/[resource]/index.tsx` | Registry-driven list/detail/create/edit template; preserves each resource schema |
| `apps/mobile/src/app/(app)/salary/index.tsx` | Salary cards, charts, inputs and unchanged calculations |
| `apps/mobile/src/app/(app)/salary/market.tsx` | Salary cards, charts, inputs and unchanged calculations |
| `apps/mobile/src/app/(app)/salary/offers.tsx` | Salary cards, charts, inputs and unchanged calculations |
| `apps/mobile/src/app/(app)/salary/practice.tsx` | Salary cards, charts, inputs and unchanged calculations |
| `apps/mobile/src/app/(app)/salary/profile.tsx` | Salary cards, charts, inputs and unchanged calculations |
| `apps/mobile/src/app/(app)/salary/roadmap.tsx` | Salary cards, charts, inputs and unchanged calculations |
| `apps/mobile/src/app/(app)/schedule/agenda.tsx` | Native schedule controls, timelines and existing action handlers |
| `apps/mobile/src/app/(app)/schedule/insights.tsx` | Native schedule controls, timelines and existing action handlers |
| `apps/mobile/src/app/(app)/schedule/missed.tsx` | Native schedule controls, timelines and existing action handlers |
| `apps/mobile/src/app/(app)/schedule/plans.tsx` | Native schedule controls, timelines and existing action handlers |
| `apps/mobile/src/app/(app)/schedule/report.tsx` | Native schedule controls, timelines and existing action handlers |
| `apps/mobile/src/app/(app)/schedule/review.tsx` | Native schedule controls, timelines and existing action handlers |
| `apps/mobile/src/app/(app)/schedule/routines.tsx` | Native schedule controls, timelines and existing action handlers |
| `apps/mobile/src/app/(app)/schedule/task/[id].tsx` | Native schedule controls, timelines and existing action handlers |
| `apps/mobile/src/app/(app)/search.tsx` | Native screen with shared primitives |
| `apps/mobile/src/app/(app)/settings/account.tsx` | Settings cards and existing controls |
| `apps/mobile/src/app/(app)/settings/appearance.tsx` | Settings cards and existing controls |
| `apps/mobile/src/app/(app)/settings/connections.tsx` | Settings cards and existing controls |
| `apps/mobile/src/app/(app)/settings/data.tsx` | Settings cards and existing controls |
| `apps/mobile/src/app/(app)/settings/index.tsx` | Settings cards and existing controls |
| `apps/mobile/src/app/(app)/settings/notifications.tsx` | Settings cards and existing controls |
| `apps/mobile/src/app/(app)/settings/preferences.tsx` | Settings cards and existing controls |
| `apps/mobile/src/app/(app)/settings/profile.tsx` | Settings cards and existing controls |
| `apps/mobile/src/app/(app)/study/board.tsx` | Native screen with shared primitives |
| `apps/mobile/src/app/(app)/study/productivity.tsx` | Native screen with shared primitives |
| `apps/mobile/src/app/(auth)/forgot-password.tsx` | Existing authentication flow, decorative hero and shared fields |
| `apps/mobile/src/app/(auth)/index.tsx` | Existing authentication flow, decorative hero and shared fields |
| `apps/mobile/src/app/(auth)/login.tsx` | Existing authentication flow, decorative hero and shared fields |
| `apps/mobile/src/app/(auth)/signup.tsx` | Existing authentication flow, decorative hero and shared fields |
| `apps/mobile/src/app/+not-found.tsx` | Native screen with shared primitives |

Resource registry: companies, applications, interviews, study topics, daily logs, targets, tasks, notes, resources, calendar events, microservices, code changes, journal, weak points, communication, recurring schedules and salary resources. No new onboarding was added. Native launch splash remains the existing configuration; it has not been redesigned in this pass.
