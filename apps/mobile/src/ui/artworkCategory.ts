const aliases: Record<string, string> = {
  study: 'study-plan', topics: 'study-plan', 'study-topics': 'study-plan',
  logs: 'daily-log', 'daily-logs': 'daily-log',
  'code-change': 'code-changes', 'journal-entries': 'journal',
  microservices: 'code-changes', 'weak-point': 'weak-points',
  'salary-offers': 'salary-intelligence',
};

export const artworkCategory = (category: string) => aliases[category] ?? category;
