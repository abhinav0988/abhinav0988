import { labelOf, SCHEDULE_TEMPLATE_KEYS, scheduleSettingsSchema, type ScheduleTemplateKey } from '@progressstack/shared';
import { Stack as RouterStack, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { describeError } from '@/core/api/client';
import { fmtDate, isoDate } from '@/core/format';
import { zodErrors } from '@/features/resources/form';
import { useSaveScheduleSettings, useScheduleSettings } from '@/features/schedule/api';
import { DOW } from '@/features/schedule/configs';
import type { ScheduleSettings, Template } from '@/features/schedule/types';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { confirm, notify } from '@/ui/confirm';
import { DateField, SelectField, SwitchField, TextField, TimeField } from '@/ui/fields';
import { Button, Card, Chip, IconButton, Row, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { ErrorState, LoadingState } from '@/ui/states';

const TEMPLATE_HELP: Record<ScheduleTemplateKey, string> = {
  weekday: 'Office day',
  saturday: 'Not assumed free; set work hours if you work Saturdays',
  sunday: 'Rest and catch-up',
  leave: 'Holiday or leave',
  interview: 'Used automatically on days with an interview',
  busy: 'Long office day or travel',
  recovery: 'Sick, exhausted, or after a hard week: rest first, one light task',
};
const templateOptions = SCHEDULE_TEMPLATE_KEYS.map((k) => ({ value: k, label: labelOf(k) }));
const num = (s: string, fallback: number) => (s.trim() === '' || Number.isNaN(Number(s)) ? fallback : Number(s));

function TemplateEditor({ name, tpl, onChange, error }: { name: ScheduleTemplateKey; tpl: Template; onChange: (p: Partial<Template>) => void; error?: string }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderWidth: 1, borderColor: error ? colors.danger : colors.border, borderRadius: radius.md, padding: space.md, gap: space.md }}>
      <Row>
        <View style={{ flex: 1 }}>
          <Text weight="700">{labelOf(name)}</Text>
          <Text variant="caption" tone="muted">
            {TEMPLATE_HELP[name]}
          </Text>
        </View>
        <IconButton icon={open ? 'chevron-up' : 'chevron-down'} label={`${open ? 'Collapse' : 'Edit'} ${labelOf(name)} template`} onPress={() => setOpen((o) => !o)} />
      </Row>
      {error ? (
        <Text variant="caption" tone="danger">
          {error}
        </Text>
      ) : null}
      {open ? (
        <Stack>
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <TimeField label="Work start" value={tpl.workStart ?? ''} onChange={(v) => onChange({ workStart: v || null })} hint="Empty = no office" />
            </View>
            <View style={{ flex: 1 }}>
              <TimeField label="Work end" value={tpl.workEnd ?? ''} onChange={(v) => onChange({ workEnd: v || null })} />
            </View>
          </Row>
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <TimeField label="Study from" required value={tpl.studyStart} onChange={(v) => onChange({ studyStart: v })} />
            </View>
            <View style={{ flex: 1 }}>
              <TimeField label="Study until" required value={tpl.studyEnd} onChange={(v) => onChange({ studyEnd: v })} />
            </View>
          </Row>
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <TextField label="Commute (min each way)" keyboardType="number-pad" value={String(tpl.commuteMin)} onChangeText={(v) => onChange({ commuteMin: num(v, 0) })} />
            </View>
            <View style={{ flex: 1 }}>
              <TextField label="Max tasks / day" keyboardType="number-pad" value={String(tpl.maxTasks)} onChangeText={(v) => onChange({ maxTasks: num(v, 1) })} />
            </View>
          </Row>
          <TextField label="Study target (min)" keyboardType="number-pad" value={String(tpl.studyTargetMin)} onChangeText={(v) => onChange({ studyTargetMin: num(v, 0) })} />
          <Text variant="small" weight="600">
            Breaks and personal commitments
          </Text>
          {tpl.blocks.map((b, i) => (
            <View key={i} style={{ gap: space.sm, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space.sm }}>
              <Row>
                <View style={{ flex: 1 }}>
                  <TextField label="Label" value={b.label} onChangeText={(v) => onChange({ blocks: tpl.blocks.map((x, j) => (j === i ? { ...x, label: v } : x)) })} />
                </View>
                <IconButton icon="trash-outline" label="Remove block" onPress={() => onChange({ blocks: tpl.blocks.filter((_, j) => j !== i) })} />
              </Row>
              <Row style={{ alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <TimeField label="Start" required value={b.start} onChange={(v) => onChange({ blocks: tpl.blocks.map((x, j) => (j === i ? { ...x, start: v } : x)) })} />
                </View>
                <View style={{ flex: 1 }}>
                  <TimeField label="End" required value={b.end} onChange={(v) => onChange({ blocks: tpl.blocks.map((x, j) => (j === i ? { ...x, end: v } : x)) })} />
                </View>
              </Row>
            </View>
          ))}
          <Button
            small
            variant="ghost"
            icon="add"
            title="Add block"
            disabled={tpl.blocks.length >= 10}
            onPress={() => onChange({ blocks: [...tpl.blocks, { label: 'Break', start: '13:00', end: '14:00' }] })}
          />
        </Stack>
      ) : (
        <Text variant="caption" tone="muted">
          {tpl.workStart && tpl.workEnd ? `Work ${tpl.workStart}–${tpl.workEnd}` : 'No office'} · study {tpl.studyStart}–{tpl.studyEnd} · max {tpl.maxTasks} tasks · target {tpl.studyTargetMin} min
        </Text>
      )}
    </View>
  );
}

export default function Routines() {
  const navigation = useNavigation();
  const q = useScheduleSettings();
  const save = useSaveScheduleSettings();
  const [draft, setDraft] = useState<ScheduleSettings | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [overrideDate, setOverrideDate] = useState(isoDate());
  const [overrideKey, setOverrideKey] = useState<ScheduleTemplateKey>('leave');
  useEffect(() => {
    if (q.data) setDraft(structuredClone(q.data));
  }, [q.data]);
  const dirty = !!draft && JSON.stringify(draft) !== JSON.stringify(q.data);

  useEffect(
    () =>
      navigation.addListener('beforeRemove', (e: { preventDefault: () => void; data: { action: unknown } }) => {
        if (!dirty) return;
        e.preventDefault();
        confirm('Discard routine changes?', 'Your edits have not been saved.', 'Discard').then((ok) => ok && navigation.dispatch(e.data.action as never));
      }),
    [navigation, dirty],
  );

  const onSave = async () => {
    if (!draft) return;
    const parsed = scheduleSettingsSchema.safeParse(draft);
    if (!parsed.success) {
      const byTemplate: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] === 'templates' ? String(issue.path[1]) : String(issue.path[0]);
        byTemplate[key] ??= issue.message;
      }
      setErrors({ ...zodErrors(parsed.error.issues), ...byTemplate });
      notify('Check your routine', Object.values(byTemplate)[0] ?? 'Some values are invalid.');
      return;
    }
    setErrors({});
    try {
      const saved = await save.mutateAsync(parsed.data as ScheduleSettings);
      setDraft(structuredClone(saved));
      notify('Routine saved');
    } catch (e) {
      notify('Could not save routine', describeError(e));
    }
  };

  const setTpl = (key: ScheduleTemplateKey, patch: Partial<Template>) => draft && setDraft({ ...draft, templates: { ...draft.templates, [key]: { ...draft.templates[key], ...patch } } });

  return (
    <Screen testID="routines-screen">
      <RouterStack.Screen options={{ title: 'Routine templates' }} />
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !draft ? (
        <LoadingState />
      ) : (
        <>
          <Text variant="small" tone="muted">
            Office hours, study windows and daily limits. Recovery and conflict checks use these.
          </Text>
          <Card>
            <SwitchField
              label="Automatic recovery"
              value={draft.autoRecover}
              onChange={(v) => setDraft({ ...draft, autoRecover: v })}
              hint="When on, the hourly job moves missed study, practice and application tasks into the next free slot. When off, missed work waits for you on Missed & overdue."
            />
          </Card>
          <Card>
            <Text variant="title">Weekly pattern</Text>
            <Stack style={{ marginTop: space.md }}>
              {DOW.map((d, i) => (
                <SelectField
                  key={d}
                  label={d}
                  required
                  value={draft.dayMap[i]}
                  options={templateOptions}
                  onChange={(v) => {
                    const dayMap = [...draft.dayMap];
                    dayMap[i] = v as ScheduleTemplateKey;
                    setDraft({ ...draft, dayMap });
                  }}
                />
              ))}
            </Stack>
          </Card>
          <Card>
            <Text variant="title">One-off days</Text>
            <Stack style={{ marginTop: space.md }}>
              <DateField label="Date" required value={overrideDate} onChange={setOverrideDate} />
              <SelectField label="Use template" required value={overrideKey} options={templateOptions} onChange={(v) => setOverrideKey(v as ScheduleTemplateKey)} />
              <Button small variant="secondary" icon="add" title="Add one-off day" disabled={!overrideDate} onPress={() => setDraft({ ...draft, overrides: { ...draft.overrides, [overrideDate]: overrideKey } })} />
              <Row wrap>
                {Object.entries(draft.overrides)
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([date, key]) => (
                    <Chip
                      key={date}
                      label={`${fmtDate(date)}: ${labelOf(key)}  ✕`}
                      onPress={() => {
                        const overrides = { ...draft.overrides };
                        delete overrides[date];
                        setDraft({ ...draft, overrides });
                      }}
                    />
                  ))}
              </Row>
              {!Object.keys(draft.overrides).length ? (
                <Text variant="caption" tone="muted">
                  No one-off days. Add leave, interview or busy days here.
                </Text>
              ) : (
                <Text variant="caption" tone="faint">
                  Tap a day to remove it.
                </Text>
              )}
            </Stack>
          </Card>
          <Text variant="title">Templates</Text>
          {SCHEDULE_TEMPLATE_KEYS.map((key) => (
            <TemplateEditor key={key} name={key} tpl={draft.templates[key]} error={errors[key]} onChange={(p) => setTpl(key, p)} />
          ))}
          <Row>
            <View style={{ flex: 1 }}>
              <Button variant="ghost" title="Discard" disabled={!dirty} onPress={() => q.data && setDraft(structuredClone(q.data))} />
            </View>
            <View style={{ flex: 1 }}>
              <Button testID="routines-save" title="Save routine" disabled={!dirty} loading={save.isPending} onPress={onSave} />
            </View>
          </Row>
        </>
      )}
    </Screen>
  );
}
