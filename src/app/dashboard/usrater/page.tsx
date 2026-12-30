'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import { PageTitle, Stat, StatusBadge, Empty, box, boxStyle, field, fieldStyle, row } from '@/components/rater/parts';
import { raterApi, Summary, day, usd, addDays, weekStart, weekLabel, errorMessage } from '@/lib/api/rater.api';

export default function RaterDashboard() {
  const [data, setData] = useState<Summary | null>(null);
  const [date, setDate] = useState<string>();
  const [form, setForm] = useState({ date: '', hours: '', quality: '', notes: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const summary = await raterApi.summary(date);
      setData(summary);
      setForm((f) => (f.date ? f : { ...f, date: weekStart(summary.today) }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (work: () => Promise<unknown>) => {
    setError('');
    setSaving(true);
    try {
      await work();
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    act(async () => {
      await raterApi.addLog(form);
      // Show the period the new entry belongs to.
      const shown = data?.period;
      if (shown && (form.date < shown.start || form.date > shown.end)) setDate(form.date);
      setForm((f) => ({ ...f, hours: '', quality: '', notes: '' }));
    });
  };

  if (loading) return <Spinner size="lg" />;
  if (!data) return <Alert type="error" message={error || 'Could not load your pay period.'} />;
  const { period, totals, payout } = data;

  // This week and the five before it, never earlier than the first pay period.
  const weeks = Array.from({ length: 6 }, (_, i) => addDays(weekStart(data.today), -7 * i)).filter((w) => w >= data.anchorDate);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageTitle
        title="US Rater"
        sub={period ? `${day(period.start)} to ${day(period.end)} · two weeks` : `The pay schedule starts ${day(data.anchorDate)}.`}
      >
        <div className="flex gap-2">
          {data.previousDate && (
            <Button size="sm" variant="secondary" onClick={() => setDate(data.previousDate!)}>Previous</Button>
          )}
          {date && <Button size="sm" variant="secondary" onClick={() => setDate(undefined)}>Current</Button>}
        </div>
      </PageTitle>

      {error && <Alert type="error" message={error} />}
      {data.profile && (
        <p className={`${box} px-4 py-3 text-sm`} style={boxStyle}>
          Your assigned profile: <strong style={{ color: 'var(--text-primary)' }}>{data.profile}</strong>
        </p>
      )}
      {period && !data.profile && (
        <Alert type="info" message="You need an assigned profile before you can enter time. Ask the super admin." />
      )}

      {period && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Approved hours" value={String(totals.hours)} hint={`${totals.pendingHours} h waiting for review`} />
            <Stat label="Hourly rate" value={data.hourlyRate ? usd(data.hourlyRate) : 'Not set'} />
            {payout ? (
              <Stat label="Paid" value={usd(payout.total)} hint={`on ${new Date(payout.paidAt).toLocaleDateString('en-US')}`} />
            ) : (
              <Stat
                label="Estimated pay"
                value={usd(totals.base + (period.end >= data.today ? data.pendingBonus : 0))}
                hint={data.pendingBonus ? `${usd(data.pendingBonus)} bonus waiting` : 'Approved hours only'}
              />
            )}
          </div>

          {!payout && data.profile && (
            <form onSubmit={submit} className={`${box} grid gap-3 p-4 sm:grid-cols-3`} style={boxStyle}>
              <label className="text-sm">Week (Sunday to Saturday)
                <select required className={field} style={fieldStyle} value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}>
                  {weeks.map((w, n) => <option key={w} value={w}>{weekLabel(w)}{n === 0 ? ' (this week)' : ''}</option>)}
                </select>
              </label>
              <label className="text-sm">Total hours for the week
                <input type="number" required step="0.01" min="0" max="168" inputMode="decimal" className={field} style={fieldStyle}
                  value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} />
              </label>
              <label className="text-sm">Quality (0–100)
                <input type="number" required step="0.01" min="0" max="100" inputMode="decimal" className={field} style={fieldStyle}
                  value={form.quality} onChange={(e) => setForm({ ...form, quality: e.target.value })} />
              </label>
              <label className="text-sm sm:col-span-2">Notes
                <input className={field} style={fieldStyle} maxLength={500} value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </label>
              <Button type="submit" isLoading={saving} className="self-end">Submit week</Button>
            </form>
          )}

          {[
            { title: 'Week 2', from: period.secondWeekStart, to: period.end },
            { title: 'Week 1', from: period.start, to: period.secondWeekStart },
          ].map((week, i) => {
            const logs = data.logs.filter((l) => l.date >= week.from && (i === 0 ? l.date <= week.to : l.date < week.to));
            return (
              <section key={week.title} className={box} style={boxStyle}>
                <h2 className="px-4 py-3 text-base font-semibold">{week.title} · {weekLabel(week.from)}</h2>
                {logs.length === 0 && <Empty>No hours entered for this week.</Empty>}
                {logs.map((log) => (
                  <div key={log._id} className={row} style={boxStyle}>
                    <div>
                      <p className="text-sm font-semibold">{weekLabel(weekStart(log.date))}</p>
                      <p className="text-xs">
                        {log.adminHours ?? log.hours} h · quality {log.adminQuality ?? log.quality}
                        {log.adminNotes ? ` · Admin: ${log.adminNotes}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={log.status} />
                      {log.status !== 'approved' && !payout && (
                        <Button size="sm" variant="ghost" onClick={() => act(() => raterApi.deleteLog(log._id))}>Delete</Button>
                      )}
                    </div>
                  </div>
                ))}
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}