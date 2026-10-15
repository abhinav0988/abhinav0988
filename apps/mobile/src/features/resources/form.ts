import { labelOf } from '@progressstack/shared';
import type { ZodTypeAny } from 'zod';
import type { Option } from '@/ui/fields';
import type { FieldDef, FormValues, ResourceConfig } from './types';

const TEXTUAL = new Set(['text', 'textarea', 'url', 'email', 'date', 'time', 'select', 'relation']);

export function emptyValue(field: FieldDef): unknown {
  switch (field.type) {
    case 'switch':
      return false;
    case 'tags':
    case 'list':
    case 'weekdays':
      return [];
    case 'datetime':
      return null;
    default:
      return '';
  }
}

/** Converts an API value into the value a form control edits (strings for inputs, arrays for lists…). */
export function toFieldValue(field: FieldDef, raw: unknown): unknown {
  if (raw === null || raw === undefined) return emptyValue(field);
  if (field.type === 'number') return String(raw);
  if (field.type === 'switch') return Boolean(raw);
  if (field.type === 'datetime') return typeof raw === 'number' ? raw : null;
  if (field.type === 'tags' || field.type === 'list' || field.type === 'weekdays') return Array.isArray(raw) ? raw : [];
  if (TEXTUAL.has(field.type)) return String(raw);
  return raw;
}

export function initialValues<T>(config: ResourceConfig<T>, item?: T, prefill: FormValues = {}): FormValues {
  if (item) {
    const source = (config.toForm ? config.toForm(item) : item) as Record<string, unknown>;
    return Object.fromEntries(config.fields.map((f) => [f.name, toFieldValue(f, source[f.name])]));
  }
  return Object.fromEntries(
    config.fields.map((f) => {
      if (f.name in prefill) return [f.name, toFieldValue(f, prefill[f.name])];
      const init = typeof f.initial === 'function' ? (f.initial as () => unknown)() : f.initial;
      return [f.name, init === undefined ? emptyValue(f) : toFieldValue(f, init)];
    }),
  );
}

export function isEmpty(v: unknown): boolean {
  return v === '' || v === null || v === undefined || (Array.isArray(v) && v.length === 0);
}

export type ParseResult = { ok: true; data: FormValues } | { ok: false; errors: Record<string, string> };

/**
 * Validates form values with the shared Zod schema (the same rules the API enforces) and returns
 * the parsed payload, or per-field messages. Hidden fields are not sent.
 */
export function formFields<T>(config: ResourceConfig<T>, values: FormValues, mode: 'create' | 'edit') {
  return config.fields.filter((f) => (!f.visible || f.visible(values)) && !(mode === 'edit' && f.createOnly));
}

export function buildPayload<T>(config: ResourceConfig<T>, values: FormValues, mode: 'create' | 'edit'): ParseResult {
  const visible = formFields(config, values, mode);
  const errors: Record<string, string> = {};
  for (const f of visible) if (f.required && isEmpty(values[f.name]) && f.type !== 'switch') errors[f.name] = `${f.label} is required`;
  if (Object.keys(errors).length) return { ok: false, errors };

  const input: FormValues = {};
  for (const f of visible) {
    const v = values[f.name];
    // On create, untouched optional fields are omitted; on edit, cleared fields are sent so they become NULL.
    if (mode === 'create' && isEmpty(v) && f.type !== 'switch') continue;
    input[f.name] = f.type === 'datetime' && v === null ? '' : v;
  }
  return parseWith(mode === 'create' ? config.schema : config.updateSchema, config.beforeParse ? config.beforeParse(input) : input, (d) =>
    config.toPayload ? config.toPayload(d, mode) : d,
  );
}

export function parseWith(schema: ZodTypeAny, input: FormValues, after: (d: FormValues) => FormValues = (d) => d): ParseResult {
  const parsed = schema.safeParse(input);
  if (parsed.success) return { ok: true, data: after(parsed.data as FormValues) };
  return { ok: false, errors: zodErrors(parsed.error.issues) };
}

export function zodErrors(issues: { path: (string | number)[]; message: string }[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? '_form');
    if (!errors[key]) errors[key] = issue.message.startsWith('Invalid enum value') ? 'Choose one of the options' : issue.message;
  }
  return errors;
}

/** Field errors returned by the API (`{ fields: { name: [msg] } }`). */
export function serverFieldErrors(fields: Record<string, string[] | undefined> | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(fields ?? {})) if (v?.[0]) out[k] = v[0];
  return out;
}

export function enumOptions(values: readonly string[] | Option[]): Option[] {
  return (values as (string | Option)[]).map((v) => (typeof v === 'string' ? { value: v, label: labelOf(v) } : v));
}
