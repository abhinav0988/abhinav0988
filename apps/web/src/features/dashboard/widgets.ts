/** Dashboard widgets the user can toggle in Settings > Preferences. */
export const DASHBOARD_WIDGETS = [
  { key: 'kpis', label: 'Key metrics' },
  { key: 'schedule', label: "Today's schedule" },
  { key: 'studyGoal', label: 'Study goal' },
  { key: 'quickActions', label: 'Quick actions' },
  { key: 'recentApplications', label: 'Recent applications' },
  { key: 'topics', label: 'Study topics progress' },
  { key: 'targets', label: 'Active goals' },
  { key: 'timeDistribution', label: 'Time distribution' },
  { key: 'upcomingInterviews', label: 'Upcoming interviews' },
  { key: 'statusChart', label: 'Application status' },
  { key: 'calendar', label: 'Calendar' },
  { key: 'activities', label: 'Recent activities' },
] as const;
