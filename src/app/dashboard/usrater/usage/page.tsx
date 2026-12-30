'use client';

import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import { PageTitle, Stat, Empty, box, boxStyle } from '@/components/rater/parts';
import { superApi, Usage, day, errorMessage } from '@/lib/api/rater.api';

const DONE = '#2a78d6';
const FAILED = '#d03b3b';
const num = (n: number) => n.toLocaleString('en-US');
const short = (n: number) => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);

const Meter = ({ value, max }: { value: number; max: number }) => (
  <div className="h-2 overflow-hidden rounded-full" style={{ background: 'var(--bg-tertiary)' }}>
    <div className="h-full rounded-full" style={{ width: `${max ? (value / max) * 100 : 0}%`, background: DONE }} />
  </div>
);

export default function UsagePage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Usage>();
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    superApi
      .usage(days)
      .then((next) => current && (setData(next), setError('')))
      .catch((e) => current && setError(errorMessage(e)));
    return () => {
      current = false;
    };
  }, [days]);

  if (!data) return error ? <Alert type="error" message={error} /> : <Spinner size="lg" />;

  const { totals, users, daily } = data;
  const busiest = Math.max(0, ...users.map((u) => u.runs));
  const modes = [
    ['Needs Met', totals.needsMet],
    ['Page Quality', totals.pageQuality],
    ['Both', totals.both],
  ] as const;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageTitle title="Practice usage" sub={`${day(data.from)} to ${day(data.to)}`}>
        <div className="flex gap-2" role="group" aria-label="Date range">
          {[7, 30, 90].map((d) => (
            <Button key={d} size="sm" variant={days === d ? 'primary' : 'secondary'} aria-pressed={days === d} onClick={() => setDays(d)}>
              {d} days
            </Button>
          ))}
        </div>
      </PageTitle>
      {error && <Alert type="error" message={error} />}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Analyses run" value={num(totals.runs)} hint={`${num(totals.failed)} failed`} />
        <Stat label="People who used it" value={num(data.activeUsers)} hint={`${num(users.length)} listed below`} />
        <Stat label="Tokens used" value={short(totals.inputTokens + totals.outputTokens)} hint={`${short(totals.inputTokens)} in, ${short(totals.outputTokens)} out`} />
        <Stat label="Web searches" value={num(totals.searches)} hint={`${num(totals.images)} runs with a screenshot`} />
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <section className={`${box} p-4 lg:col-span-2`} style={boxStyle}>
          <h2 className="mb-3 text-base font-semibold">Analyses per day</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily} margin={{ left: -24, right: 4 }}>
                <CartesianGrid vertical={false} stroke="var(--border-color)" />
                <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5).replace('-', '/')} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} tickLine={false} minTickGap={16} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: 'var(--bg-tertiary)' }} labelFormatter={(d) => day(String(d))}
                  contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 12, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="done" name="Completed" stackId="a" fill={DONE} maxBarSize={24} />
                <Bar dataKey="failed" name="Failed" stackId="a" fill={FAILED} maxBarSize={24} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className={`${box} space-y-4 p-4`} style={boxStyle}>
          <h2 className="text-base font-semibold">What was analysed</h2>
          {modes.map(([label, value]) => (
            <div key={label} className="text-sm">
              <div className="mb-1 flex justify-between">
                <span>{label}</span>
                <span className="tabular-nums">{num(value)} ({totals.runs ? Math.round((value / totals.runs) * 100) : 0}%)</span>
              </div>
              <Meter value={value} max={totals.runs} />
            </div>
          ))}
        </section>
      </div>

      <section className={box} style={boxStyle}>
        <h2 className="px-4 py-3 text-base font-semibold">Usage by person</h2>
        {!users.length && <Empty>Nobody has US Rater access or has used practice yet.</Empty>}
        {users.map((u) => (
          <div key={u.user._id} className="grid gap-2 border-t px-4 py-3 text-sm md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,2fr)] md:items-center md:gap-4" style={boxStyle}>
            <div className="min-w-0">
              <p className="truncate font-semibold" style={{ color: 'var(--text-primary)' }}>{u.user.name}</p>
              <p className="truncate text-xs">{u.user.email}</p>
            </div>
            <div>
              <p className="mb-1 tabular-nums">{num(u.runs)} {u.runs === 1 ? 'analysis' : 'analyses'}{u.failed ? `, ${num(u.failed)} failed` : ''}</p>
              <Meter value={u.runs} max={busiest} />
            </div>
            <p className="text-xs tabular-nums md:text-right">
              {u.runs
                ? <>Needs Met {u.needsMet}, Page Quality {u.pageQuality}, Both {u.both}<br />
                    {short(u.inputTokens + u.outputTokens)} tokens, {num(u.searches)} searches, last used {new Date(u.lastUsed!).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</>
                : 'Not used in this period'}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}