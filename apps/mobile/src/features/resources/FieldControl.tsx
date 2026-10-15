import type { ListResponse } from '@progressstack/shared';
import type { ComponentProps } from 'react';
import { useGet } from '@/core/api/useGet';
import { DateField, DateTimeField, ListField, MultiSelectField, SelectField, SwitchField, TextField, TimeField } from '@/ui/fields';
import { enumOptions } from './form';
import { useResourceOptions } from './hooks';
import { resourceFor } from './lookup';
import type { FieldDef, FormValues } from './types';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label, i) => ({ value: String(i), label }));

function RelationField({ field, value, onChange, error }: { field: FieldDef; value: string; onChange: (v: string) => void; error?: string }) {
  const source = field.relation ? resourceFor(field.relation) : undefined;
  const q = useResourceOptions(source);
  const items = (q.data as ListResponse<Record<string, unknown>> | undefined)?.items ?? [];
  const options = items.map((it) => ({ value: String(it.id), label: source ? source.row(it).title : String(it.id) }));
  if (value && !options.some((o) => o.value === value)) options.unshift({ value, label: q.isLoading ? 'Loading…' : 'Current selection' });
  return (
    <SelectField
      label={field.label}
      value={value}
      options={options}
      onChange={onChange}
      error={error}
      hint={q.isError ? 'Could not load options' : field.hint}
      required={field.required}
      placeholder={q.isLoading ? 'Loading…' : options.length ? 'Select…' : 'Nothing to link yet'}
    />
  );
}

/** Tag list that suggests the account's existing tags while typing (website TagInput). */
function TagsField(props: ComponentProps<typeof ListField>) {
  const q = useGet<{ items: { name: string }[] }>('/tags', undefined, { staleTime: 60_000 });
  return <ListField {...props} suggestions={q.data?.items.map((t) => t.name)} />;
}

export function FieldControl({ field, values, set, error }: { field: FieldDef; values: FormValues; set: (name: string, v: unknown) => void; error?: string }) {
  const v = values[field.name];
  const common = { label: field.label, error, hint: field.hint, required: field.required };
  switch (field.type) {
    case 'text':
    case 'url':
    case 'email':
    case 'number':
    case 'textarea':
      return (
        <TextField
          {...common}
          testID={`field-${field.name}`}
          value={String(v ?? '')}
          onChangeText={(t) => set(field.name, t)}
          placeholder={field.placeholder}
          multiline={field.type === 'textarea'}
          keyboardType={field.type === 'number' ? 'decimal-pad' : field.type === 'email' ? 'email-address' : field.type === 'url' ? 'url' : 'default'}
          autoCapitalize={field.type === 'url' || field.type === 'email' ? 'none' : 'sentences'}
          autoCorrect={field.type === 'textarea'}
        />
      );
    case 'date':
      return <DateField {...common} value={String(v ?? '')} onChange={(d) => set(field.name, d)} />;
    case 'time':
      return <TimeField {...common} value={String(v ?? '')} onChange={(d) => set(field.name, d)} />;
    case 'datetime':
      return <DateTimeField {...common} value={(v as number | null) ?? null} onChange={(d) => set(field.name, d)} />;
    case 'select':
      return <SelectField {...common} testID={`field-${field.name}`} value={String(v ?? '')} options={enumOptions(field.options ?? [])} onChange={(s) => set(field.name, s)} />;
    case 'relation':
      return <RelationField field={field} value={String(v ?? '')} onChange={(s) => set(field.name, s)} error={error} />;
    case 'switch':
      return <SwitchField label={field.label} hint={field.hint} value={Boolean(v)} onChange={(b) => set(field.name, b)} />;
    case 'tags':
      return <TagsField {...common} value={(v as string[]) ?? []} onChange={(l) => set(field.name, l)} placeholder={field.placeholder} />;
    case 'list':
      return <ListField {...common} value={(v as string[]) ?? []} onChange={(l) => set(field.name, l)} placeholder={field.placeholder} />;
    case 'weekdays':
      return (
        <MultiSelectField
          {...common}
          options={WEEKDAYS}
          value={((v as number[]) ?? []).map(String)}
          onChange={(l) => set(field.name, l.map(Number).sort((a, b) => a - b))}
        />
      );
    default:
      return null;
  }
}
