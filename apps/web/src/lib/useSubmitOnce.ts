import { useCallback, useRef } from 'react';
import { useForm as useHookForm, type FieldValues, type UseFormProps, type UseFormReturn } from 'react-hook-form';

/**
 * Wraps async submit handlers so a second click or Enter press is ignored while the first is still running.
 * Pending/loading state arrives a render later, which is too late to stop a fast double click.
 */
export function useSubmitOnce() {
  const busy = useRef(false);
  return useCallback(
    <A extends unknown[], R>(fn: (...args: A) => R) =>
      async (...args: A): Promise<Awaited<R> | undefined> => {
        const e = args[0] as { preventDefault?: () => void } | undefined;
        if (busy.current) {
          e?.preventDefault?.();
          return undefined;
        }
        busy.current = true;
        try {
          return await fn(...args);
        } finally {
          busy.current = false;
        }
      },
    [],
  );
}

/** react-hook-form's useForm, with a handleSubmit that ignores re-submits while a submit is in flight. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useForm<T extends FieldValues = FieldValues, C = any, R = T>(props?: UseFormProps<T, C, R>): UseFormReturn<T, C, R> {
  const form = useHookForm<T, C, R>(props);
  const once = useSubmitOnce();
  const handleSubmit: UseFormReturn<T, C, R>['handleSubmit'] = (onValid, onInvalid) => once(form.handleSubmit(onValid, onInvalid));
  return { ...form, handleSubmit };
}
