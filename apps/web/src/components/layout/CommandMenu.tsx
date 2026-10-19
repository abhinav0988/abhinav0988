import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Command } from 'cmdk';
import { useQuery } from '@tanstack/react-query';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { FileSearch, Plus, Search } from 'lucide-react';
import { labelOf, type SearchHit } from '@progressstack/shared';
import { api } from '@/lib/api';
import { ENTITY_ICONS, ENTITY_ROUTES, NAV_CARE, NAV_DEV, NAV_MAIN, NAV_SETTINGS } from './nav';

const QUICK_ACTIONS = [
  { label: 'Add Application', to: '/applications?new=1' },
  { label: 'Add Company', to: '/companies?new=1' },
  { label: 'Add Interview', to: '/interviews?new=1' },
  { label: 'Log Study Time', to: '/daily-log?new=1' },
  { label: 'Set Target', to: '/targets?new=1' },
  { label: 'New Note', to: '/notes?new=1' },
  { label: 'Log Code Change', to: '/code-changes?new=1' },
  { label: 'Write Journal', to: '/journal?new=1' },
];

function useDebounced<T>(value: T, ms = 200) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function CommandMenu({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const debounced = useDebounced(q.trim());
  const { data, isFetching } = useQuery({
    queryKey: ['search', debounced],
    queryFn: () => api.get<{ items: SearchHit[] }>('/search', { q: debounced }),
    enabled: debounced.length >= 2,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) setQ('');
  }, [open]);

  const go = (to: string) => {
    onOpenChange(false);
    navigate(to);
  };

  const pages = [...NAV_MAIN, ...NAV_DEV, ...NAV_CARE.map(item => ({ ...item, label: `Self-Care · ${item.label}` })), NAV_SETTINGS];

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm" />
        <DialogPrimitive.Content className="fixed top-[12vh] left-1/2 z-50 w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-2xl border bg-popover shadow-2xl">
          <DialogPrimitive.Title className="sr-only">Search</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">Search companies, applications, notes and more</DialogPrimitive.Description>
          <Command shouldFilter={debounced.length < 2} className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground">
            <div className="flex items-center gap-2 border-b px-4">
              <Search className="size-4 text-muted-foreground" />
              <Command.Input
                value={q}
                onValueChange={setQ}
                placeholder="Search companies, applications, study topics, notes..."
                className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              {isFetching && <span className="text-xs text-muted-foreground">Searching...</span>}
            </div>
            <Command.List className="max-h-[60vh] overflow-y-auto p-2">
              <Command.Empty className="py-8 text-center text-sm text-muted-foreground">No results found.</Command.Empty>
              {debounced.length >= 2 && (data?.items?.length ?? 0) > 0 && (
                <Command.Group heading="Results">
                  {data!.items.map((hit) => {
                    const Icon = ENTITY_ICONS[hit.entityType] ?? FileSearch;
                    return (
                      <Command.Item
                        key={`${hit.entityType}:${hit.entityId}`}
                        value={`${hit.entityType}:${hit.entityId}`}
                        onSelect={() => go(`${ENTITY_ROUTES[hit.entityType] ?? '/'}?id=${hit.entityId}`)}
                        className="flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2 data-[selected=true]:bg-muted"
                      >
                        <Icon className="mt-0.5 size-4 text-primary" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{hit.title}</p>
                          {hit.snippet && <p className="truncate text-xs text-muted-foreground">{hit.snippet}</p>}
                        </div>
                        <span className="text-[11px] text-muted-foreground">{labelOf(hit.entityType)}</span>
                      </Command.Item>
                    );
                  })}
                </Command.Group>
              )}
              {debounced.length < 2 && (
                <>
                  <Command.Group heading="Quick actions">
                    {QUICK_ACTIONS.map((a) => (
                      <Command.Item key={a.label} onSelect={() => go(a.to)} className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm data-[selected=true]:bg-muted">
                        <Plus className="size-4 text-primary" /> {a.label}
                      </Command.Item>
                    ))}
                  </Command.Group>
                  <Command.Group heading="Go to">
                    {pages.map((p) => (
                      <Command.Item key={p.to} onSelect={() => go(p.to)} className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm data-[selected=true]:bg-muted">
                        <p.icon className="size-4 text-muted-foreground" /> {p.label}
                      </Command.Item>
                    ))}
                  </Command.Group>
                </>
              )}
            </Command.List>
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
