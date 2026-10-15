import { useState } from 'react';
import type { ZodTypeAny, z } from 'zod';
import { ApiError, describeError } from '@/core/api/client';
import { serverFieldErrors, zodErrors } from '@/features/resources/form';

/** Small controlled-form helper for the auth and settings forms: shared-schema validation plus API error mapping. */
export function useAuthForm<S extends ZodTypeAny>(schema: S, initial: Record<string, unknown>) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (name: string) => (v: unknown) => {
    setValues((s) => ({ ...s, [name]: v }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: '' }));
  };

  async function submit(action: (data: z.infer<S>) => Promise<unknown>) {
    setFormError(null);
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error.issues));
      return false;
    }
    setErrors({});
    setBusy(true);
    try {
      await action(parsed.data);
      return true;
    } catch (e) {
      if (e instanceof ApiError && e.fields) setErrors(serverFieldErrors(e.fields));
      setFormError(describeError(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { values, errors, formError, busy, set, submit, setValues };
}
