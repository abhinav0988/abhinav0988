import { useEffect, useId, useRef, useState } from 'react';
import { Building2, Loader2 } from 'lucide-react';
import { companiesApi } from '@/lib/resources';
import { useDebounced } from '@/lib/useDebounced';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/form';

const PAGE_LIMIT = 20;

/**
 * Server-backed company name typeahead.
 * Uses GET /api/companies?q=&limit=20 — never loads a fixed 500-row list.
 * Free-text values remain allowed so new company names can be entered.
 */
export function CompanyTypeahead({
  value,
  onChange,
  onBlur,
  error,
  placeholder = 'e.g. Google',
  disabled,
  name,
}: {
  value: string;
  onChange: (name: string) => void;
  onBlur?: () => void;
  error?: string;
  placeholder?: string;
  disabled?: boolean;
  name?: string;
}) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [query, setQuery] = useState(value);
  const debounced = useDebounced(query, 300);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  const { data, isFetching, isError, refetch } = companiesApi.useList(
    { q: debounced.trim() || undefined, limit: PAGE_LIMIT, sort: 'name', dir: 'asc' },
    { enabled: open || Boolean(debounced.trim()) },
  );
  const items = data?.items ?? [];

  useEffect(() => {
    setHighlight(0);
  }, [debounced, items.length]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const pick = (name: string) => {
    onChange(name);
    setQuery(name);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setOpen(true);
      return;
    }
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, Math.max(0, items.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter' && items[highlight]) {
      e.preventDefault();
      pick(items[highlight].name);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1.5">
      <label className="text-xs font-medium text-foreground/80" htmlFor={listId}>
        Company Name <span className="text-destructive">*</span>
      </label>
      <div className="relative">
        <Input
          id={listId}
          name={name}
          icon={<Building2 />}
          placeholder={placeholder}
          disabled={disabled}
          value={query}
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${listId}-listbox`}
          aria-autocomplete="list"
          aria-activedescendant={open && items[highlight] ? `${listId}-opt-${highlight}` : undefined}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            onChange(e.target.value);
            setOpen(true);
          }}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
        />
        {isFetching && <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" aria-hidden />}
      </div>
      {open && (
        <ul
          id={`${listId}-listbox`}
          role="listbox"
          aria-label="Company suggestions"
          className="absolute top-full z-50 mt-1 max-h-56 w-full overflow-auto rounded-xl border bg-card py-1 shadow-lg"
        >
          {isError && (
            <li className="px-3 py-2 text-xs text-destructive">
              Failed to load companies.{' '}
              <button type="button" className="underline" onMouseDown={(e) => e.preventDefault()} onClick={() => refetch()}>
                Retry
              </button>
            </li>
          )}
          {!isError && !isFetching && items.length === 0 && (
            <li className="px-3 py-2 text-xs text-muted-foreground">
              {debounced.trim() ? 'No matching companies — keep typing to use a new name.' : 'Type to search your companies.'}
            </li>
          )}
          {items.map((c, i) => (
            <li key={c.id} role="option" id={`${listId}-opt-${i}`} aria-selected={i === highlight}>
              <button
                type="button"
                className={cn('flex w-full px-3 py-2 text-left text-sm hover:bg-muted', i === highlight && 'bg-muted')}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setHighlight(i)}
                onClick={() => pick(c.name)}
              >
                {c.name}
              </button>
            </li>
          ))}
          {items.length > 0 && (data?.total ?? 0) > PAGE_LIMIT && (
            <li className="border-t px-3 py-1.5 text-[11px] text-muted-foreground">
              Showing {items.length} of {data?.total} — refine search for more.
            </li>
          )}
        </ul>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
