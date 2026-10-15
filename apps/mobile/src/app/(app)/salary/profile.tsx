import { fmtLpa, labelOf, salaryProfileSchema, SIGNAL_LABELS } from '@progressstack/shared';
import { Stack as RouterStack } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ApiError, describeError } from '@/core/api/client';
import { MAX_UPLOAD_BYTES, openStoredFile, pickFile, type PickedFile } from '@/core/files';
import { fmtDateTime } from '@/core/format';
import { FieldControl } from '@/features/resources/FieldControl';
import { serverFieldErrors, zodErrors } from '@/features/resources/form';
import type { FieldDef, FormValues } from '@/features/resources/types';
import { useDeleteResume, useResume, useSalaryProfile, useSaveSalaryProfile, useUploadResume, type SalaryProfile, type SkillWithAssessment } from '@/features/salary/api';
import { lpaField, Notice, toPayload } from '@/features/salary/components';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { confirm, notify } from '@/ui/confirm';
import { TextField } from '@/ui/fields';
import { Badge, Button, Card, Divider, Icon, Row, SectionHeader, Stack, Text, type BadgeTone } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { EmptyState, ErrorState, LoadingState } from '@/ui/states';

const MONEY = ['currentCtc', 'fixedAnnual', 'variableAnnual', 'annualBonus', 'minAcceptable', 'targetCtc', 'aspirationalCtc'];
const NUMBERS = ['experienceYears', 'noticePeriodDays', 'lastIncrementPct', 'monthlyDeductions'];
const lpa = (name: string, label: string): FieldDef => ({ name, label: `${label} (LPA)`, type: 'number', placeholder: 'e.g. 5.5' });

const FIELDS: FieldDef[] = [
  { name: 'currentCompany', label: 'Current company', type: 'text' },
  { name: 'currentTitle', label: 'Current job title', type: 'text', placeholder: 'e.g. Node.js Backend Developer' },
  { name: 'experienceYears', label: 'Total professional experience (years)', type: 'number' },
  { name: 'noticePeriodDays', label: 'Notice period (days)', type: 'number' },
  lpa('currentCtc', 'Current annual CTC'),
  lpa('fixedAnnual', 'Fixed annual salary'),
  lpa('variableAnnual', 'Variable compensation'),
  lpa('annualBonus', 'Annual bonus'),
  { name: 'otherBenefits', label: 'Other benefits', type: 'textarea', placeholder: 'Insurance, meal cards, ESOPs, allowances…' },
  { name: 'currentLocation', label: 'Current location', type: 'text' },
  { name: 'expectedJoiningDate', label: 'Expected joining date', type: 'date' },
  { name: 'preferredLocations', label: 'Preferred job locations', type: 'tags' },
  { name: 'preferredRoles', label: 'Preferred roles', type: 'tags' },
  lpa('minAcceptable', 'Minimum acceptable salary'),
  lpa('targetCtc', 'Target salary'),
  lpa('aspirationalCtc', 'Aspirational salary'),
  { name: 'lastIncrementPct', label: 'Last salary increment (%)', type: 'number' },
  { name: 'lastIncrementDate', label: 'Last increment date', type: 'date' },
  { name: 'monthlyDeductions', label: 'Monthly deductions in ₹ (PF, professional tax, TDS)', type: 'number', placeholder: 'Used only for take-home estimates' },
  { name: 'confirmed', label: 'I confirm these values are accurate', type: 'switch' },
];

const str = (v: unknown) => (v === null || v === undefined ? '' : String(v));

function toForm(p: SalaryProfile | null): FormValues {
  return {
    currentCompany: str(p?.currentCompany),
    currentTitle: str(p?.currentTitle),
    experienceYears: str(p?.experienceYears),
    noticePeriodDays: str(p?.noticePeriodDays),
    otherBenefits: str(p?.otherBenefits),
    currentLocation: str(p?.currentLocation),
    expectedJoiningDate: str(p?.expectedJoiningDate),
    preferredLocations: p?.preferredLocations ?? [],
    preferredRoles: p?.preferredRoles ?? [],
    lastIncrementPct: str(p?.lastIncrementPct),
    lastIncrementDate: str(p?.lastIncrementDate),
    monthlyDeductions: str(p?.monthlyDeductions),
    confirmed: p?.confirmed ?? false,
    ...Object.fromEntries(MONEY.map((k) => [k, lpaField(p?.[k as keyof SalaryProfile] as number | null)])),
  };
}

