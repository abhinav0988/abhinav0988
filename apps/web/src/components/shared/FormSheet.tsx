import { useEffect, useId, type ReactNode } from 'react';
import { Controller, type UseFormReturn } from 'react-hook-form';
import { useForm } from '@/lib/useSubmitOnce';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ZodTypeAny } from 'zod';
import { ApiError } from '@/lib/api';
import { fromLocalInput, toLocalInput } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, Input, Select, Textarea, type Option } from '@/components/ui/form';
import { Switch } from '@/components/ui/misc';
import { Sheet } from '@/components/ui/overlay';
import { TagInput } from './TagInput';

export type FieldDef = {
  name: string;
  label?: string;
  type?: 'text' | 'textarea' | 'select' | 'date' | 'time' | 'datetime' | 'number' | 'url' | 'email' | 'tags' | 'checkbox' | 'switch' | 'radio' | 'custom';
  options?: Option[];
  placeholder?: string;
  required?: boolean;
  /** Optional fields show "(Optional)" next to the label. */
  optional?: boolean;
  span?: 1 | 2;
  icon?: ReactNode;
  step?: string;
  rows?: number;
  hidden?: (values: Record<string, unknown>) => boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  render?: (form: UseFormReturn<any>) => ReactNode;
};

type Values = Record<string, unknown>;

export function EntityForm({
  id,
  schema,
  fields,
  defaultValues,
  onSubmit,
  children,
}: {
  id: string;
  schema: ZodTypeAny;
  fields: FieldDef[];
  defaultValues: Values;
  onSubmit: (data: Values) => Promise<unknown>;
  children?: ReactNode;
}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const form = useForm<any>({ resolver: zodResolver(schema as any), defaultValues });
  const { register, control, handleSubmit, formState, setError, reset, watch } = form;
  const values = watch();
  const { isDirty } = formState;

  // Picks up defaults that arrive after mount (e.g. a record loading) without clobbering user edits.
  useEffect(() => {
    if (!isDirty) reset(defaultValues);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(defaultValues)]);

  const submit = handleSubmit(async (data) => {
    try {
      await onSubmit(data);
    } catch (e) {
      if (e instanceof ApiError && e.fields) {
        for (const [name, msgs] of Object.entries(e.fields)) if (msgs?.[0]) setError(name, { message: msgs[0] });
      }
    }
  });

  const errorOf = (name: string) => {
    const err = formState.errors[name];
    return err?.message ? String(err.message) : undefined;
  };

  return (
    <form id={id} onSubmit={submit} className="grid grid-cols-2 gap-x-4 gap-y-4">
      {fields.map((f) => {
        if (f.hidden?.(values)) return null;
        const type = f.type ?? 'text';
        const span = f.span ?? 2;
        const common = { label: f.label, required: f.required, hint: f.optional ? 'Optional' : undefined, error: errorOf(f.name), className: span === 2 ? 'col-span-2' : 'col-span-2 sm:col-span-1' };

        if (type === 'custom' && f.render) return <div key={f.name} className={common.className}>{f.render(form)}</div>;

        if (type === 'checkbox' || type === 'switch') {
          return (
            <Controller
              key={f.name}
              name={f.name}
              control={control}
              render={({ field }) => (
                <label className={cn(common.className, 'flex cursor-pointer items-center gap-2.5 text-sm')}>
                  {type === 'checkbox' ? (
                    <Checkbox checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />
                  ) : (
                    <Switch checked={Boolean(field.value)} onCheckedChange={field.onChange} />
                  )}
                  {f.label}
                </label>
              )}
            />
          );
        }

        const controlId = `${id}-${f.name}`;
        const input =
          type === 'textarea' ? (
            <Textarea rows={f.rows ?? 3} placeholder={f.placeholder} {...register(f.name)} />
          ) : type === 'select' ? (
            <Select options={f.options ?? []} placeholder={f.required ? undefined : (f.placeholder ?? 'Select...')} {...register(f.name)} />
          ) : type === 'radio' ? (
            <div className="flex h-10 items-center gap-5" role="radiogroup" aria-label={f.label}>
              {(f.options ?? []).map((o) => (
                <label key={o.value} className="flex cursor-pointer items-center gap-2 text-sm">
                  <input type="radio" value={o.value} className="accent-[var(--primary)]" {...register(f.name)} />
                  {o.label}
                </label>
              ))}
            </div>
          ) : type === 'tags' ? (
            <Controller name={f.name} control={control} render={({ field }) => <TagInput id={controlId} value={(field.value as string[]) ?? []} onChange={field.onChange} />} />
          ) : type === 'datetime' ? (
            <Controller
              name={f.name}
              control={control}
              render={({ field }) => (
                <Input id={controlId} type="datetime-local" value={toLocalInput(field.value as number)} onChange={(e) => field.onChange(fromLocalInput(e.target.value))} />
              )}
            />
          ) : (
            <Input type={type} step={f.step} placeholder={f.placeholder} icon={f.icon} {...register(f.name)} />
          );
        return (
          <Field key={f.name} {...common} htmlFor={type === 'datetime' || type === 'tags' ? controlId : undefined}>
            {input}
          </Field>
        );
      })}
      {children}
      {typeof formState.errors.root?.message === 'string' && <p className="col-span-2 text-sm text-destructive">{formState.errors.root.message}</p>}
    </form>
  );
}

export function FormSheet({
  open,
  onOpenChange,
  title,
  description,
  icon,
  schema,
  fields,
  defaultValues,
  onSubmit,
  submitLabel = 'Save',
  loading,
  extraFooter,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  icon?: ReactNode;
  schema: ZodTypeAny;
  fields: FieldDef[];
  defaultValues: Values;
  onSubmit: (data: Values) => Promise<unknown>;
  submitLabel?: string;
  loading?: boolean;
  extraFooter?: ReactNode;
  children?: ReactNode;
  /** Optional width/layout override for a context-specific drawer. */
  className?: string;
}) {
  const id = useId();
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      icon={icon}
      footer={
        <>
          {extraFooter}
          <Button variant="outline" className="flex-1 sm:flex-none" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form={id} variant="gradient" className="flex-1 sm:flex-none" loading={loading}>
            {submitLabel}
          </Button>
        </>
      }
      className={className}
    >
      {open && (
        <EntityForm id={id} schema={schema} fields={fields} defaultValues={defaultValues} onSubmit={onSubmit}>
          {children}
        </EntityForm>
      )}
    </Sheet>
  );
}

/** Replaces null with '' so controlled inputs stay controlled. */
export function formDefaults<T extends object>(row: T | null | undefined, base: Values): Values {
  const out: Values = { ...base };
  const r = row as Values | null | undefined;
  if (r) for (const k of Object.keys(base)) if (r[k] !== undefined && r[k] !== null) out[k] = r[k];
  return out;
}
