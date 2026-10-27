import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState, type ReactNode } from 'react';
import { Platform, Pressable, Switch, TextInput, View, type TextInputProps } from 'react-native';
import { fmtDate, fmtTime, isoDate, isoTime, parseIsoDate } from '@/core/format';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, TOUCH } from '@/theme/tokens';
import { Button, Chip, Icon, Row, Text } from './primitives';
import { Sheet } from './Sheet';

function FieldShell({ label, error, hint, required, children }: { label: string; error?: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text variant="small" weight="600">
        {label}
        {required ? <Text tone="danger"> *</Text> : null}
      </Text>
      {children}
      {error ? (
        <Text variant="caption" tone="danger" accessibilityRole="alert">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" tone="muted">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

function useInputStyle(error?: string, multiline?: boolean, focused?: boolean) {
  const { colors, fontScale } = useTheme();
  return {
    minHeight: multiline ? 110 : 52,
    borderWidth: 1.5,
    borderColor: error ? colors.danger : focused ? colors.primary : colors.border,
    borderRadius: 14,
    paddingHorizontal: space.md,
    // Android clips glyphs with paddingVertical:0 + system font padding.
    paddingVertical: multiline ? space.md : Platform.OS === 'android' ? 12 : 0,
    backgroundColor: colors.card,
    color: colors.text,
    fontSize: 15 * fontScale,
    textAlignVertical: multiline ? ('top' as const) : ('center' as const),
    ...(Platform.OS === 'android'
      ? { underlineColorAndroid: 'transparent' as const, includeFontPadding: false }
      : null),
  };
}

export interface TextFieldProps extends Omit<TextInputProps, 'value' | 'onChangeText'> {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  error?: string;
  hint?: string;
  required?: boolean;
}

export function TextField({ label, value, onChangeText, error, hint, required, multiline, onFocus, onBlur, ...rest }: TextFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const style = useInputStyle(error, multiline, focused);
  return (
    <FieldShell label={label} error={error} hint={hint} required={required}>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        placeholderTextColor={colors.textMuted}
        style={style}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        {...rest}
      />
    </FieldShell>
  );
}

export function PasswordField(props: Omit<TextFieldProps, 'secureTextEntry'>) {
  const [shown, setShown] = useState(false);
  const [focused, setFocused] = useState(false);
  const { colors } = useTheme();
  const style = useInputStyle(props.error, false, focused);
  const { label, value, onChangeText, error, hint, required, onFocus, onBlur, ...rest } = props;
  return (
    <FieldShell label={label} error={error} hint={hint} required={required}>
      <View style={{ justifyContent: 'center' }}>
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!shown}
          autoCapitalize="none"
          autoCorrect={false}
          placeholderTextColor={colors.textFaint}
          style={[style, { paddingRight: 52 }]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={shown ? 'Hide password' : 'Show password'}
          onPress={() => setShown((s) => !s)}
          style={{ position: 'absolute', right: 0, width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name={shown ? 'eye-off-outline' : 'eye-outline'} />
        </Pressable>
      </View>
    </FieldShell>
  );
}

export interface Option {
  value: string;
  label: string;
  /** Secondary line shown in the picker sheet. */
  description?: string;
}

const MAX_SHEET_OPTIONS = 150;

/** Single choice from a list. Short lists render as chips; longer ones open a searchable sheet. */
export function SelectField({ label, value, options, onChange, error, hint, required, placeholder = 'Select…', clearable = true, testID, presentation }: {
  label: string;
  value: string;
  options: Option[];
  onChange: (v: string) => void;
  error?: string;
  hint?: string;
  required?: boolean;
  placeholder?: string;
  clearable?: boolean;
  testID?: string;
  presentation?: 'chips' | 'select';
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const { colors } = useTheme();
  const style = useInputStyle(error);
  const current = options.find((o) => o.value === value);
  if (options.length <= 5 && presentation !== 'select') {
    return (
      <FieldShell label={label} error={error} hint={hint} required={required}>
        <Row wrap>
          {options.map((o) => (
            <Chip key={o.value} label={o.label} selected={o.value === value} onPress={() => onChange(o.value === value && clearable && !required ? '' : o.value)} />
          ))}
        </Row>
      </FieldShell>
    );
  }
  const filtered = q ? options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())) : options;
  return (
    <FieldShell label={label} error={error} hint={hint} required={required}>
      <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={`${label}: ${current?.label ?? 'not set'}`} onPress={() => setOpen(true)} style={[style, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
        <Text tone={current ? 'default' : 'faint'} numberOfLines={1} style={{ flex: 1 }}>
          {current?.label ?? placeholder}
        </Text>
        <Icon name="chevron-down" size={18} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        {options.length > 8 ? (
          <TextInput value={q} onChangeText={setQ} placeholder="Search" placeholderTextColor={colors.textFaint} accessibilityLabel="Search options" style={style} />
        ) : null}
        {clearable && !required && value ? (
          <Pressable accessibilityRole="button" onPress={() => { onChange(''); setOpen(false); }} style={{ minHeight: TOUCH, justifyContent: 'center' }}>
            <Text tone="muted">Clear selection</Text>
          </Pressable>
        ) : null}
        {filtered.slice(0, MAX_SHEET_OPTIONS).map((o) => (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: o.value === value }}
            onPress={() => {
              onChange(o.value);
              setOpen(false);
              setQ('');
            }}
            style={{ minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.border }}
          >
            <View style={{ flex: 1, paddingVertical: o.description ? 6 : 0 }}>
              <Text weight={o.value === value ? '700' : '400'}>{o.label}</Text>
              {o.description ? (
                <Text variant="caption" tone="muted">
                  {o.description}
                </Text>
              ) : null}
            </View>
            {o.value === value ? <Icon name="checkmark" color={colors.primary} /> : null}
          </Pressable>
        ))}
        {filtered.length === 0 ? <Text tone="muted">No matches</Text> : null}
        {filtered.length > MAX_SHEET_OPTIONS ? <Text tone="muted">Type to narrow down {filtered.length - MAX_SHEET_OPTIONS} more…</Text> : null}
      </Sheet>
    </FieldShell>
  );
}

export function MultiSelectField({ label, value, options, onChange, error, hint }: { label: string; value: string[]; options: Option[]; onChange: (v: string[]) => void; error?: string; hint?: string }) {
  return (
    <FieldShell label={label} error={error} hint={hint}>
      <Row wrap>
        {options.map((o) => {
          const on = value.includes(o.value);
          return <Chip key={o.value} label={o.label} selected={on} onPress={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])} />;
        })}
      </Row>
    </FieldShell>
  );
}

type PickerMode = 'date' | 'time';

function PickerButton({ label, display, onPress, onClear, error }: { label: string; display: string; onPress: () => void; onClear?: () => void; error?: string }) {
  const style = useInputStyle(error);
  return (
    <Row>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${display || 'not set'}`} onPress={onPress} style={[style, { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
        <Icon name="calendar-outline" size={18} />
        <Text tone={display ? 'default' : 'faint'}>{display || 'Not set'}</Text>
      </Pressable>
      {onClear && display ? <Button small variant="ghost" title="Clear" onPress={onClear} /> : null}
    </Row>
  );
}

function usePicker() {
  const [ios, setIos] = useState<{ mode: PickerMode; value: Date; done: (d: Date) => void } | null>(null);
  const open = (mode: PickerMode, value: Date, done: (d: Date) => void) => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value, mode, is24Hour: true, onValueChange: (_e, d) => d && done(d) });
    } else setIos({ mode, value, done });
  };
  const sheet = ios ? (
    <Sheet visible onClose={() => setIos(null)} title={ios.mode === 'date' ? 'Pick a date' : 'Pick a time'} scroll={false}>
      <DateTimePicker value={ios.value} mode={ios.mode} display="spinner" onValueChange={(_e, d) => setIos((s) => (s ? { ...s, value: d } : s))} />
      <Button title="Done" onPress={() => { ios.done(ios.value); setIos(null); }} />
    </Sheet>
  ) : null;
  return { open, sheet };
}

/** YYYY-MM-DD string field. */
export function DateField({ label, value, onChange, error, hint, required }: { label: string; value: string; onChange: (v: string) => void; error?: string; hint?: string; required?: boolean }) {
  const picker = usePicker();
  return (
    <FieldShell label={label} error={error} hint={hint} required={required}>
      <PickerButton label={label} error={error} display={value ? fmtDate(value) : ''} onPress={() => picker.open('date', value ? parseIsoDate(value) : new Date(), (d) => onChange(isoDate(d)))} onClear={required ? undefined : () => onChange('')} />
      {picker.sheet}
    </FieldShell>
  );
}

/** HH:MM string field. */
export function TimeField({ label, value, onChange, error, hint, required }: { label: string; value: string; onChange: (v: string) => void; error?: string; hint?: string; required?: boolean }) {
  const picker = usePicker();
  const base = () => {
    const d = new Date();
    if (value) {
      const [h, m] = value.split(':').map(Number);
      d.setHours(h, m, 0, 0);
    }
    return d;
  };
  return (
    <FieldShell label={label} error={error} hint={hint} required={required}>
      <PickerButton label={label} error={error} display={value ? fmtTime(value) : ''} onPress={() => picker.open('time', base(), (d) => onChange(isoTime(d)))} onClear={required ? undefined : () => onChange('')} />
      {picker.sheet}
    </FieldShell>
  );
}

/** Epoch-milliseconds field edited as a date then a time. */
export function DateTimeField({ label, value, onChange, error, hint, required }: { label: string; value: number | null; onChange: (v: number | null) => void; error?: string; hint?: string; required?: boolean }) {
  const picker = usePicker();
  const current = value ? new Date(value) : null;
  const pickDate = () =>
    picker.open('date', current ?? new Date(), (d) => {
      const next = new Date(current ?? new Date());
      next.setFullYear(d.getFullYear(), d.getMonth(), d.getDate());
      if (!current) next.setHours(10, 0, 0, 0);
      onChange(next.getTime());
    });
  const pickTime = () =>
    picker.open('time', current ?? new Date(), (d) => {
      const next = new Date(current ?? new Date());
      next.setHours(d.getHours(), d.getMinutes(), 0, 0);
      onChange(next.getTime());
    });
  return (
    <FieldShell label={label} error={error} hint={hint} required={required}>
      <Row>
        <View style={{ flex: 1 }}>
          <PickerButton label={`${label} date`} error={error} display={current ? fmtDate(isoDate(current)) : ''} onPress={pickDate} />
        </View>
        <View style={{ flex: 1 }}>
          <PickerButton label={`${label} time`} error={error} display={current ? fmtTime(isoTime(current)) : ''} onPress={pickTime} onClear={required ? undefined : () => onChange(null)} />
        </View>
      </Row>
      {picker.sheet}
    </FieldShell>
  );
}

export function SwitchField({ label, value, onChange, hint, disabled }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string; disabled?:boolean }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="switch" disabled={disabled} accessibilityState={{ checked: value, disabled:!!disabled }} accessibilityLabel={label} onPress={() => onChange(!value)} style={{ minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <View style={{ flex: 1 }}>
        <Text weight="500">{label}</Text>
        {hint ? (
          <Text variant="caption" tone="faint">
            {hint}
          </Text>
        ) : null}
      </View>
      <Switch disabled={disabled} value={value} onValueChange={onChange} trackColor={{ true: colors.primary, false: colors.input }} thumbColor="#FFFFFF" accessibilityElementsHidden importantForAccessibility="no" />
    </Pressable>
  );
}

/** Free-form string list (tags, skills, pros/cons). */
export function ListField({ label, value, onChange, error, hint, placeholder = 'Add and press enter', max = 20, suggestions = [] }: { label: string; value: string[]; onChange: (v: string[]) => void; error?: string; hint?: string; placeholder?: string; max?: number; suggestions?: string[] }) {
  const [draft, setDraft] = useState('');
  const { colors } = useTheme();
  const style = useInputStyle(error);
  const add = (raw = draft) => {
    const v = raw.trim();
    if (v && !value.includes(v) && value.length < max) onChange([...value, v]);
    setDraft('');
  };
  const needle = draft.trim().toLowerCase();
  const matches = needle ? suggestions.filter((s) => !value.includes(s) && s.toLowerCase().includes(needle)).slice(0, 5) : [];
  return (
    <FieldShell label={label} error={error} hint={hint}>
      {value.length ? (
        <Row wrap>
          {value.map((t) => (
            <Pressable key={t} accessibilityRole="button" accessibilityLabel={`Remove ${t}`} onPress={() => onChange(value.filter((x) => x !== t))} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primarySoft, borderRadius: radius.pill, paddingHorizontal: 10, minHeight: 32 }}>
              <Text variant="small" tone="primary">
                {t}
              </Text>
              <Icon name="close" size={14} color={colors.primary} />
            </Pressable>
          ))}
        </Row>
      ) : null}
      <Row>
        <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={() => add()} blurOnSubmit={false} returnKeyType="done" placeholder={placeholder} placeholderTextColor={colors.textFaint} accessibilityLabel={`Add to ${label}`} style={[style, { flex: 1 }]} />
        <Button small variant="secondary" title="Add" onPress={() => add()} />
      </Row>
      {matches.length ? (
        <Row wrap>
          {matches.map((s) => (
            <Chip key={s} label={s} onPress={() => add(s)} />
          ))}
        </Row>
      ) : null}
    </FieldShell>
  );
}
