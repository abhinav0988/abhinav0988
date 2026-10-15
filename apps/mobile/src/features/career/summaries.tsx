import { StatStrip } from '../common/StatStrip';

interface ApplicationStats {
  total: number;
  statusCounts: Record<string, number>;
  newThisMonth: number;
}

interface InterviewStats {
  total: number;
  statusCounts: Record<string, number>;
  upcomingNext7Days: number;
}

const sum = (counts: Record<string, number>, keys: string[]) => keys.reduce((s, k) => s + (counts[k] ?? 0), 0);

export function ApplicationSummary() {
  return (
    <StatStrip<ApplicationStats>
      path="/applications/stats"
      testID="summary-applications"
      cards={(d) => [
        { label: 'Total', value: d.total, icon: 'document-text-outline' },
        { label: 'New this month', value: d.newThisMonth, icon: 'add-circle-outline' },
        { label: 'In progress', value: sum(d.statusCounts, ['applied', 'oa', 'technical', 'hr']), icon: 'hourglass-outline' },
        { label: 'Offers', value: sum(d.statusCounts, ['offer', 'selected']), icon: 'trophy-outline' },
      ]}
    />
  );
}

export function InterviewSummary() {
  return (
    <StatStrip<InterviewStats>
      path="/interviews/stats"
      testID="summary-interviews"
      cards={(d) => [
        { label: 'Total', value: d.total, icon: 'people-outline' },
        { label: 'Next 7 days', value: d.upcomingNext7Days, icon: 'calendar-outline' },
        { label: 'Completed', value: sum(d.statusCounts, ['completed', 'selected', 'rejected']), icon: 'checkmark-done-outline' },
        { label: 'Selected', value: d.statusCounts.selected ?? 0, icon: 'trophy-outline' },
      ]}
    />
  );
}
