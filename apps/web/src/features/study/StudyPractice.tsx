import { useState, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { StudyAttempt, StudyQuestion, StudyTest, StudyTopic } from '@progressstack/shared';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
const blank = (): StudyQuestion => ({ prompt: '', concept: '', options: ['', '', '', ''], correct: 0, explanation: '' });
export function StudyPractice({ topics }: { topics: StudyTopic[] }) {
  const operations = useRef(new Map<string, string>());
  const qc = useQueryClient(),
    tests = useQuery({ queryKey: ['study-practice'], queryFn: () => api.get<{ items: StudyTest[] }>('/study-practice') }),
    history = useQuery({
      queryKey: ['study-practice', 'attempts'],
      queryFn: () => api.get<{ items: StudyAttempt[] }>('/study-practice/attempts'),
    }),
    [author, setAuthor] = useState(false),
    [title, setTitle] = useState(''),
    [topic, setTopic] = useState(''),
    [qs, setQs] = useState<StudyQuestion[]>([blank()]),
    [a, setA] = useState<StudyAttempt | null>(null),
    [index, setIndex] = useState(0),
    [review, setReview] = useState(false);
  const write = useMutation({
      mutationFn: async ({ path, body, method = 'post' }: { path: string; body: unknown; method?: 'post' | 'patch' }) => {
        if (method === 'post' && (path === '/study-practice' || path.endsWith('/start'))) {
          const key = path + JSON.stringify(body);
          if (!operations.current.has(key)) operations.current.set(key, crypto.randomUUID());
          body = { ...(body as object), operationId: operations.current.get(key) };
        }
        return api[method]<StudyAttempt>(path, body);
      },
      onSuccess: (_data, vars) => {
        operations.current.delete(vars.path + JSON.stringify(vars.body));
        return qc.invalidateQueries({ queryKey: ['study-practice'] });
      },
    }),
    update = (i: number, p: Partial<StudyQuestion>) => setQs((qs) => qs.map((q, j) => (i === j ? { ...q, ...p } : q))),
    q = a?.questions[index];
  return (
    <div className="study-practice">
      {tests.error && <p role="alert">Practice storage unavailable. The Study practice migration must be approved and applied.</p>}
      {write.error && <p role="alert">{write.error.message} Reload the saved attempt before retrying stale updates.</p>}
      {author ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            write.mutate(
              { path: '/study-practice', body: { title, topicId: topic || null, questions: qs } },
              {
                onSuccess: () => {
                  setAuthor(false);
                  setTitle('');
                  setQs([blank()]);
                },
              },
            );
          }}
        >
          <label>
            Test Title
            <input aria-label="Test Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label>
            Topic
            <select aria-label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="">No topic</option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          {qs.map((q, i) => (
            <fieldset key={i}>
              <legend>Question {i + 1}</legend>
              <label>
                Question
                <input aria-label={`Question ${i+1}`} required value={q.prompt} onChange={(e) => update(i, { prompt: e.target.value })} />
              </label>
              <label>
                Concept
                <input aria-label={`Concept ${i+1}`} required value={q.concept} onChange={(e) => update(i, { concept: e.target.value })} />
              </label>
              {q.options.map((o, j) => (
                <label key={j}>
                  Option {j + 1}
                  <input
                    required
                    value={o}
                    onChange={(e) => update(i, { options: q.options.map((v, k) => (j === k ? e.target.value : v)) })}
                  />
                </label>
              ))}
              <label>
                Correct Answer
                <select aria-label={`Correct Answer ${i+1}`} value={q.correct} onChange={(e) => update(i, { correct: Number(e.target.value) })}>
                  {q.options.map((_, j) => (
                    <option key={j} value={j}>
                      Option {j + 1}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Explanation
                <textarea aria-label={`Explanation ${i+1}`} value={q.explanation} onChange={(e) => update(i, { explanation: e.target.value })} />
              </label>
            </fieldset>
          ))}
          <Button type="button" variant="outline" onClick={() => setQs((q) => [...q, blank()])}>
            + Add Question
          </Button>
          <Button disabled={write.isPending} type="submit">
            Save Test
          </Button>
        </form>
      ) : a && q ? (
        <>
          <h2>{a.title}</h2>
          <p>
            {a.questions.length} questions · {a.status === 'submitted' ? `${a.score}%` : 'Answers saved to your account'}
          </p>
          {a.status === 'submitted' && !review ? (
            <>
              <h3>Result: {a.score}%</h3>
              <p>Incorrect answers are linked to Weak Points.</p>
              <Button
                onClick={() => {
                  setReview(true);
                  setIndex(0);
                }}
              >
                Review Answers
              </Button>
            </>
          ) : (
            <>
              <h3>
                Q{index + 1}. {q.prompt}
              </h3>
              {q.options.map((o, j) => (
                <button
                  className={`study-answer ${a.answers[index] === j ? 'selected' : ''}`}
                  key={j}
                  disabled={write.isPending || a.status === 'submitted'}
                  onClick={() => {
                    const answers = [...a.answers];
                    answers[index] = j;
                    write.mutate(
                      { path: `/study-practice/attempts/${a.id}`, method: 'patch', body: { answers, version: a.version } },
                      { onSuccess: setA },
                    );
                  }}
                >
                  {a.answers[index] === j ? '◉' : '○'} {o}
                </button>
              ))}
              {a.status === 'submitted' && (
                <p>
                  {a.answers[index] === q.correct ? 'Correct' : 'Incorrect'} · Expected: {q.options[q.correct!]}
                  <br />
                  {q.explanation}
                </p>
              )}
              <p>
                {index + 1} / {a.questions.length}
              </p>
              <Button variant="outline" disabled={!index || write.isPending} onClick={() => setIndex((i) => i - 1)}>
                Previous
              </Button>
              {index < a.questions.length - 1 ? (
                <Button disabled={write.isPending} onClick={() => setIndex((i) => i + 1)}>
                  Next
                </Button>
              ) : (
                a.status === 'draft' && (
                  <Button
                    disabled={write.isPending || a.answers.some((v) => v === null)}
                    onClick={() =>
                      write.mutate({ path: `/study-practice/attempts/${a.id}/submit`, body: { version: a.version } }, { onSuccess: setA })
                    }
                  >
                    Submit Test
                  </Button>
                )
              )}
            </>
          )}
          <Button variant="outline" onClick={() => void api.get<StudyAttempt>(`/study-practice/attempts/${a.id}`).then(setA)}>
            Reload Saved Attempt
          </Button>
          <Button variant="ghost" onClick={() => setA(null)}>
            All Tests
          </Button>
        </>
      ) : (
        <>
          <Button onClick={() => setAuthor(true)}>Create Test</Button>
          {tests.data?.items.map((t) => (
            <div className="study-test" key={t.id}>
              <strong>{t.title}</strong>
              <small>{t.count} questions</small>
              <Button
                disabled={write.isPending}
                onClick={() =>
                  write.mutate(
                    { path: `/study-practice/${t.id}/start`, body: {} },
                    {
                      onSuccess: (a) => {
                        setA(a);
                        setIndex(0);
                        setReview(false);
                      },
                    },
                  )
                }
              >
                Start {t.title}
              </Button>
            </div>
          ))}
          {!tests.data?.items.length && <p>No saved question bank. Create a test with your own questions and answer key.</p>}
          <h3>Recent Attempts</h3>
          {history.data?.items.map((a) => (
            <button
              className="study-answer"
              key={a.id}
              onClick={() => {
                setA(a);
                setIndex(0);
                setReview(false);
              }}
            >
              {a.title} · {a.status === 'draft' ? 'Resume saved answers' : `${a.score}%`}
            </button>
          ))}
        </>
      )}
    </div>
  );
}
