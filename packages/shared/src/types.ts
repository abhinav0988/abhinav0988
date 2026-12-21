import type { ApplicationStatus, CalendarEventType, CalendarItemType, TaskStatus } from './enums';

export interface ListResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  avatarKey: string | null;
  /** False for accounts created through Google/GitHub that never set a password. */
  hasPassword: boolean;
  headline: string | null;
  location: string | null;
  currentRole: string | null;
  targetRole: string | null;
  experience: string | null;
  careerGoal: string | null;
  bio: string | null;
  socialLinks: Record<string, string | null> | null;
  createdAt: number;
}

export interface Preferences {
  theme: 'light' | 'dark' | 'system';
  primaryColor: string;
  language: string;
  timezone: string;
  dateFormat: string | null;
  weekStart: 'monday' | 'sunday';
  dailyStudyGoalMin: number;
  dashboardWidgets: Record<string, boolean> | null;
  applicationDefaults: Record<string, string> | null;
  notificationSettings: Record<string, boolean> | null;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  notificationFrequency: 'hourly' | 'daily' | 'weekly';
  timeFormat: '12h' | '24h';
  density: 'compact' | 'comfortable' | 'spacious';
  fontSize: 'small' | 'medium' | 'large';
  sidebarStyle: 'expanded' | 'collapsed';
  reduceMotion: boolean;
  highContrast: boolean;
}

interface Owned {
  id: string;
  createdAt: number;
}
interface Tagged {
  tags: string[];
}

export interface Company extends Owned {
  name: string;
  logoKey: string | null;
  website: string | null;
  industry: string | null;
  size: string | null;
  notes: string | null;
  updatedAt: number;
}

export interface CompanySummary extends Company {
  applicationCount: number;
  interviewCount: number;
  offerCount: number;
  latestStatus: ApplicationStatus | null;
  latestRole: string | null;
  latestLocation: string | null;
  latestAppliedDate: string | null;
  latestApplicationId: string | null;
  nextStep: string | null;
  nextStepDate: string | null;
  progress: number | null;
}

export interface Application extends Owned, Tagged {
  companyId: string;
  companyName: string;
  companyLogoKey: string | null;
  companyWebsite: string | null;
  role: string;
  location: string | null;
  workMode: string | null;
  jobType: string | null;
  status: ApplicationStatus;
  appliedDate: string | null;
  nextStep: string | null;
  nextStepDate: string | null;
  jobUrl: string | null;
  expectedCtc: string | null;
  source: string | null;
  priority: string | null;
  progress: number | null;
  notes: string | null;
  updatedAt: number;
}

export interface ApplicationEvent {
  id: string;
  applicationId: string;
  fromStatus: string | null;
  toStatus: string | null;
  note: string | null;
  occurredAt: number;
}

export interface Interview extends Owned, Tagged {
  applicationId: string;
  companyName: string;
  companyLogoKey: string | null;
  role: string;
  round: string;
  mode: string;
  scheduledAt: number;
  durationMin: number | null;
  interviewer: string | null;
  meetingLink: string | null;
  prepTopics: string | null;
  preparation: string | null;
  feedback: string | null;
  status: string;
  notes: string | null;
}

export interface DocumentFile extends Owned {
  applicationId: string | null;
  interviewId: string | null;
  kind: string | null;
  fileName: string;
  r2Key: string;
  size: number | null;
  mime: string | null;
}

export interface StudyMilestone {
  id: string;
  topicId: string;
  title: string;
  done: boolean;
  dueDate: string | null;
  sort: number | null;
}

export interface StudyTopic extends Owned, Tagged {
  updatedAt?: number;
  name: string;
  category: string;
  description: string | null;
  icon: string | null;
  priority: string | null;
  status: string;
  startDate: string | null;
  targetDate: string | null;
  estimatedHours: number | null;
  planningRole?: 'standalone' | 'day' | 'rollup' | 'reference';
  dailyGoalHours: number | null;
  daysPerWeek: number | null;
  resourceLinks: string[] | null;
  notes: string | null;
  completedMinutes: number;
  milestones?: StudyMilestone[];
}

export interface DailyLog extends Owned, Tagged {
  logDate: string;
  startTime: string;
  endTime: string;
  durationMin: number;
  category: string;
  topicId: string | null;
  topicName?: string | null;
  companyId: string | null;
  companyName?: string | null;
  description: string;
  progress: number | null;
  important: boolean;
}

export interface TargetMilestone {
  id: string;
  targetId: string;
  title: string;
  done: boolean;
  sortOrder: number;
  createdAt: number;
}

