import { useRef, useState } from 'react';
import { CheckCircle2, CircleAlert, FileText, FileUp, Trash2 } from 'lucide-react';
import { SIGNAL_LABELS } from '@progressstack/shared';
import { fileUrl } from '@/lib/api';
import { fmtDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/form';
import { Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/misc';
import { Badge } from '@/components/shared/badges';
import { useConfirm } from '@/components/shared/confirm';
import { QueryError } from '@/components/shared/QueryState';
import { useDeleteResume, useResume, useUploadResume, type SkillWithAssessment } from './api';
import { extractPdfText } from './resumePdf';
import { Notice } from './shared';

const EVIDENCE: Record<string, { label: string; tone: 'green' | 'blue' | 'slate' }> = {
  employer: { label: 'Employer work', tone: 'green' },
  project: { label: 'Projects only', tone: 'blue' },
  listed: { label: 'Listed only', tone: 'slate' },
};

function SkillRow({ s }: { s: SkillWithAssessment }) {
  const ev = EVIDENCE[s.evidence];
  return (
    <li className="flex items-start justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="text-sm font-medium">
          {s.label} {s.core && <span className="text-[11px] font-normal text-muted-foreground">· core</span>}
        </p>
        {s.snippet && <p className="line-clamp-2 text-xs text-muted-foreground">“{s.snippet}”</p>}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <Badge tone={ev.tone}>{ev.label}</Badge>
        <span className="text-[11px] text-muted-foreground">{s.assessed ? `Assessed ${s.assessed.avg}% · ${s.assessed.attempts}×` : 'Not assessed'}</span>
      </div>
    </li>
  );
}

export function ResumeSection() {
  const q = useResume();
  const upload = useUploadResume();
  const remove = useDeleteResume();
  const confirm = useConfirm();
  const input = useRef<HTMLInputElement>(null);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pasting, setPasting] = useState(false);
  const [text, setText] = useState('');

  const onFile = async (file: File | undefined) => {
    setError(null);
    if (!file) return;
    if (file.type !== 'application/pdf') return setError('Choose a PDF file.');
    if (file.size === 0) return setError('This file is empty. Choose your resume PDF.');
    if (file.size > 10 * 1024 * 1024) return setError('The PDF is larger than 10 MB.');
    setExtracting(true);
    try {
      let extracted: string;
      try {
        extracted = (await extractPdfText(file)).text;
      } catch {
        setError('This file could not be read as a PDF. It may be damaged or not a real PDF — export it again, or paste the resume text instead.');
        return;
      }
      if (extracted.length < 200) {
        setError('Very little text could be read from this PDF (it may be scanned). Paste the resume text instead.');
        setPasting(true);
        return;
      }
      await upload.mutateAsync({ file, text: extracted });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not upload this PDF.');
    } finally {
      setExtracting(false);
      if (input.current) input.current.value = '';
    }
  };

  const r = q.data?.resume ?? null;
  const a = r?.analysis;
  const busy = extracting || upload.isPending;

  return (
    <Card>
      <CardHeader
        title="Resume & role analysis"
        subtitle="Keyword evidence from your latest resume. Not an ATS score."
        icon={<FileText className="size-5 text-primary" />}
        action={
          <>
            <input ref={input} type="file" accept="application/pdf" className="hidden" aria-label="Upload resume PDF" onChange={(e) => onFile(e.target.files?.[0])} />
            <Button size="sm" variant="outline" loading={busy} onClick={() => input.current?.click()}>
              <FileUp /> {r ? 'Upload new PDF' : 'Upload PDF'}
            </Button>
          </>
        }
      />
      <div className="space-y-4 px-3 pb-5 sm:px-5">
        {error && <Notice tone="warn">{error}</Notice>}
        <button type="button" className="text-xs text-primary hover:underline" onClick={() => setPasting((v) => !v)}>
          {pasting ? 'Hide text box' : 'Or paste resume text'}
        </button>
        {pasting && (
          <div className="space-y-2">
            <Textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste the full text of your resume, including the Experience and Projects headings." aria-label="Resume text" />
            <Button
              size="sm"
              variant="gradient"
              disabled={text.trim().length < 200}
              loading={upload.isPending}
              onClick={async () => {
                await upload.mutateAsync({ text, fileName: 'Pasted text' });
                setText('');
                setPasting(false);
              }}
            >
              Analyse text
            </Button>
          </div>
        )}

        {q.isLoading ? (
          <Skeleton className="h-64" />
        ) : q.isError ? (
          <QueryError error={q.error} onRetry={() => q.refetch()} />
        ) : !r || !a ? (
          <EmptyState icon={<FileText />} title="No resume analysed" description="Upload your latest PDF resume. The text is read in your browser; the file is stored privately in your account." />
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/50 px-3 py-2 text-xs">
              <span className="min-w-0 truncate">
                {r.fileKey ? (
                  <a className="text-primary hover:underline" href={fileUrl(r.fileKey)!} target="_blank" rel="noreferrer">
                    {r.fileName}
                  </a>
                ) : (
                  r.fileName ?? 'Pasted text'
                )}{' '}
                · analysed {fmtDateTime(r.createdAt)}
              </span>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="Delete resume"
                onClick={async () => {
                  if (await confirm({ message: 'Delete this resume and its analysis? The stored PDF is removed too.' })) remove.mutate(r.id);
                }}
              >
                <Trash2 />
              </Button>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium">Alignment with {a.alignment.role}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { label: 'Employer evidence', value: a.alignment.employer, tone: 'text-emerald-600' },
                  { label: 'Projects only', value: a.alignment.projectOnly, tone: 'text-blue-600' },
                  { label: 'Listed only', value: a.alignment.listedOnly, tone: 'text-slate-500' },
                  { label: 'Not found', value: a.alignment.missing, tone: 'text-red-500' },
                ].map((x) => (
                  <div key={x.label} className="rounded-xl border px-3 py-2">
                    <p className={cn('text-xl font-bold tabular-nums', x.tone)}>
                      {x.value}
                      <span className="text-xs font-normal text-muted-foreground">/{a.alignment.coreTotal}</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground">{x.label}</p>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Counts of the {a.alignment.coreTotal} core backend skills. Projects are not treated as employer production experience, and nothing here proves proficiency until you are assessed.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="mb-1 text-sm font-medium">Experience</p>
                <ul className="space-y-1 text-xs text-muted-foreground">
                  <li>Stated on resume: {a.experience.statedYears != null ? `${a.experience.statedYears}+ years` : 'not stated'}</li>
                  <li>From dated roles: {a.experience.rangeYears != null ? `${a.experience.rangeYears} years across ${a.experience.ranges} ranges` : 'no dated roles found'}</li>
                </ul>
                <p className="mt-3 mb-1 text-sm font-medium">Relevant job levels</p>
                <ul className="list-disc space-y-0.5 pl-4 text-xs text-muted-foreground">
                  {a.levels.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
                <p className="mt-1 text-[11px] text-muted-foreground">Typical titles for this experience band; levelling varies by company.</p>
              </div>
              <div>
                <p className="mb-1 text-sm font-medium">Evidence signals</p>
                <ul className="space-y-1.5">
                  {Object.entries(a.signals).map(([key, sig]) => (
                    <li key={key} className="flex items-start gap-2 text-xs">
                      {sig.employer ? <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" /> : <CircleAlert className="mt-0.5 size-3.5 shrink-0 text-amber-500" />}
                      <span>
                        <span className="font-medium">{SIGNAL_LABELS[key] ?? sig.label}</span>
                        <span className="text-muted-foreground"> — {sig.employer ? 'found in work experience' : sig.found ? 'only outside work experience' : 'no evidence found'}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium">Skills found ({a.skills.length})</p>
              <ul className="divide-y">
                {a.skills.map((s) => (
                  <SkillRow key={s.key} s={s} />
                ))}
              </ul>
              {a.missingCore.length > 0 && (
                <p className="mt-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">Core skills not found:</span> {a.missingCore.map((m) => m.label).join(', ')}
                </p>
              )}
            </div>

            {r.needsAssessment.length > 0 && (
              <div>
                <p className="mb-1 text-sm font-medium">Skills requiring assessment</p>
                <p className="mb-2 text-xs text-muted-foreground">On your resume but without at least two ProgressStack assessments averaging 70%+.</p>
                <div className="flex flex-wrap gap-1.5">
                  {r.needsAssessment.map((n) => (
                    <Badge key={n.key} tone="amber">
                      {n.label}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="mb-1 text-sm font-medium">Suggested preparation priorities</p>
              <ol className="list-decimal space-y-1 pl-4 text-xs">
                {a.priorities.map((p) => (
                  <li key={p.key}>
                    <span className="font-medium">{p.title}</span> <span className="text-muted-foreground">— {p.reason}</span>
                  </li>
                ))}
              </ol>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
