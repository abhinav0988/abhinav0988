import { Briefcase } from 'lucide-react';
import { cn } from '@/lib/utils';

export function BrandMark({ className, light, compact }: { className?: string; light?: boolean; compact?: boolean }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 shadow-lg shadow-indigo-500/30">
        <Briefcase className="size-5 text-white" />
      </div>
      {!compact && <span className={cn('text-xl font-bold tracking-tight', light && 'text-white')}>ProgressStack</span>}
    </div>
  );
}
