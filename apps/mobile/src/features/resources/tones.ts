import type { BadgeTone } from '@/ui/primitives';

const TONES: Record<string, BadgeTone> = {
  // applications
  wishlist: 'neutral',
  applied: 'info',
  oa: 'primary',
  technical: 'primary',
  hr: 'primary',
  offer: 'success',
  selected: 'success',
  rejected: 'danger',
  withdrawn: 'neutral',
  // interviews / generic
  upcoming: 'info',
  completed: 'success',
  cancelled: 'neutral',
  // study / goals / weak points
  not_started: 'neutral',
  in_progress: 'primary',
  improving: 'info',
  resolved: 'success',
  behind: 'warning',
  overdue: 'danger',
  // tasks / schedule
  pending: 'neutral',
  complete: 'success',
  cancel: 'neutral',
  paused: 'warning',
  missed: 'danger',
  skipped: 'warning',
  // dev
  in_review: 'warning',
  deployed: 'success',
  // communication
  new: 'neutral',
  practicing: 'primary',
  reviewing: 'info',
  mastered: 'success',
  // priority
  high: 'danger',
  medium: 'warning',
  low: 'neutral',
  // salary
  verbal: 'info',
  received: 'primary',
  negotiating: 'warning',
  accepted: 'success',
  declined: 'danger',
  expired: 'neutral',
  open: 'info',
  no_response: 'neutral',
};

export const toneOf = (status: string | null | undefined): BadgeTone => TONES[status ?? ''] ?? 'neutral';