export interface Target extends Owned, Tagged {
  title: string;
  description: string | null;
  category: string;
  type: 'count' | 'hours';
  period: string | null;
  targetValue: number;
  currentValue: number;
  startDate: string;
  targetDate: string;
  priority: string | null;
  status: string;
  autoTrack: boolean;
  notes: string | null;
  milestones?: TargetMilestone[];
}

export interface Task extends Owned {
  title: string;
  category: string | null;
  priority: string | null;
  dueDate: string | null;
  dueTime: string | null;
  durationMin: number | null;
  status: TaskStatus;
  done: boolean;
  targetId: string | null;
  studyTopicId: string | null;
  startedAt?: number | null;
  actualMin?: number;
  completedAt?: number | null;
  skipReason?: string | null;
  missCount?: number;
  notes?: string | null;
  recurrenceId?: string | null;
  originalDueDate?: string | null;
}

export interface CalendarEventRow extends Owned {
  title: string;
  type: CalendarEventType;
  startsAt: number;
  endsAt: number | null;
  description: string | null;
}

/** Unified calendar item returned by GET /api/calendar. */
export interface CalendarItem {
  id: string;
  source: 'interview' | 'application' | 'task' | 'study' | 'event' | 'target' | 'study_topic' | 'self-care';
  sourceId: string;
  type: CalendarItemType;
  title: string;
  subtitle?: string | null;
  date: string;
  time: string | null;
  startsAt: number | null;
  endsAt: number | null;
  done?: boolean;
}

export interface Note extends Owned, Tagged {
  title: string;
  category: string;
  content: string;
  pinned: boolean;
  companyId: string | null;
  applicationId: string | null;
  topicId: string | null;
  updatedAt: number;
}

export interface Resource extends Owned, Tagged {
  title: string;
  description: string | null;
  type: string;
  category: string | null;
  url: string | null;
  r2Key: string | null;
  durationMin: number | null;
  pages: number | null;
  thumbnailUrl: string | null;
  bookmarked: boolean;
  isRead: boolean;
  topicId: string | null;
  notes: string | null;
}

export interface Tag {
  id: string;
  name: string;
  color: string | null;
  usage?: number;
}

export interface Activity {
  id: string;
  action: string;
  entityType: string | null;
  entityId: string | null;
  summary: string;
  createdAt: number;
}

export interface Notification {
  id: string;
  kind: string;
  title: string;
  link: string | null;
  readAt: number | null;
  createdAt: number;
}

export interface SearchHit {
  entityType: string;
  entityId: string;
  title: string;
  snippet: string;
}

export interface Microservice {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  changeCount?: number;
}

export interface CodeChangeFile {
  id: string;
  codeChangeId: string;
  path: string;
  additions: number | null;
  deletions: number | null;
  note: string | null;
  changeKind: 'added' | 'modified' | 'deleted' | 'renamed' | null;
  diffText: string | null;
  sortOrder: number;
}

export interface CodeChange extends Tagged {
  id: string;
  microserviceId: string;
  microserviceName: string;
  environment: 'dev' | 'uat' | 'prod';
  title: string;
  purpose: string;
  ticket: string | null;
  changeType: string | null;
  status: string;
  sprint: string | null;
  additions: number;
  deletions: number;
  commitRef: string | null;
  commitMessage: string | null;
  prNumber: string | null;
  additionalNotes: string | null;
  changedAt: number;
  deployedAt: number | null;
  updatedAt: number;
  files: CodeChangeFile[];
}

export interface JournalItem {
  id: string;
  entryId: string;
  kind: 'learned' | 'challenge' | 'next_step';
  text: string;
  done: boolean;
  dueDate: string | null;
}

export interface JournalEntry extends Owned, Tagged {
  entryDate: string;
  title: string;
  body: string | null;
  reflectionSummary: string | null;
  category: string;
  mood: string | null;
  codeChangeId: string | null;
  codeChange?: CodeChange | null;
  items: JournalItem[];
  updatedAt: number;
}

export interface WeakPointAction {
  id: string;
  weakPointId: string;
  title: string;
  dueDate: string | null;
  completed: boolean;
  sortOrder: number;
}

export interface WeakPointMilestone {
  id: string;
  weakPointId: string;
  title: string;
  targetPercent: number;
  targetDate: string | null;
  completed: boolean;
  completedAt: number | null;
  sortOrder: number;
}

export interface WeakPointLink {
  id: string;
  weakPointId: string;
  linkType: string;
  entityId: string | null;
  label: string | null;
  url: string | null;
}

