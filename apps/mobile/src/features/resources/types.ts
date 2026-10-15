import type { ComponentType } from 'react';
import type { ZodTypeAny } from 'zod';
import type { BadgeTone, IconName } from '@/ui/primitives';
import type { Option } from '@/ui/fields';

export type FieldType =
  | 'text'
  | 'textarea'
  | 'url'
  | 'email'
  | 'number'
  | 'date'
  | 'time'
  | 'datetime'
  | 'select'
  | 'switch'
  | 'tags'
  | 'list'
  | 'relation'
  | 'weekdays';

export type FormValues = Record<string, unknown>;

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  /** Enum values (labelled with `labelOf`) or explicit options, for `select`. */
  options?: readonly string[] | Option[];
  /** Resource key whose items become the options of a `relation` field. */
  relation?: string;
  required?: boolean;
  hint?: string;
  placeholder?: string;
  /** Initial value on create (value or factory). */
  initial?: unknown | (() => unknown);
  /** Only rendered when this returns true for the current form values. */
  visible?: (values: FormValues) => boolean;
  /** Group heading in long forms. */
  section?: string;
  /** Hidden from the detail view (e.g. long JSON content rendered elsewhere). */
  hideInDetail?: boolean;
  /** Only editable when creating (nested children are edited in place on the detail screen). */
  createOnly?: boolean;
}

export interface RowView {
  title: string;
  subtitle?: string | null;
  meta?: string | null;
  badge?: { label: string; tone?: BadgeTone; color?: string } | null;
  progress?: number | null;
  color?: string | null;
}

export interface ListFilter {
  /** Query parameter understood by the API list endpoint. */
  param: string;
  label: string;
  options: Option[];
}

// The registry mixes configs of different row types; their callbacks take `T` as a parameter, so `unknown` would not accept them.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface ResourceConfig<T = any> {
  key: string;
  endpoint: string;
  title: string;
  singular: string;
  icon: IconName;
  /** Create schema and partial update schema, shared with the API and website. */
  schema: ZodTypeAny;
  updateSchema: ZodTypeAny;
  fields: FieldDef[];
  /** Extra query parameters for the list request (sort, dir, fixed filters). */
  listQuery?: Record<string, string | number>;
  filters?: ListFilter[];
  searchable?: boolean;
  row: (item: T) => RowView;
  /** Shapes an API row into form values (defaults to copying field names). */
  toForm?: (item: T) => FormValues;
  /** Converts form units to API units before validation (e.g. LPA → rupees). */
  beforeParse?: (values: FormValues) => FormValues;
  /** Final payload tweaks after validation (e.g. dropping read-only keys). */
  toPayload?: (values: FormValues, mode: 'create' | 'edit') => FormValues;
  /** Custom sections shown under the detail fields (milestones, timeline, documents…). */
  DetailExtras?: ComponentType<{ item: T }>;
  /** Replaces the generic detail field list entirely. */
  DetailBody?: ComponentType<{ item: T }>;
  /** Summary cards above the list (the website's stats strip); hidden on pre-filtered sub-lists. */
  ListSummary?: ComponentType;
  /** Live feedback rendered under the form fields (e.g. schedule conflicts). */
  FormExtras?: ComponentType<{ values: FormValues; id?: string }>;
  empty: { title: string; body: string };
  canCreate?: boolean;
  canDelete?: boolean;
  /** Title for the detail screen. */
  heading?: (item: T) => string;
  /** For endpoints without `GET /:id`: how to load one item for editing. */
  fetchItem?: (id: string) => Promise<T>;
  /** Rows open the edit form directly and saving returns to the list (no detail screen). */
  noDetail?: boolean;
  /** Overrides the DELETE path (e.g. to add query flags). */
  deletePath?: (id: string) => string;
  /** Confirmation text shown before deleting. */
  deleteMessage?: (item: T) => string;
  /** Called with the API response after a successful save. */
  onSaved?: (saved: T, mode: 'create' | 'edit') => void;
}
