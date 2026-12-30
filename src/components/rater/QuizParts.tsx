import React, { useId } from 'react';
import { box, boxStyle, field, fieldStyle } from '@/components/rater/parts';
import { Quiz, QuizDraft, Attempt, Rating, Result } from '@/lib/api/quiz.api';

const NM = ['FailsM', 'FailsM+', 'SM', 'SM+', 'MM', 'MM+', 'HM', 'HM+', 'FullyM'];
const PQ = ['Lowest', 'Lowest+', 'Low', 'Low+', 'Medium', 'Medium+', 'High', 'High+', 'Highest'];
const FINAL = ['much better', 'better', 'slightly better', 'about the same', 'slightly better', 'better', 'much better'];

export const finalName = (n?: number) =>
  n === undefined ? 'Not set' : n === 0 ? 'About the same' : `${n < 0 ? 'Left' : 'Right'} ${FINAL[n + 3]}`;

type Scale = { label: string; names: string[]; color: string };
const SCALES = {
  needsMet: { label: 'Needs Met rating', names: NM, color: '#1d4e89' },
  pageQuality: { label: 'Page Quality rating', names: PQ, color: '#8b73c9' },
};

/** A slider-like row of nine positions. Ticks and names mark the five main ratings. */
function RatingScale({ scale, value, correct, onChange, id }: {
  scale: Scale; value?: number; correct?: number; onChange?: (n: number) => void; id: string;
}) {
  const marked = correct !== undefined && value !== undefined;
  const gap = marked ? Math.abs(value - correct) : 0;
  return (
    <fieldset className="min-w-0">
      <legend className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
        {scale.label}: {value === undefined ? 'not rated' : scale.names[value]}
      </legend>
      <div className="relative mt-1 grid grid-cols-9">
        <span className="absolute inset-x-[5.5%] top-1/2 h-2 -translate-y-1/2 rounded" style={{ background: 'var(--bg-tertiary)' }} />
        {scale.names.map((name, i) => (
          <label key={name} title={name} className={`relative flex h-8 items-center justify-center ${onChange ? 'cursor-pointer' : ''}`}>
            <input type="radio" name={id} className="peer sr-only" aria-label={name} checked={value === i} disabled={!onChange} onChange={() => onChange?.(i)} />
            <span className="absolute inset-0 rounded peer-focus-visible:outline peer-focus-visible:outline-2" />
            {i % 2 === 0 && <span className="h-5 w-1 rounded" style={{ background: 'var(--border-color)' }} />}
            {value === i && <span className="absolute h-3.5 w-full rounded" style={{ background: scale.color }} />}
            {marked && correct === i && <span className="absolute h-6 w-full rounded border-2" style={{ borderColor: '#0f8a4b' }} />}
          </label>
        ))}
      </div>
      <div className="grid grid-cols-9 text-center text-[10px]" aria-hidden>
        {scale.names.map((name, i) => <span key={name} className="whitespace-nowrap">{i % 2 === 0 ? name : ''}</span>)}
      </div>
      {marked && (
        <p className="mt-1 text-xs font-semibold" style={{ color: gap === 0 ? '#0f8a4b' : gap === 1 ? '#b45309' : '#d03b3b' }}>
          {gap === 0 ? 'Correct' : `${gap === 1 ? 'Close' : 'Not correct'}. Answer: ${scale.names[correct]}`}
        </p>
      )}
    </fieldset>
  );
}

