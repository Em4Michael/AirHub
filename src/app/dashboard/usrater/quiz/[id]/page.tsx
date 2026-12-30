'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import { PageTitle, box, boxStyle } from '@/components/rater/parts';
import { QuizSheet, emptyAttempt } from '@/components/rater/QuizParts';
import { quizApi, Quiz, Answer, Attempt, TYPE_NAMES } from '@/lib/api/quiz.api';
import { errorMessage } from '@/lib/api/rater.api';

export default function TakeQuizPage() {
  const { id } = useParams<{ id: string }>();
  const [quiz, setQuiz] = useState<Quiz>();
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [attempt, setAttempt] = useState<Attempt>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    quizApi
      .get(id)
      .then((d) => {
        setQuiz(d.quiz);
        setAnswer(d.answer);
        setAttempt(d.answer || emptyAttempt(d.quiz));
      })
      .catch((e) => setError(errorMessage(e)));
  }, [id]);

  if (!quiz || !attempt) return error ? <Alert type="error" message={error} /> : <Spinner size="lg" />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const done = await quizApi.submit(id, attempt);
      setQuiz(done.quiz);
      setAnswer(done.answer);
      setAttempt(done.answer);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-6xl space-y-4">
      <PageTitle title={quiz.title} sub={TYPE_NAMES[quiz.type]}>
        <Link href="/dashboard/usrater/quiz" className="text-sm underline">All questions</Link>
      </PageTitle>

      {answer && (
        <section className={`${box} p-4`} style={boxStyle} aria-live="polite">
          <p className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>{answer.score.exact} of {answer.score.total} correct</p>
          {!!answer.score.close && <p className="text-sm">{answer.score.close} more {answer.score.close === 1 ? 'was' : 'were'} one step away.</p>}
          {quiz.explanation && <p className="mt-2 whitespace-pre-wrap text-sm">{quiz.explanation}</p>}
        </section>
      )}

      <QuizSheet quiz={quiz} attempt={attempt} showKey={!!answer} onChange={answer ? undefined : setAttempt} />

      {error && <Alert type="error" message={error} />}
      {!answer && (
        <Button type="submit" fullWidth isLoading={busy} loadingText="Submitting">Submit answer</Button>
      )}
    </form>
  );
}