function ProfileForm() {
  const q = useSalaryProfile();
  const save = useSaveSalaryProfile();
  const p = q.data?.profile ?? null;
  const s = q.data?.suggestions;
  const [values, setValues] = useState<FormValues | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (q.data) setValues(toForm(q.data.profile));
  }, [q.data]);

  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!values) return <LoadingState rows={5} />;

  const set = (name: string, v: unknown) => {
    setValues((cur) => ({ ...cur!, [name]: v }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: '' }));
  };
  const hasSuggestions = Boolean(!p && s && (s.currentTitle || s.currentLocation));

  const submit = async () => {
    const payload = toPayload(
      Object.fromEntries(Object.entries(values).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])),
      MONEY,
      NUMBERS,
    );
    for (const k of Object.keys(payload)) if (payload[k] === '') payload[k] = null;
    const parsed = salaryProfileSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error.issues));
      notify('Check the highlighted fields');
      return;
    }
    try {
      const res = await save.mutateAsync(parsed.data);
      setErrors({});
      notify(res.profile.confirmed ? 'Profile saved and confirmed' : 'Profile saved as unconfirmed');
    } catch (e) {
      if (e instanceof ApiError && e.fields) setErrors(serverFieldErrors(e.fields));
      notify('Could not save', describeError(e));
    }
  };

  return (
    <Card>
      <Stack gap={space.md}>
        <Row>
          <Text variant="title" style={{ flex: 1 }}>
            My salary profile
          </Text>
          {p ? <Badge label={p.confirmed ? `Confirmed ${p.confirmedAt ? fmtDateTime(p.confirmedAt) : ''}`.trim() : 'Not confirmed'} tone={p.confirmed ? 'success' : 'warning'} /> : null}
        </Row>
        <Text variant="caption" tone="muted">
          Private to your account. Amounts are annual, in lakhs per annum (LPA).
        </Text>
        {!p ? (
          <Notice title="Nothing saved yet">
            Enter only figures you can verify from your offer letter or payslips. Values stay marked as unconfirmed until you turn on the confirmation switch.
          </Notice>
        ) : !p.confirmed ? (
          <Notice tone="warn">These values are saved but unconfirmed, so estimates treat them as assumptions. Review them and turn on the confirmation switch.</Notice>
        ) : null}
        {hasSuggestions ? (
          <Notice title="From your account profile">
            <Text variant="small">
              {[s?.currentTitle && `Title: ${s.currentTitle}`, s?.currentLocation && `Location: ${s.currentLocation}`, s?.experience && `Experience: ${labelOf(s.experience)}`]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            <Button
              small
              variant="secondary"
              title="Fill these in (unconfirmed)"
              onPress={() => setValues((cur) => ({ ...cur!, currentTitle: s?.currentTitle ?? '', currentLocation: s?.currentLocation ?? '', confirmed: false }))}
              style={{ alignSelf: 'flex-start', marginTop: space.xs }}
            />
          </Notice>
        ) : null}
        {FIELDS.map((f) => (
          <FieldControl key={f.name} field={f} values={values} set={set} error={errors[f.name]} />
        ))}
        {errors._form ? <Text tone="danger">{errors._form}</Text> : null}
        <Text variant="caption" tone="muted">
          {p?.currentCtc ? `Saved current CTC: ${fmtLpa(p.currentCtc)}` : 'Salary details are never shown in activity feeds or search.'}
        </Text>
        <Button title="Save profile" icon="save-outline" loading={save.isPending} onPress={submit} testID="salary-profile-save" />
      </Stack>
    </Card>
  );
}

const EVIDENCE: Record<string, { label: string; tone: BadgeTone }> = {
  employer: { label: 'Employer work', tone: 'success' },
  project: { label: 'Projects only', tone: 'info' },
  listed: { label: 'Listed only', tone: 'neutral' },
};

