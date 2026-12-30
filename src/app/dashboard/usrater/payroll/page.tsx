'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { PageTitle, Empty, StatusBadge, box, boxStyle, field, fieldStyle, row } from '@/components/rater/parts';
import { superApi, PayrollRow, day, usd, errorMessage } from '@/lib/api/rater.api';

type Settings = Awaited<ReturnType<typeof superApi.settings>>;
type Payroll = Awaited<ReturnType<typeof superApi.payroll>>;

export default function PayrollPage() {
  const [info, setInfo] = useState<Settings>();
  const [payroll, setPayroll] = useState<Payroll>();
  const [start, setStart] = useState('');
  const [schedule, setSchedule] = useState({ anchorDate: '', hourlyRate: '' });
  const [rate, setRate] = useState({ effectiveFrom: '', hourlyRate: '' });
  const [dialog, setDialog] = useState<{ kind: 'pay' | 'bonus'; row: PayrollRow }>();
  const [input, setInput] = useState({ reference: '', amount: '', reason: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const next = await superApi.settings();
      setInfo(next);
      if (!next.settings) return;
      // Default to the most recent period that has ended, which is the one to pay.
      const chosen = start || next.periods[1]?.start || next.periods[0]?.start || '';
      setStart(chosen);
      setRate((r) => ({ ...r, effectiveFrom: r.effectiveFrom || next.periods[0]?.start || next.settings!.anchorDate }));
      setSchedule((s) => ({ ...s, anchorDate: s.anchorDate || next.settings!.anchorDate }));
      setPayroll(chosen ? await superApi.payroll(chosen) : undefined);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [start]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (work: () => Promise<unknown>) => {
    setError('');
    setBusy(true);
    try {
      await work();
      setDialog(undefined);
      setInput({ reference: '', amount: '', reason: '' });
    } catch (e) {
      setDialog(undefined);
      setError(errorMessage(e));
    }
    await load();
    setBusy(false);
  };

  if (!info) return error ? <Alert type="error" message={error} /> : <Spinner size="lg" />;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageTitle title="US Rater payroll" sub="Two-week periods, weeks start on Sunday. Times follow US Eastern." />
      {error && <Alert type="error" message={error} />}

      {!info.scheduleLocked && (
        <form
          className={`${box} grid gap-3 p-4 sm:grid-cols-3`}
          style={boxStyle}
          onSubmit={(e) => {
            e.preventDefault();
            act(() => superApi.saveSchedule(schedule));
          }}
        >
          <label className="text-sm">First pay period starts (a Sunday)
            <input type="date" required className={field} style={fieldStyle} value={schedule.anchorDate}
              onChange={(e) => setSchedule({ ...schedule, anchorDate: e.target.value })} />
          </label>
          <label className="text-sm">Hourly rate (₦)
            <input type="number" step="0.01" min="0.01" required={!info.settings} className={field} style={fieldStyle} value={schedule.hourlyRate}
              onChange={(e) => setSchedule({ ...schedule, hourlyRate: e.target.value })} />
          </label>
          <Button type="submit" className="self-end" isLoading={busy}>Save schedule</Button>
        </form>
      )}

      {info.settings && (
        <>
          <form
            className={`${box} grid gap-3 p-4 sm:grid-cols-3`}
            style={boxStyle}
            onSubmit={(e) => {
              e.preventDefault();
              act(() => superApi.setRate(rate));
            }}
          >
            <label className="text-sm">New rate applies from
              <select className={field} style={fieldStyle} value={rate.effectiveFrom} onChange={(e) => setRate({ ...rate, effectiveFrom: e.target.value })}>
                {info.periods.length === 0 && <option value={info.settings.anchorDate}>{day(info.settings.anchorDate)}</option>}
                {info.periods.map((p) => <option key={p.start} value={p.start}>{day(p.start)}</option>)}
              </select>
            </label>
            <label className="text-sm">Hourly rate (₦)
              <input type="number" required step="0.01" min="0.01" className={field} style={fieldStyle} value={rate.hourlyRate}
                onChange={(e) => setRate({ ...rate, hourlyRate: e.target.value })} />
            </label>
            <Button type="submit" variant="secondary" className="self-end" isLoading={busy}>Set rate</Button>
          </form>

          <section className={box} style={boxStyle}>
            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
              <select aria-label="Pay period" className={`${field} sm:w-72`} style={fieldStyle} value={start} onChange={(e) => setStart(e.target.value)}>
                {info.periods.map((p, i) => (
                  <option key={p.start} value={p.start}>{day(p.start)} to {day(p.end)}{i === 0 ? ' (current)' : ''}</option>
                ))}
              </select>
              {payroll && <p className="text-sm">Rate {usd(payroll.hourlyRate)}{payroll.ended ? '' : ' · period still open'}</p>}
            </div>
            {!payroll || payroll.rows.length === 0 ? (
              <Empty>{info.periods.length ? 'No raters with access yet.' : 'The first period has not started.'}</Empty>
            ) : (
              payroll.rows.map((r) => (
                <div key={r.user._id} className={row} style={boxStyle}>
                  <div>
                    <p className="text-sm font-semibold">{r.user.name}</p>
                    <p className="text-xs">
                      {r.payout ? r.payout.hours : r.hours} h approved
                      {!r.payout && r.pendingCount ? ` · ${r.pendingCount} to review` : ''}
                      {!r.payout && r.bonus ? ` · ${usd(r.bonus)} bonus` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="mr-2 font-bold tabular-nums">{usd(r.payout ? r.payout.total : r.total)}</p>
                    {r.payout ? (
                      <StatusBadge status="paid" />
                    ) : (
                      <>
                        <Button size="sm" variant="secondary" onClick={() => setDialog({ kind: 'bonus', row: r })}>Bonus</Button>
                        <Button size="sm" disabled={!payroll.ended || r.pendingCount > 0 || r.total <= 0} onClick={() => setDialog({ kind: 'pay', row: r })}>
                          Mark paid
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </section>
        </>
      )}

      <Modal isOpen={!!dialog} onClose={() => setDialog(undefined)} title={dialog?.kind === 'pay' ? 'Record payment' : 'Bonus'}>
        {dialog?.kind === 'pay' && (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); act(() => superApi.pay(start, { userId: dialog.row.user._id, reference: input.reference })); }}>
            <p className="text-sm">Send {usd(dialog.row.total)} to {dialog.row.user.name} from your bank, then record it here. This cannot be undone.</p>
            <p className="text-sm">
              {dialog.row.user.bankDetails?.accountNumber
                ? `${dialog.row.user.bankDetails.accountName} · ${dialog.row.user.bankDetails.bankName} · account ${dialog.row.user.bankDetails.accountNumber}`
                : 'This rater has not added bank details.'}
            </p>
            <label className="block text-sm">Payment reference (optional)
              <input className={field} style={fieldStyle} value={input.reference} onChange={(e) => setInput({ ...input, reference: e.target.value })} />
            </label>
            <Button type="submit" isLoading={busy} fullWidth>Record as paid</Button>
          </form>
        )}
        {dialog?.kind === 'bonus' && (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); act(() => superApi.addBonus({ userId: dialog.row.user._id, amount: input.amount, reason: input.reason })); }}>
            <p className="text-sm">A bonus is added to the next payment you record for {dialog.row.user.name}.</p>
            <label className="block text-sm">Amount (₦)
              <input type="number" required step="0.01" min="0.01" className={field} style={fieldStyle} value={input.amount} onChange={(e) => setInput({ ...input, amount: e.target.value })} />
            </label>
            <label className="block text-sm">Reason
              <input required className={field} style={fieldStyle} value={input.reason} onChange={(e) => setInput({ ...input, reason: e.target.value })} />
            </label>
            <Button type="submit" isLoading={busy} fullWidth>Add bonus</Button>
            {dialog.row.bonus > 0 && (
              <Button type="button" variant="ghost" fullWidth onClick={() => act(() => superApi.resetBonuses(dialog.row.user._id))}>
                Remove {usd(dialog.row.bonus)} waiting
              </Button>
            )}
          </form>
        )}
      </Modal>
    </div>
  );
}