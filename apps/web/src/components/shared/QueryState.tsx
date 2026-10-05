import { useEffect, useState, type ReactNode } from 'react';
import { WifiOff } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

/** Human-readable message for query/mutation failures, including offline. */
export function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof ApiError) {
    if (error.status === 0) return error.message || 'Network error. Check your connection and try again.';
    if (error.status === 404) return error.message || 'Not found.';
    if (error.status >= 500) return error.message || 'Server error. Please try again.';
    return error.message || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function useOnline() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

/** Compact banner shown under the topbar when the browser reports offline. */
export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <div className="flex items-center justify-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-800 dark:text-amber-200" role="status">
      <WifiOff className="size-4 shrink-0" />
      You&apos;re offline. Some actions may fail until you reconnect.
    </div>
  );
}

export function QueryError({
  error,
  onRetry,
  className,
  title,
}: {
  error?: unknown;
  onRetry?: () => void;
  className?: string;
  title?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 px-6 py-16 text-center', className)} role="alert">
      {title && <p className="font-medium">{title}</p>}
      <p className="max-w-sm text-sm text-muted-foreground">{errorMessage(error)}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

/** Renders loading / error / empty / children for list-style pages. */
export function QueryGate({
  isLoading,
  isError,
  error,
  onRetry,
  isEmpty,
  empty,
  loading,
  children,
}: {
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  onRetry?: () => void;
  isEmpty?: boolean;
  empty?: ReactNode;
  loading?: ReactNode;
  children: ReactNode;
}) {
  if (isLoading) return <>{loading}</>;
  if (isError) return <QueryError error={error} onRetry={onRetry} />;
  if (isEmpty) return <>{empty}</>;
  return <>{children}</>;
}
