import { useState, useRef } from 'react';
import { Stack as RouterStack, useRouter } from 'expo-router';
import { useGet } from '@/core/api/useGet';
import { api } from '@/core/api/client';
import { useApiMutation } from '@/features/resources/hooks';
import { Screen } from '@/ui/Screen';
import { Button, Card, Text, Row, Stack } from '@/ui/primitives';
import { TextField, SelectField } from '@/ui/fields';
import type { StudyAttempt, StudyQuestion, StudyTest, StudyTopic, ListResponse } from '@progressstack/shared';
const blank = () => ({ prompt: '', concept: '', options: ['', '', '', ''], correct: 0, explanation: '' });
export function StudyPracticeScreen() {
  const operations = useRef(new Map<string, string>()),
    identity = (key: string) => {
      if (!operations.current.has(key))
        operations.current.set(
          key,
          `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`,
        );
      return operations.current.get(key)!;
    };
  const r = useRouter(),
    tests = useGet<{ items: StudyTest[] }>('/study-practice'),
    history = useGet<{ items: StudyAttempt[] }>('/study-practice/attempts'),
    topics = useGet<ListResponse<StudyTopic>>('/study-topics', { limit: 500 }),
    [author, setAuthor] = useState(false),
    [title, setTitle] = useState(''),
    [topic, setTopic] = useState(''),
    [questions, setQuestions] = useState<StudyQuestion[]>([blank()]),
    [attempt, setAttempt] = useState<StudyAttempt | null>(null),
    [index, setIndex] = useState(0),
    [review, setReview] = useState(false);
  const start = useApiMutation((id: string) =>
      api.post<StudyAttempt>(`/study-practice/${id}/start`, { operationId: identity('start:' + id) }),
    ),
    create = useApiMutation(() =>
      api.post('/study-practice', {
        title,
        topicId: topic || null,
        questions,
        operationId: identity('create:' + JSON.stringify({ title, topic, questions })),
      }),
    ),
    answer = useApiMutation((answers: (number | null)[]) =>
      api.patch<StudyAttempt>(`/study-practice/attempts/${attempt!.id}`, { answers, version: attempt!.version }),
    ),
    submit = useApiMutation(() => api.post<StudyAttempt>(`/study-practice/attempts/${attempt!.id}/submit`, { version: attempt!.version })),
    busy = start.isPending || answer.isPending || submit.isPending,
    q = attempt?.questions[index];
  const update = (i: number, patch: Partial<StudyQuestion>) => setQuestions((qs) => qs.map((q, j) => (i === j ? { ...q, ...patch } : q)));
  const headerTitle = attempt ? 'Practice attempt' : author ? 'Create practice test' : 'Practice Test';
  return (
    <Screen onRefresh={() => tests.refetch()}>
      <RouterStack.Screen options={{ title: headerTitle }} />
      {attempt || author ? (
        <Row>
          <Button
            small
            variant="ghost"
            title={attempt ? 'Back to tests' : 'Cancel'}
            onPress={() => (attempt ? setAttempt(null) : setAuthor(false))}
          />
        </Row>
      ) : (
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button small title="Create Test" onPress={() => setAuthor(true)} />
        </Row>
      )}
      {tests.error && (
        <Card>
          <Text tone="danger">
            Practice storage is unavailable. The Study practice migration must be approved and applied before tests can be saved.
          </Text>
          <Button title="Retry" onPress={() => void tests.refetch()} />
        </Card>
      )}
      {author ? (
        <>
          <TextField label="Test Title" value={title} onChangeText={setTitle} />
          <SelectField
            label="Topic"
            value={topic}
            onChange={setTopic}
            options={(topics.data?.items ?? []).map((t) => ({ label: t.name, value: t.id }))}
          />
          {questions.map((q, i) => (
            <Card key={i}>
              <Text weight="700">Question {i + 1}</Text>
              <TextField label={`Question ${i + 1}`} value={q.prompt} onChangeText={(v) => update(i, { prompt: v })} multiline />
              <TextField label={`Concept ${i + 1}`} value={q.concept} onChangeText={(v) => update(i, { concept: v })} />
              {q.options.map((v, j) => (
                <TextField
                  key={j}
                  label={`Question ${i + 1} Option ${j + 1}`}
                  value={v}
                  onChangeText={(v) => update(i, { options: q.options.map((old, k) => (j === k ? v : old)) })}
                />
              ))}
              <SelectField
                label={`Correct Answer ${i + 1}`}
                value={String(q.correct)}
                onChange={(v) => update(i, { correct: Number(v) })}
                options={q.options.map((_, j) => ({ label: `Option ${j + 1}`, value: String(j) }))}
              />
              <TextField label={`Explanation ${i + 1}`} value={q.explanation} onChangeText={(v) => update(i, { explanation: v })} />
            </Card>
          ))}
          <Button title="Add Question" variant="secondary" onPress={() => setQuestions((qs) => [...qs, blank()])} />
          <Button
            title="Save Test"
            loading={create.isPending}
            disabled={!title.trim() || questions.some((q) => !q.prompt || !q.concept || q.options.some((v) => !v.trim()))}
            onPress={() =>
              create.mutate(undefined, {
                onSuccess: () => {
                  operations.current.clear();
                  setAuthor(false);
                  setTitle('');
                  setQuestions([blank()]);
                },
              })
            }
          />
        </>
      ) : attempt && q ? (
        <>
          <Card>
            <Text variant="title">{attempt.title}</Text>
            <Text variant="caption" tone="muted">
              {attempt.questions.length} questions ·{' '}
              {attempt.status === 'submitted' ? `Score ${attempt.score}%` : 'Answers saved to your account'}
            </Text>
          </Card>
          {attempt.status === 'submitted' && !review ? (
            <Card>
              <Text variant="display" center>
                {attempt.score}%
              </Text>
              <Text center>
                {attempt.questions.filter((q, i) => q.correct === attempt.answers[i]).length} / {attempt.questions.length} correct
              </Text>
              <Button
                title="Review Answers"
                onPress={() => {
                  setReview(true);
                  setIndex(0);
                }}
              />
              <Text variant="small">Incorrect answers are linked to Weak Points.</Text>
              <Button title="Review Weak Points" variant="secondary" onPress={() => r.push('/r/weak-points')} />
            </Card>
          ) : (
            <>
              <Card>
                <Text variant="title">
                  Q{index + 1}. {q.prompt}
                </Text>
              </Card>
              <Stack>
                {q.options.map((opt, j) => (
                  <Button
                    key={j}
                    title={opt}
                    variant={attempt.answers[index] === j ? 'primary' : 'secondary'}
                    icon={attempt.answers[index] === j ? 'radio-button-on' : 'radio-button-off'}
                    disabled={busy || attempt.status === 'submitted'}
                    onPress={() => {
                      const answers = [...attempt.answers];
                      answers[index] = j;
                      answer.mutate(answers, { onSuccess: setAttempt });
                    }}
                  />
                ))}
              </Stack>
              {attempt.status === 'submitted' && (
                <Card>
                  <Text tone={attempt.answers[index] === q.correct ? 'success' : 'danger'}>
                    {attempt.answers[index] === q.correct ? 'Correct' : 'Incorrect'}
                  </Text>
                  <Text>Expected: {q.options[q.correct!]}</Text>
                  <Text>{q.explanation}</Text>
                </Card>
              )}
              <Text center>
                {index + 1} / {attempt.questions.length}
              </Text>
              <Row>
                <Button
                  title="Previous"
                  variant="secondary"
                  disabled={index === 0 || busy}
                  onPress={() => setIndex((i) => i - 1)}
                  style={{ flex: 1 }}
                />
                {index < attempt.questions.length - 1 ? (
                  <Button title="Next" disabled={busy} onPress={() => setIndex((i) => i + 1)} style={{ flex: 1 }} />
                ) : attempt.status === 'draft' ? (
                  <Button
                    title="Submit Test"
                    disabled={busy || attempt.answers.some((v) => v === null)}
                    loading={submit.isPending}
                    onPress={() => submit.mutate(undefined, { onSuccess: setAttempt })}
                    style={{ flex: 1 }}
                  />
                ) : null}
              </Row>
            </>
          )}
          <Button
            title="Reload Saved Attempt"
            variant="ghost"
            onPress={() => {
              void api.get<StudyAttempt>(`/study-practice/attempts/${attempt.id}`).then(setAttempt);
            }}
          />
        </>
      ) : (
        <>
          <Text variant="small" tone="muted">
            Use your saved questions. No generated scores or sample tests.
          </Text>
          {tests.data?.items.map((t) => (
            <Card key={t.id}>
              <Text variant="title">{t.title}</Text>
              <Text>{t.count} questions</Text>
              <Button
                title={`Start ${t.title}`}
                loading={start.isPending}
                onPress={() =>
                  start.mutate(t.id, {
                    onSuccess: (a) => {
                      operations.current.delete('start:' + t.id);
                      setAttempt(a);
                      setIndex(0);
                      setReview(false);
                    },
                  })
                }
              />
            </Card>
          ))}
          {!tests.data?.items.length && !tests.error && (
            <Card>
              <Text>No tests saved. Create a test with your own questions and answer key.</Text>
            </Card>
          )}
          <Text weight="700">Recent Attempts</Text>
          {history.data?.items.map((a) => (
            <Card
              key={a.id}
              onPress={() => {
                setAttempt(a);
                setIndex(0);
                setReview(false);
              }}
            >
              <Text weight="700">{a.title}</Text>
              <Text>{a.status === 'draft' ? 'Resume saved answers' : `${a.score}% · submitted`}</Text>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
