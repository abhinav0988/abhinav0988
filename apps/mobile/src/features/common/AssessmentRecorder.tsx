import { ASSESSMENT_DIFFICULTIES, assessmentSchema } from '@progressstack/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { api, ApiError } from '@/core/api/client';
import { fmtDate } from '@/core/format';
import { parseWith, serverFieldErrors } from '../resources/form';
import { useApiMutation } from '../resources/hooks';
import { SelectField, TextField } from '@/ui/fields';
import { Badge, Button, Card, Stack, Text } from '@/ui/primitives';
import { Sheet } from '@/ui/Sheet';

interface Result {
  id: string;
  score: number;
  band: string;
  weakPointId: string;
  revisionDueDate: string | null;
  status: string;
  progress: number;
  created: boolean;
}

const newKey = () => `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/**
 * Records a real scored attempt (`POST /assessments`). The API creates or updates the matching weak
 * point and schedules revision; nothing is marked mastered from one attempt.
 */
export function AssessmentRecorder({ kind, weakPointId, label = 'Record scored attempt', concept = '' }: { kind: 'interview' | 'communication'; weakPointId?: string; label?: string; concept?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [dedupeKey, setDedupeKey] = useState(newKey);
  const save = useApiMutation((body: Record<string, unknown>) => api.post<Result>('/assessments', body), { silent: true });
  const set = (k: string) => (v: string) => setValues((s) => ({ ...s, [k]: v }));

  const start = () => {
    setValues({ concept, question: '', score: '', difficulty: '', myAnswer: '', expectedAnswer: '' });
    setErrors({});
    setResult(null);
    setDedupeKey(newKey());
    setOpen(true);
  };
  const submit = async () => {
    const parsed = parseWith(assessmentSchema, { ...values, kind, weakPointId: weakPointId ?? '', difficulty: values.difficulty || undefined, dedupeKey });
    if (!parsed.ok) return setErrors(parsed.errors);
    try {
      setResult(await save.mutateAsync(parsed.data));
    } catch (e) {
      if (e instanceof ApiError) setErrors({ ...serverFieldErrors(e.fields), _form: e.message });
    }
  };

  return (
    <>
      <Button variant="secondary" icon="ribbon-outline" title={label} onPress={start} />
      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        {result ? (
          <Card>
            <Stack gap={8}>
              <Text variant="title">Score {result.score}/100</Text>
              <Badge label={result.band.replace(/_/g, ' ')} tone={result.score >= 80 ? 'success' : result.score >= 50 ? 'warning' : 'danger'} />
              <Text tone="muted">
                Weak point is now {result.status.replace(/_/g, ' ')} at {result.progress}%.
                {result.revisionDueDate ? ` Revision scheduled for ${fmtDate(result.revisionDueDate)}.` : ''}
              </Text>
              <Button
                title="Open weak point"
                onPress={() => {
                  setOpen(false);
                  router.push(`/r/weak-points/${result.weakPointId}`);
                }}
              />
            </Stack>
          </Card>
        ) : (
          <Stack>
            <TextField label="Concept" required value={values.concept ?? ''} onChangeText={set('concept')} error={errors.concept} placeholder="e.g. Database indexing" />
            <TextField label="Question" required multiline value={values.question ?? ''} onChangeText={set('question')} error={errors.question} />
            <TextField label="Score (0–100)" required keyboardType="number-pad" value={values.score ?? ''} onChangeText={set('score')} error={errors.score} hint="Your honest score for this attempt" />
            <SelectField label="Difficulty" value={values.difficulty ?? ''} options={ASSESSMENT_DIFFICULTIES.map((d) => ({ value: d, label: d[0].toUpperCase() + d.slice(1) }))} onChange={set('difficulty')} />
            <TextField label="My answer" multiline value={values.myAnswer ?? ''} onChangeText={set('myAnswer')} error={errors.myAnswer} />
            <TextField label="Expected answer" multiline value={values.expectedAnswer ?? ''} onChangeText={set('expectedAnswer')} error={errors.expectedAnswer} />
            {errors._form ? <Text tone="danger">{errors._form}</Text> : null}
            <Button title="Save attempt" loading={save.isPending} onPress={submit} />
          </Stack>
        )}
      </Sheet>
    </>
  );
}
