'use client';

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import { PageTitle, Empty, box, boxStyle, field, fieldStyle, row } from '@/components/rater/parts';
import { QuizSheet } from '@/components/rater/QuizParts';
import { quizAdminApi, Quiz, QuizDraft, QuizRow, QuizType, Result, Answer, Attempt, TYPE_NAMES } from '@/lib/api/quiz.api';
import { errorMessage } from '@/lib/api/rater.api';

const newResult = (): Result => ({ title: '', url: '', snippet: '', note: '' });
const newDraft = (): QuizDraft => ({
  title: '', type: 'side_by_side', query: '', locale: 'English (US)', userLocation: '', instructions: '',
  explanation: '', published: false, left: [newResult()], right: [newResult()],
});

function Editor({ initial, onSave, onCancel }: { initial: QuizDraft; onSave: (d: QuizDraft) => Promise<void>; onCancel: () => void }) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const side = draft.type === 'side_by_side';
  const sides = side ? (['left', 'right'] as const) : (['left'] as const);
  const patch = (change: Partial<QuizDraft>) => setDraft((d) => ({ ...d, ...change }));
  const patchResult = (where: 'left' | 'right', i: number, change: Partial<Result>) =>
    patch({ [where]: draft[where].map((r, j) => (j === i ? { ...r, ...change } : r)) });

  const text = (value: string | undefined, label: string, set: (v: string) => void, rows?: number) => (
    <label className="block text-sm">{label}
      {rows ? (
        <textarea rows={rows} className={field} style={fieldStyle} value={value || ''} onChange={(e) => set(e.target.value)} />
      ) : (
        <input className={field} style={fieldStyle} value={value || ''} onChange={(e) => set(e.target.value)} />
      )}
    </label>
  );

  // The correct ratings are picked on the same sheet the raters see.
  const key: Attempt = { left: draft.left, right: draft.right, final: draft.finalAnswer };
  const setKey = (next: Attempt) =>
    setDraft((d) => ({
      ...d,
      left: d.left.map((r, i) => ({ ...r, needsMet: next.left[i]?.needsMet, pageQuality: next.left[i]?.pageQuality })),
      right: d.right.map((r, i) => ({ ...r, needsMet: next.right[i]?.needsMet, pageQuality: next.right[i]?.pageQuality })),
      finalAnswer: next.final,
    }));

  const save = async () => {
    setError('');
    setBusy(true);
    try {
      await onSave({ ...draft, right: side ? draft.right : [] });
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className={`${box} grid gap-3 p-4 sm:grid-cols-2`} style={boxStyle}>
        {text(draft.title, 'Title', (title) => patch({ title }))}
        <label className="block text-sm">Type
          <select className={field} style={fieldStyle} value={draft.type}
            onChange={(e) => patch({ type: e.target.value as QuizType, right: draft.right.length ? draft.right : [newResult()] })}>
            {Object.entries(TYPE_NAMES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        {text(draft.query, draft.type === 'page_quality' ? 'Query (optional)' : 'Query', (query) => patch({ query }))}
        {text(draft.userLocation, 'User location', (userLocation) => patch({ userLocation }))}
        {text(draft.locale, 'Locale', (locale) => patch({ locale }))}
        <div className="sm:col-span-2">{text(draft.instructions, 'Instructions (optional)', (instructions) => patch({ instructions }), 2)}</div>
      </section>

      <div className={side ? 'grid gap-4 md:grid-cols-2' : ''}>
        {sides.map((where) => (
          <section key={where} className="space-y-3">
            <h2 className="text-base font-semibold">{side ? (where === 'left' ? 'Left results' : 'Right results') : 'Results'}</h2>
            {draft[where].map((r, i) => (
              <div key={i} className={`${box} grid gap-2 p-4`} style={boxStyle}>
                {text(r.title, 'Result title', (title) => patchResult(where, i, { title }))}
                {text(r.url, 'URL', (url) => patchResult(where, i, { url }))}
                {text(r.snippet, 'Snippet', (snippet) => patchResult(where, i, { snippet }), 2)}
                {text(r.note, 'Label, such as "Same as R3" (optional)', (note) => patchResult(where, i, { note }))}
                {draft[where].length > 1 && (
                  <Button type="button" size="sm" variant="ghost" onClick={() => patch({ [where]: draft[where].filter((_, j) => j !== i) })}>Remove result</Button>
                )}
              </div>
            ))}
            {draft[where].length < 10 && (
              <Button type="button" size="sm" variant="secondary" onClick={() => patch({ [where]: [...draft[where], newResult()] })}>Add result</Button>
            )}
          </section>
        ))}
      </div>

      <div>
        <h2 className="text-base font-semibold">Correct answers</h2>
        <p className="text-sm">Pick the right rating on each scale. Raters see these after they submit.</p>
      </div>
      <QuizSheet quiz={draft} attempt={key} onChange={setKey} ratingsOnly />
      {text(draft.explanation, 'Explanation shown after answering (optional)', (explanation) => patch({ explanation }), 3)}

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={draft.published} onChange={(e) => patch({ published: e.target.checked })} />
        Publish so raters can answer it
      </label>
      {error && <Alert type="error" message={error} />}
      <div className="flex gap-2">
        <Button type="button" onClick={save} isLoading={busy} loadingText="Saving">Save question</Button>
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}

type View =
  | { name: 'list' }
  | { name: 'edit'; id?: string; draft: QuizDraft }
  | { name: 'answers'; quiz: Quiz; answers: Answer[] };

export default function QuizAdminPage() {
  const [items, setItems] = useState<QuizRow[]>();
  const [view, setView] = useState<View>({ name: 'list' });
  const [open, setOpen] = useState('');
  const [error, setError] = useState('');

  const load = () => quizAdminApi.list().then(setItems).catch((e) => setError(errorMessage(e)));
  useEffect(() => {
    load();
  }, []);

  const act = async (work: () => Promise<unknown>) => {
    setError('');
    try {
      await work();
    } catch (e) {
      setError(errorMessage(e));
    }
    await load();
  };

  const showAnswers = (id: string) =>
    act(async () => {
      setOpen('');
      setView({ name: 'answers', ...(await quizAdminApi.get(id)) });
    });

  if (!items) return error ? <Alert type="error" message={error} /> : <Spinner size="lg" />;

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PageTitle title="Quiz setup" sub="Write questions, set the answers and read what raters said.">
        {view.name === 'list' ? (
          <Button size="sm" onClick={() => setView({ name: 'edit', draft: newDraft() })}>New question</Button>
        ) : (
          <Button size="sm" variant="secondary" onClick={() => setView({ name: 'list' })}>Back to questions</Button>
        )}
      </PageTitle>
      {error && <Alert type="error" message={error} />}

      {view.name === 'list' && (
        <section className={box} style={boxStyle}>
          {!items.length && <Empty>No questions yet. Select New question to write the first one.</Empty>}
          {items.map((q) => (
            <div key={q._id} className={`${row} first:border-t-0`} style={boxStyle}>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{q.title}</p>
                <p className="text-xs">{TYPE_NAMES[q.type]}, {q.published ? 'published' : 'draft'}, {q.answers} {q.answers === 1 ? 'answer' : 'answers'}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => showAnswers(q._id)}>Answers</Button>
                {!q.answers && (
                  <Button size="sm" variant="secondary" onClick={() => act(async () => setView({ name: 'edit', id: q._id, draft: (await quizAdminApi.get(q._id)).quiz }))}>Edit</Button>
                )}
                <Button size="sm" variant="secondary" onClick={() => act(() => quizAdminApi.update(q._id, { published: !q.published }))}>
                  {q.published ? 'Unpublish' : 'Publish'}
                </Button>
                <Button size="sm" variant="danger" onClick={() => window.confirm(`Delete "${q.title}" and all its answers?`) && act(() => quizAdminApi.remove(q._id))}>Delete</Button>
              </div>
            </div>
          ))}
        </section>
      )}

      {view.name === 'edit' && (
        <Editor initial={view.draft} onCancel={() => setView({ name: 'list' })}
          onSave={async (draft) => {
            await (view.id ? quizAdminApi.update(view.id, draft) : quizAdminApi.create(draft));
            setView({ name: 'list' });
            await load();
          }} />
      )}

      {view.name === 'answers' && (
        <>
          <h2 className="text-lg font-semibold">{view.quiz.title}</h2>
          {!view.answers.length && <section className={box} style={boxStyle}><Empty>Nobody has answered this yet.</Empty></section>}
          {view.answers.map((a) => (
            <section key={a._id} className="space-y-3">
              <div className={`${box} ${row} border`} style={boxStyle}>
                <div>
                  <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{a.user?.name || 'Deleted user'}</p>
                  <p className="text-xs">{a.score.exact} of {a.score.total} correct, {a.score.close} close</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" aria-expanded={open === a._id} onClick={() => setOpen(open === a._id ? '' : a._id)}>
                    {open === a._id ? 'Hide' : 'Read'}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => window.confirm('Remove this answer so they can try again?') && act(async () => { await quizAdminApi.removeAnswer(a._id); await showAnswers(view.quiz._id); })}>
                    Allow retake
                  </Button>
                </div>
              </div>
              {open === a._id && <QuizSheet quiz={view.quiz} attempt={a} showKey />}
            </section>
          ))}
        </>
      )}
    </div>
  );
}