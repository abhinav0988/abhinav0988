import { labelOf } from '@progressstack/shared';
import { useMemo } from 'react';
import { isoDate, monthRange } from '@/core/format';
import { StatStrip } from '../common/StatStrip';

interface Window {
  changes: number;
  files: number;
  microservices: number;
}

interface CodeChangeStats {
  total: number;
  thisWeek: Window;
  sprint: Window & { days: number };
  byStatus: { status: string; n: number }[];
}

interface JournalStats {
  byCategory: { category: string; n: number }[];
}

interface CommunicationStats {
  total: number;
  practiced: number;
  dueReview: number;
  vocabularyLearned: number;
}

export function CodeChangeSummary() {
  return (
    <StatStrip<CodeChangeStats>
      path="/code-changes/stats"
      testID="summary-code-changes"
      cards={(d) => [
        { label: 'Total changes', value: d.total, icon: 'git-commit-outline' },
        { label: 'This week', value: d.thisWeek.changes, hint: `${d.thisWeek.files} files`, icon: 'calendar-outline' },
        { label: `Last ${d.sprint.days} days`, value: d.sprint.changes, hint: `${d.sprint.microservices} services`, icon: 'server-outline' },
        { label: 'Deployed', value: d.byStatus.find((s) => s.status === 'deployed')?.n ?? 0, icon: 'rocket-outline' },
      ]}
    />
  );
}

export function JournalSummary() {
  const range = useMemo(() => monthRange(isoDate()), []);
  return (
    <StatStrip<JournalStats>
      path="/journal/stats"
      query={range}
      testID="summary-journal"
      cards={(d) => {
        const top = [...d.byCategory].sort((a, b) => b.n - a.n).slice(0, 3);
        return [
          { label: 'Entries this month', value: d.byCategory.reduce((s, c) => s + c.n, 0), icon: 'journal-outline' },
          ...top.map((c) => ({ label: labelOf(c.category), value: c.n })),
        ];
      }}
    />
  );
}

export function CommunicationSummary() {
  return (
    <StatStrip<CommunicationStats>
      path="/communication/stats"
      testID="summary-communication"
      cards={(d) => [
        { label: 'Total', value: d.total, icon: 'chatbubbles-outline' },
        { label: 'Practiced', value: d.practiced, icon: 'checkmark-done-outline' },
        { label: 'Due for review', value: d.dueReview, icon: 'refresh-outline' },
        { label: 'Words learned', value: d.vocabularyLearned, icon: 'school-outline' },
      ]}
    />
  );
}