function SkillRow({ s }: { s: SkillWithAssessment }) {
  const ev = EVIDENCE[s.evidence] ?? EVIDENCE.listed;
  return (
    <Row style={{ alignItems: 'flex-start', paddingVertical: 6 }}>
      <View style={{ flex: 1 }}>
        <Text variant="small" weight="600">
          {s.label}
          {s.core ? <Text variant="caption" tone="muted"> · core</Text> : null}
        </Text>
        {s.snippet ? (
          <Text variant="caption" tone="muted" numberOfLines={2}>
            “{s.snippet}”
          </Text>
        ) : null}
      </View>
      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <Badge label={ev.label} tone={ev.tone} />
        <Text variant="caption" tone="faint">
          {s.assessed ? `Assessed ${s.assessed.avg}% · ${s.assessed.attempts}×` : 'Not assessed'}
        </Text>
      </View>
    </Row>
  );
}

const MIN_TEXT = 200;

/**
 * The API analyses resume text only (the website extracts it from the PDF in the browser). The app has
 * no PDF text extractor, so the text is pasted; a PDF can be attached so the original is kept with it.
 */
function ResumeSection() {
  const { colors } = useTheme();
  const q = useResume();
  const upload = useUploadResume();
  const remove = useDeleteResume();
  const [text, setText] = useState('');
  const [file, setFile] = useState<PickedFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const r = q.data?.resume ?? null;
  const a = r?.analysis;

  const attach = async () => {
    setError(null);
    const picked = await pickFile(['application/pdf']);
    if (!picked) return;
    if (picked.type !== 'application/pdf') return setError('Choose a PDF file.');
    if (picked.size === 0) return setError('This file is empty. Choose your resume PDF.');
    if (picked.size && picked.size > MAX_UPLOAD_BYTES) return setError('The PDF is larger than 10 MB.');
    setFile(picked);
  };

  const analyse = async () => {
    setError(null);
    try {
      await upload.mutateAsync({ file, text: text.trim(), fileName: file ? null : 'Pasted text' });
      setText('');
      setFile(null);
      notify('Resume analysed');
    } catch (e) {
      setError(e instanceof ApiError && e.fields?.file?.[0] ? e.fields.file[0] : describeError(e));
    }
  };

  return (
    <Card>
      <Stack gap={space.md}>
        <Text variant="title">Resume & role analysis</Text>
        <Text variant="caption" tone="muted">
          Keyword evidence from your latest resume. Not an ATS score.
        </Text>
        <Notice>
          Paste the full text of your resume (copy it from the PDF or document). Reading text out of a PDF happens on the website; here you can attach the PDF so it is stored with the analysis.
        </Notice>
        {error ? <Notice tone="warn">{error}</Notice> : null}
        <TextField
          label="Resume text"
          value={text}
          onChangeText={setText}
          multiline
          placeholder="Include the Experience and Projects headings."
          hint={`${text.trim().length} characters · at least ${MIN_TEXT} needed`}
          testID="resume-text"
        />
        <Row wrap>
          <Button small variant="secondary" icon="attach-outline" title={file ? 'Change PDF' : 'Attach PDF (optional)'} onPress={attach} />
          {file ? (
            <Row gap={4} style={{ flex: 1 }}>
              <Text variant="caption" numberOfLines={1} style={{ flexShrink: 1 }}>
                {file.name}
              </Text>
              <Icon name="close-circle" size={18} color={colors.textFaint} />
              <Text variant="caption" tone="primary" onPress={() => setFile(null)} accessibilityRole="button">
                Remove
              </Text>
            </Row>
          ) : null}
        </Row>
        <Button title={r ? 'Analyse new version' : 'Analyse resume'} icon="analytics-outline" disabled={text.trim().length < MIN_TEXT} loading={upload.isPending} onPress={analyse} />

        {q.isLoading ? (
          <LoadingState rows={3} />
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} compact />
        ) : !r || !a ? (
          <EmptyState compact icon="document-text-outline" title="No resume analysed" body="Your resume text is analysed by your own ProgressStack account and stored privately." />
        ) : (
          <Stack gap={space.md}>
            <Divider />
            <Row>
              <View style={{ flex: 1 }}>
                {r.fileKey ? (
                  <Text variant="small" tone="primary" accessibilityRole="link" onPress={() => openStoredFile(r.fileKey!).catch((e) => notify('Could not open file', describeError(e)))}>
                    {r.fileName}
                  </Text>
                ) : (
                  <Text variant="small">{r.fileName ?? 'Pasted text'}</Text>
                )}
                <Text variant="caption" tone="muted">
                  Analysed {fmtDateTime(r.createdAt)}
                </Text>
              </View>
              <Button
                small
                variant="ghost"
                icon="trash-outline"
                title="Delete"
                onPress={async () => {
                  if (await confirm('Delete resume?', 'Delete this resume and its analysis? The stored PDF is removed too.')) remove.mutate(r.id);
                }}
              />
            </Row>

            <SectionHeader title={`Alignment with ${a.alignment.role}`} />
            <Row wrap gap={space.sm}>
              {[
                { label: 'Employer evidence', value: a.alignment.employer, tone: 'success' as const },
                { label: 'Projects only', value: a.alignment.projectOnly, tone: 'primary' as const },
                { label: 'Listed only', value: a.alignment.listedOnly, tone: 'muted' as const },
                { label: 'Not found', value: a.alignment.missing, tone: 'danger' as const },
              ].map((x) => (
                <Card key={x.label} style={{ flexBasis: '47%', flexGrow: 1, padding: space.sm }}>
                  <Text variant="heading" tone={x.tone}>
                    {x.value}
                    <Text variant="caption" tone="muted">
                      /{a.alignment.coreTotal}
                    </Text>
                  </Text>
                  <Text variant="caption" tone="muted">
                    {x.label}
                  </Text>
                </Card>
              ))}
            </Row>
            <Text variant="caption" tone="muted">
              Counts of the {a.alignment.coreTotal} core backend skills. Projects are not treated as employer production experience, and nothing here proves proficiency until you are assessed.
            </Text>

            <Text weight="700">Experience</Text>
            <Text variant="small" tone="muted">
              Stated on resume: {a.experience.statedYears != null ? `${a.experience.statedYears}+ years` : 'not stated'}
            </Text>
            <Text variant="small" tone="muted">
              From dated roles: {a.experience.rangeYears != null ? `${a.experience.rangeYears} years across ${a.experience.ranges} ranges` : 'no dated roles found'}
            </Text>
            <Text weight="700">Relevant job levels</Text>
            {a.levels.map((l) => (
              <Text key={l} variant="small" tone="muted">
                • {l}
              </Text>
            ))}
            <Text variant="caption" tone="faint">
              Typical titles for this experience band; levelling varies by company.
            </Text>

            <Text weight="700">Evidence signals</Text>
            {Object.entries(a.signals).map(([key, sig]) => (
              <Row key={key} style={{ alignItems: 'flex-start' }}>
                <Icon name={sig.employer ? 'checkmark-circle' : 'alert-circle-outline'} size={16} color={sig.employer ? colors.success : colors.warning} />
                <Text variant="small" style={{ flex: 1 }}>
                  <Text variant="small" weight="600">
                    {SIGNAL_LABELS[key] ?? sig.label}
                  </Text>
                  <Text variant="small" tone="muted">
                    {' '}
                    — {sig.employer ? 'found in work experience' : sig.found ? 'only outside work experience' : 'no evidence found'}
                  </Text>
                </Text>
              </Row>
            ))}

            <Text weight="700">Skills found ({a.skills.length})</Text>
            <View>
              {a.skills.map((s) => (
                <SkillRow key={s.key} s={s} />
              ))}
            </View>
            {a.missingCore.length ? (
              <Text variant="small" tone="muted">
                <Text variant="small" weight="600">
                  Core skills not found:
                </Text>{' '}
                {a.missingCore.map((m) => m.label).join(', ')}
              </Text>
            ) : null}

            {r.needsAssessment.length ? (
              <Stack gap={space.xs}>
                <Text weight="700">Skills requiring assessment</Text>
                <Text variant="caption" tone="muted">
                  On your resume but without at least two ProgressStack assessments averaging 70%+.
                </Text>
                <Row wrap gap={6}>
                  {r.needsAssessment.map((n) => (
                    <Badge key={n.key} label={n.label} tone="warning" />
                  ))}
                </Row>
              </Stack>
            ) : null}

            <Text weight="700">Suggested preparation priorities</Text>
            {a.priorities.map((p, i) => (
              <Text key={p.key} variant="small">
                {i + 1}. <Text weight="600">{p.title}</Text>
                <Text tone="muted"> — {p.reason}</Text>
              </Text>
            ))}
          </Stack>
        )}
      </Stack>
    </Card>
  );
}

export default function SalaryProfileScreen() {
  return (
    <Screen testID="salary-profile-screen">
      <RouterStack.Screen options={{ title: 'My profile & resume' }} />
      <ProfileForm />
      <ResumeSection />
    </Screen>
  );
}