/** The seven boxes under a side by side task. Stacked on phones. */
function FinalScale({ value, correct, onChange }: { value?: number; correct?: number; onChange?: (n: number) => void }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="sr-only">Side by side rating</legend>
      <div className="mb-2 flex justify-between text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
        <span>Left side</span><span>Right side</span>
      </div>
      <div className={`grid gap-1 sm:grid-cols-7 ${correct !== undefined ? 'sm:pt-5' : ''}`}>
        {FINAL.map((text, i) => {
          const n = i - 3;
          const strength = [28, 18, 8, 0, 8, 18, 28][i];
          return (
            <label key={n} className={`relative flex items-center justify-between gap-2 rounded-lg border-2 px-3 py-2 text-center text-sm sm:flex-col sm:px-1 ${onChange ? 'cursor-pointer' : ''}`}
              style={{ borderColor: value === n ? '#e11d2e' : 'var(--border-color)', background: `color-mix(in srgb, #16a34a ${strength}%, var(--bg-secondary))`, color: 'var(--text-primary)' }}>
              <span>
                <span className="sm:sr-only">{n < 0 ? 'Left ' : n > 0 ? 'Right ' : ''}</span>
                {text}
              </span>
              <input type="radio" name={name} checked={value === n} disabled={!onChange} onChange={() => onChange?.(n)} />
              {correct === n && <span className="text-xs font-bold sm:absolute sm:-top-5" style={{ color: '#0f8a4b' }}>Answer</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

const Reason = ({ label, value, onChange, required }: { label: string; value?: string; onChange?: (v: string) => void; required?: boolean }) => (
  <label className="block text-sm">{label}
    {onChange ? (
      <textarea rows={3} maxLength={2000} required={required} className={field} style={fieldStyle} value={value || ''} onChange={(e) => onChange(e.target.value)} />
    ) : (
      <span className="mt-1 block whitespace-pre-wrap break-words rounded-xl border px-3 py-2" style={fieldStyle}>{value || 'No reason given'}</span>
    )}
  </label>
);

export const emptyAttempt = (quiz: Quiz): Attempt => ({
  left: quiz.left.map(() => ({})),
  right: quiz.right.map(() => ({})),
});

/** One task, laid out for answering (with onChange) or for reviewing against the key. */
export function QuizSheet({ quiz, attempt, onChange, showKey, ratingsOnly }: {
  quiz: Quiz | QuizDraft; attempt: Attempt; onChange?: (next: Attempt) => void; showKey?: boolean; ratingsOnly?: boolean;
}) {
  const sheet = useId();
  const side = quiz.type === 'side_by_side';
  const keys = (['needsMet', 'pageQuality'] as const).filter((k) => side || (quiz.type === 'needs_met') === (k === 'needsMet'));
  const rows = Math.max(quiz.left.length, side ? quiz.right.length : 0);
  const set = (where: 'left' | 'right', i: number, change: Rating) =>
    onChange?.({ ...attempt, [where]: attempt[where].map((r, j) => (j === i ? { ...r, ...change } : r)) });

  const card = (where: 'left' | 'right', i: number) => {
    const result: Result | undefined = quiz[where][i];
    if (!result) return <div />;
    const given = attempt[where][i] || {};
    const tag = side ? `${where === 'left' ? 'L' : 'R'}${i + 1}` : `Result ${i + 1}`;
    const http = /^https?:\/\//i.test(result.url || '');
    return (
      <article className={`${box} space-y-3 p-4`} style={boxStyle}>
        <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
          {tag}{result.note && <span style={{ color: '#d03b3b' }}> - {result.note}</span>}
        </p>
        <div className="break-words text-sm">
          <p className="text-base font-semibold" style={{ color: 'var(--accent-color)' }}>
            {http ? <a className="underline" href={result.url} target="_blank" rel="noreferrer noopener">{result.title}</a> : result.title}
          </p>
          {result.url && <p className="truncate text-xs" style={{ color: '#0f8a4b' }}>{result.url}</p>}
          {result.snippet && <p className="mt-1 whitespace-pre-wrap">{result.snippet}</p>}
        </div>
        <div className="grid gap-3 xl:grid-cols-2">
          {keys.map((k) => (
            <RatingScale key={k} id={`${sheet}-${where}-${i}-${k}`} scale={SCALES[k]} value={given[k]}
              correct={showKey ? result[k] : undefined}
              onChange={onChange ? (n) => set(where, i, { [k]: n }) : undefined} />
          ))}
        </div>
        {!ratingsOnly && (
          <Reason label={side ? 'Reason (optional)' : 'Reason for your rating'} value={given.reason} required={!side}
            onChange={onChange ? (reason) => set(where, i, { reason }) : undefined} />
        )}
      </article>
    );
  };

  return (
    <div className="space-y-4">
      {(quiz.query || quiz.instructions) && (
        <section className={`${box} p-4 text-sm`} style={boxStyle}>
          {quiz.query && <p className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Query: {quiz.query}</p>}
          {(quiz.locale || quiz.userLocation) && <p>{[quiz.locale, quiz.userLocation].filter(Boolean).join(', ')}</p>}
          {quiz.instructions && <p className="mt-2 whitespace-pre-wrap">{quiz.instructions}</p>}
        </section>
      )}

      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={side ? 'grid gap-4 md:grid-cols-2' : ''}>
          {card('left', i)}
          {side && card('right', i)}
        </div>
      ))}

      {side && (
        <section className={`${box} space-y-4 p-4`} style={boxStyle}>
          <h2 className="text-base font-semibold">Which side is better?</h2>
          <FinalScale value={attempt.final} correct={showKey ? quiz.finalAnswer : undefined}
            onChange={onChange ? (final) => onChange({ ...attempt, final }) : undefined} />
          {!ratingsOnly && (
            <Reason label="Reason for your side by side rating" value={attempt.finalReason} required
              onChange={onChange ? (finalReason) => onChange({ ...attempt, finalReason }) : undefined} />
          )}
        </section>
      )}
    </div>
  );
}