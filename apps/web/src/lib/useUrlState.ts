import { useCallback } from 'react';
import { useSearchParams } from 'react-router';

/**
 * Drawer / form state stored in the URL (`?id=` opens a record, `?new=1` opens the create form),
 * so search results, notifications and quick actions can deep-link into any page.
 */
export function useUrlDrawer() {
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('id');
  const creating = params.get('new') === '1';

  // Both keys change in one navigation: consecutive setParams calls in the same tick overwrite each other.
  const update = useCallback(
    (patch: Record<string, string | null>) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(patch)) {
            if (value === null) next.delete(key);
            else next.set(key, value);
          }
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  return {
    selectedId,
    // Clearing always drops both keys so consecutive close calls cannot race and leave `?new=1` open.
    select: (id: string | null) => update(id ? { id, new: null } : { id: null, new: null }),
    creating,
    // Turning create off must not clear `id` — pages that dismiss any drawer should call `close()`.
    setCreating: (v: boolean) => update(v ? { new: '1', id: null } : { new: null }),
    close: () => update({ new: null, id: null }),
  };
}
