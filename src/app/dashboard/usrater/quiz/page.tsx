'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import { PageTitle, Empty, box, boxStyle, row } from '@/components/rater/parts';
import { quizApi, QuizRow, TYPE_NAMES } from '@/lib/api/quiz.api';
import { errorMessage } from '@/lib/api/rater.api';

export default function QuizListPage() {
  const [items, setItems] = useState<QuizRow[]>();
  const [error, setError] = useState('');

  useEffect(() => {
    quizApi.list().then(setItems).catch((e) => setError(errorMessage(e)));
  }, []);

  if (!items) return error ? <Alert type="error" message={error} /> : <Spinner size="lg" />;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageTitle title="Quiz" sub="Rate each task, explain why, then compare with the answer." />
      <section className={box} style={boxStyle}>
        {!items.length && <Empty>No questions yet. New ones appear here when an admin publishes them.</Empty>}
        {items.map((q) => (
          <Link key={q._id} href={`/dashboard/usrater/quiz/${q._id}`} className={`${row} first:border-t-0`} style={boxStyle}>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{q.title}</span>
              <span className="text-xs">{TYPE_NAMES[q.type]}</span>
            </span>
            <span className="text-sm font-semibold" style={{ color: q.score ? undefined : 'var(--accent-color)' }}>
              {q.score ? `${q.score.exact} of ${q.score.total} correct` : 'Start'}
            </span>
          </Link>
        ))}
      </section>
    </div>
  );
}