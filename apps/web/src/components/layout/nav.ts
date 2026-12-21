import { CARE, CARE_MODULES } from '@progressstack/shared';
import {
  Heart,
  Pill, Droplets, Utensils, Dumbbell, Sparkles, Moon, HeartPulse, Leaf,
  AlertTriangle,
  BarChart3,
  BookOpen,
  BrainCircuit,
  Briefcase,
  Building2,
  Calendar,
  CalendarDays,
  ClipboardCheck,
  Code2,
  MessageSquare,
  FileText,
  FolderOpen,
  GraduationCap,
  IndianRupee,
  LayoutDashboard,
  ListChecks,
  NotebookPen,
  Settings,
  Target,
  Terminal,
  Users,
  type LucideIcon,
} from 'lucide-react';

export type NavItem = { to: string; label: string; icon: LucideIcon };

export const NAV_GROUPS: {label:string;items:NavItem[]}[] = [
 {label:'Overview',items:[
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/schedule', label: 'My Schedule', icon: CalendarDays },
  { to: '/calendar', label: 'Calendar', icon: Calendar },
  { to: '/tasks', label: 'Tasks', icon: ListChecks },
  { to: '/targets', label: 'Targets', icon: Target },
 ]},
 {label:'Learning & preparation',items:[
  { to: '/learning-hub', label: 'Learning Hub', icon: BookOpen },
  { to: '/practice-arena', label: 'Practice Arena', icon: Code2 },
  { to: '/coding-lab', label: 'Coding Lab', icon: Terminal },
  { to: '/interview-studio', label: 'Interview Studio', icon: MessageSquare },
  { to: '/interview-coach', label: 'Interview Coach', icon: Sparkles },
  { to: '/revision-center', label: 'Revision Center', icon: BrainCircuit },
  { to: '/study-plan', label: 'Study Plan', icon: GraduationCap },
  { to: '/daily-log', label: 'Daily Log', icon: ClipboardCheck },
  { to: '/notes', label: 'Notes', icon: FileText },
  { to: '/resources', label: 'Resources', icon: FolderOpen },
 ]},
 {label:'Career',items:[
  { to: '/companies', label: 'Companies', icon: Building2 },
  { to: '/applications', label: 'Applications', icon: Briefcase },
  { to: '/interviews', label: 'Interviews', icon: Users },
  { to: '/career-intelligence', label: 'Career Intelligence', icon: Target },
  { to: '/salary-intelligence', label: 'Salary Intelligence', icon: IndianRupee },
 ]},
 {label:'Reports',items:[{ to: '/analytics', label: 'Analytics', icon: BarChart3 }]},
];
export const NAV_MAIN: NavItem[] = NAV_GROUPS.flatMap(group=>group.items);

export const NAV_DEV: NavItem[] = [
  { to: '/dev', label: 'Dev Dashboard', icon: Terminal },
  { to: '/code-changes', label: 'Code Change Log', icon: Code2 },
  { to: '/journal', label: 'Daily Journal', icon: NotebookPen },
  { to: '/weak-points', label: 'Weak Points', icon: AlertTriangle },
  { to: '/communication', label: 'Communication', icon: MessageSquare },
];

export const NAV_SETTINGS: NavItem = { to: '/settings', label: 'Settings', icon: Settings };

/** Where a search hit / notification for an entity type should open. */
export const ENTITY_ROUTES: Record<string, string> = {
  company: '/companies',
  application: '/applications',
  interview: '/interviews',
  study_topic: '/study-plan',
  daily_log: '/daily-log',
  target: '/targets',
  task: '/tasks',
  note: '/notes',
  resource: '/resources',
  code_change: '/code-changes',
  journal_entry: '/journal',
  microservice: '/code-changes',
  weak_point: '/weak-points',
  calendar_event: '/calendar',
  salary_profile: '/salary-intelligence',
  salary_benchmark: '/salary-intelligence',
  salary_job_post: '/salary-intelligence',
  salary_offer: '/salary-intelligence',
  salary_negotiation: '/salary-intelligence',
};

export const ENTITY_ICONS: Record<string, LucideIcon> = {
  company: Building2,
  application: Briefcase,
  interview: Users,
  study_topic: GraduationCap,
  daily_log: ClipboardCheck,
  target: Target,
  note: FileText,
  resource: BookOpen,
  code_change: Code2,
  journal_entry: NotebookPen,
};

const careIcons = { medicine: Pill, water: Droplets, food: Utensils, fitness: Dumbbell, skincare: Sparkles, sleep: Moon, reading: BookOpen, study: GraduationCap, health: HeartPulse, appointments: CalendarDays, habits: Leaf };
export const NAV_CARE: NavItem[] = [
  { to: '/self-care', label: 'Overview', icon: Heart },
  ...CARE_MODULES.map(module => ({ to: `/self-care/${module}`, label: CARE[module].label, icon: careIcons[module] })),
  { to: '/self-care/reports', label: 'Reports', icon: BarChart3 },
];
