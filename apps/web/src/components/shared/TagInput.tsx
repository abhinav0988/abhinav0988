import { useState, type KeyboardEvent } from 'react';
import { Plus, Tag, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import type { Tag as TagRow } from '@progressstack/shared';
import { api } from '@/lib/api';

export function TagInput({ value, onChange, placeholder = 'Add Tag', id }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; id?: string }) {
  const [draft, setDraft] = useState('');
  const { data } = useQuery({ queryKey: ['tags'], queryFn: () => api.get<{ items: TagRow[] }>('/tags'), staleTime: 60_000 });
  const suggestions = (data?.items ?? [])
    .map((t) => t.name)
    .filter((n) => !value.includes(n) && draft && n.toLowerCase().includes(draft.toLowerCase()))
    .slice(0, 5);

  const add = (name: string) => {
    const n = name.trim();
    if (n && !value.includes(n)) onChange([...value, n]);
    setDraft('');
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add(draft);
    } else if (e.key === 'Backspace' && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div className="relative">
      <div className="ps-focus-within flex min-h-10 flex-wrap items-center gap-1.5 rounded-xl border border-input bg-card px-2.5 py-1.5 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
        <Tag className="size-4 text-muted-foreground" />
        {value.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
            {t}
            <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} aria-label={`Remove ${t}`}>
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKey}
          onBlur={() => draft && add(draft)}
          placeholder={value.length ? '' : placeholder}
          className="min-w-24 flex-1 border-0 bg-transparent text-sm shadow-none outline-none ring-0 placeholder:text-muted-foreground/70 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0"
        />
        {draft && (
          <button type="button" onClick={() => add(draft)} className="text-primary">
            <Plus className="size-4" />
          </button>
        )}
      </div>
      {suggestions.length > 0 && (
        <div className="absolute z-20 mt-1 w-full rounded-xl border bg-popover p-1 shadow-lg">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                add(s);
              }}
              className="block w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