export interface WeakPoint extends Owned, Tagged {
  title: string;
  category: string | null;
  description: string | null;
  actionPlan: string | null;
  progress: number;
  status: string;
  priority: string | null;
  currentLevel: string | null;
  targetLevel: string | null;
  successCriteria: string | null;
  confidenceLevel: string | null;
  whyThisMatters: string | null;
  rootCause: string | null;
  identifiedSourceType: string | null;
  identifiedSourceText: string | null;
  practiceMethod: string | null;
  timeCommitment: string | null;
  reviewFrequency: string | null;
  nextReviewDate: string | null;
  targetDate: string | null;
  resolvedAt: number | null;
  resolutionNotes: string | null;
  additionalNotes: string | null;
  lastPracticedAt: number | null;
  journalEntryId: string | null;
  resourceId: string | null;
  taskId: string | null;
  studyTopicId: string | null;
  targetId: string | null;
  conceptKey: string | null;
  updatedAt: number;
  actions?: WeakPointAction[];
  milestones?: WeakPointMilestone[];
  links?: WeakPointLink[];
  /** Progress points gained over the last 30 days, from the history log; null without history. */
  improvement30d: number | null;
}

export interface CommunicationEntry extends Owned, Tagged {
  kind: 'sentence' | 'thought' | 'vocabulary' | 'speaking' | 'grammar';
  title: string;
  body: string | null;
  example: string | null;
  category: string | null;
  topic: string | null;
  situation: string | null;
  tone: string | null;
  status: string | null;
  priority: string | null;
  difficulty: string | null;
  confidenceLevel: string | null;
  source: string | null;
  favorite: boolean;
  done: boolean;
  durationMin: number | null;
  entryDate: string;
  nextReviewDate: string | null;
  notes: string | null;
  weakPointId: string | null;
  journalEntryId: string | null;
  studyTopicId: string | null;
  taskId: string | null;
  interviewId: string | null;
  originalSentence: string | null;
  improvedSentence: string | null;
  nativeMeaning: string | null;
  usageContext: string | null;
  grammarPoint: string | null;
  grammarExplanation: string | null;
  commonMistakes: string[] | null;
  alternativeSentences: string[] | null;
  originalThought: string | null;
  improvedEnglish: string | null;
  reflection: string | null;
  word: string | null;
  meaning: string | null;
  pronunciation: string | null;
  partOfSpeech: string | null;
  exampleSentence: string | null;
  ownSentence: string | null;
  synonyms: string[] | null;
  antonyms: string[] | null;
  grammarTopic: string | null;
  ruleText: string | null;
  explanation: string | null;
  correctExample: string | null;
  incorrectExample: string | null;
  correctedVersion: string | null;
  practiceNotes: string | null;
  speakingTopic: string | null;
  speakingPrompt: string | null;
  wordsSpoken: number | null;
  pauseCount: number | null;
  fillerWordsCount: number | null;
  pronunciationScore: number | null;
  fluencyScore: number | null;
  grammarScore: number | null;
  confidenceBefore: string | null;
  confidenceAfter: string | null;
  whatWentWell: string | null;
  whatToImprove: string | null;
  nextPracticeGoal: string | null;
  audioKey: string | null;
  audioMime: string | null;
  audioSize: number | null;
  audioDurationSec: number | null;
  updatedAt: number;
}

export interface CommunicationStats {
  total: number;
  practiced: number;
  favorites: number;
  dueReview: number;
  sentences: number;
  practicedSentences: number;
  favoriteSentences: number;
  thoughts: number;
  vocabulary: number;
  vocabularyLearned: number;
  speakingSessions: number;
  speakingMinutes: number;
  grammarTopics: number;
  grammarCompleted: number;
  streak: number;
  activeDays30: number;
}

/** One day of a backend-computed series, already aligned to the user's timezone and week start. */
export interface DaySeries {
  date: string;
  day: string;
  minutes: number;
}

export interface ProfileSummary {
  career: { totalApplications: number; interviews: number; offers: number; rejected: number };
  learning: { studyMinutes: number; studyMinutesThisMonth: number; topics: number; completedTopics: number; studyStreak: number };
  productivity: { completedTasks: number; activeTargets: number; completedTargets: number };
  personalDevelopment: {
    journalEntries: number;
    weakPoints: number;
    weakPointsResolved: number;
    weakPointAvgProgress: number | null;
    communicationEntries: number;
    communicationStreak: number;
  };
  development: { codeChanges: number; microservicesTouched: number };
  focus: string[];
  activeTargets: { id: string; title: string; currentValue: number; targetValue: number; targetDate: string }[];
}
