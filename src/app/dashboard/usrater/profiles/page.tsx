'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import { PageTitle, Stat, Empty, box, boxStyle, field, fieldStyle, row } from '@/components/rater/parts';
import { partnerApi, Company, Member, Profile, Share } from '@/lib/api/partner.api';
import { usd, day, errorMessage } from '@/lib/api/rater.api';
import { useAuth } from '@/context/AuthContext';
import { UserRole } from '@/types';

type Draft = { id?: string; holder: string; label: string; partners: Share[]; confirmed: boolean };
const EMPTY: Draft = { holder: '', label: '', partners: [], confirmed: false };

export default function ProfilesPage() {
  const { user } = useAuth();
  const owner = user?.role === UserRole.SUPERADMIN;
  const [data, setData] = useState<Company>();
  const [people, setPeople] = useState<Member[]>([]);
  const [draft, setDraft] = useState<Draft>();
  const [income, setIncome] = useState({ profile: '', periodStart: '', amount: '', reference: '' });
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await partnerApi.company());
      if (owner) setPeople(await partnerApi.people());
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [owner]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (work: () => Promise<unknown>) => {
    setError('');
    setBusy(true);
    try {
      await work();
    } catch (e) {
      setError(errorMessage(e));
    }
    await load();
    setBusy(false);
  };

  if (!data) return error ? <Alert type="error" message={error} /> : <Spinner size="lg" />;

  const partners = people.filter((p) => p.partnerBadge);
  const taken = new Set(data.profiles.map((p) => p.holder?._id));
  const free = people.filter((p) => p.usraterBadge && !taken.has(p._id));
  const found = people.filter((p) => `${p.name} ${p.email}`.toLowerCase().includes(search.toLowerCase())).slice(0, 8);

  const edit = (p: Profile) =>
    setDraft({
      id: p._id, holder: p.holder?._id || '', label: p.label, confirmed: true,
      partners: p.partners.filter((s) => s.user).map((s) => ({ user: s.user!._id, percent: s.percent })),
    });
  const setShare = (i: number, change: Partial<Share>) =>
    setDraft((d) => d && { ...d, partners: d.partners.map((s, j) => (j === i ? { ...s, ...change } : s)) });

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setError('');
    setBusy(true);
    (draft.id
      ? partnerApi.updateProfile(draft.id, { label: draft.label, partners: draft.partners })
      : partnerApi.createProfile(draft))
      .then(async () => {
        setDraft(undefined);
        await load();
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setBusy(false));
  };

  const saveIncome = (e: React.FormEvent) => {
    e.preventDefault();
    act(async () => {
      await partnerApi.saveIncome(income.profile, income);
      setIncome((i) => ({ ...i, amount: '', reference: '' }));
    });
  };

  const t = data.totals;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageTitle title="Profiles and earnings" sub={`Money received, less a ${data.feePercent}% operational fee and the rater's pay, is the profit partners share.`}>
        {owner && !draft && <Button size="sm" onClick={() => setDraft(EMPTY)}>New profile</Button>}
      </PageTitle>
      {error && <Alert type="error" message={error} />}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Money received" value={usd(t.amount)} />
        <Stat label="Raters earned" value={usd(t.raterPay)} />
        <Stat label="Partners earned" value={usd(t.partnerTotal)} />
        <Stat label="Admin earned" value={usd(t.adminEarnings)} hint={`includes ${usd(t.fee)} in fees`} />
      </div>

      {draft && (
        <form onSubmit={saveProfile} className={`${box} grid gap-3 p-4 sm:grid-cols-2`} style={boxStyle}>
          <h2 className="text-base font-semibold sm:col-span-2">{draft.id ? 'Edit profile' : 'New profile'}</h2>
          {!draft.id && (
            <label className="text-sm">Account holder
              <select required className={field} style={fieldStyle} value={draft.holder} onChange={(e) => setDraft({ ...draft, holder: e.target.value })}>
                <option value="">Choose an approved rater</option>
                {free.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.email})</option>)}
              </select>
            </label>
          )}
          <label className="text-sm">Profile name
            <input className={field} style={fieldStyle} maxLength={100} placeholder="Holder's name" value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
          </label>
          <div className="space-y-2 sm:col-span-2">
            <p className="text-sm font-semibold">Partners and their share of the profit</p>
            {draft.partners.map((s, i) => (
              <div key={i} className="flex gap-2">
                <select required aria-label="Partner" className={`${field} min-w-0 flex-1`} style={fieldStyle} value={s.user} onChange={(e) => setShare(i, { user: e.target.value })}>
                  <option value="">Choose a partner</option>
                  {partners.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                </select>
                <input required aria-label="Percent" type="number" min="0.01" max="100" step="0.01" className={`${field} !w-24`} style={fieldStyle}
                  value={s.percent || ''} placeholder="%" onChange={(e) => setShare(i, { percent: Number(e.target.value) })} />
                <Button type="button" size="sm" variant="ghost" onClick={() => setDraft({ ...draft, partners: draft.partners.filter((_, j) => j !== i) })}>Remove</Button>
              </div>
            ))}
            <Button type="button" size="sm" variant="secondary" onClick={() => setDraft({ ...draft, partners: [...draft.partners, { user: '', percent: 0 }] })}>Add partner</Button>
            {!partners.length && <p className="text-xs">No one has the partner badge yet. Give it in the Partner badges list below.</p>}
          </div>
          {!draft.id && (
            <label className="flex items-start gap-2 text-sm sm:col-span-2">
              <input type="checkbox" required className="mt-1" checked={draft.confirmed} onChange={(e) => setDraft({ ...draft, confirmed: e.target.checked })} />
              This is the holder&apos;s own rating account, only they work on it, and they agree to the partner shares.
            </label>
          )}
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" isLoading={busy}>Save profile</Button>
            <Button type="button" variant="secondary" onClick={() => setDraft(undefined)}>Cancel</Button>
          </div>
        </form>
      )}

      <section className={box} style={boxStyle}>
        <h2 className="px-4 py-3 text-base font-semibold">Profiles</h2>
        {!data.profiles.length && <Empty>No profiles yet. Raters cannot enter time until they have one.</Empty>}
        {data.profiles.map((p) => (
          <div key={p._id} className={row} style={boxStyle}>
            <div className="min-w-0 text-sm">
              <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>{p.label}{!p.active && ' (paused)'}</p>
              <p className="text-xs">Held by {p.holder?.name || 'a deleted user'}</p>
              <p className="text-xs">{p.partners.length ? p.partners.map((s) => `${s.user?.name || 'Deleted'} ${s.percent}%`).join(', ') : 'No partners'}</p>
            </div>
            {owner && (
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => edit(p)}>Edit</Button>
                <Button size="sm" variant="secondary" disabled={busy} onClick={() => act(() => partnerApi.updateProfile(p._id, { active: !p.active }))}>
                  {p.active ? 'Pause' : 'Resume'}
                </Button>
              </div>
            )}
          </div>
        ))}
      </section>

      {owner && data.profiles.length > 0 && (
        <form onSubmit={saveIncome} className={`${box} grid gap-3 p-4 sm:grid-cols-2`} style={boxStyle}>
          <h2 className="text-base font-semibold sm:col-span-2">Record money received</h2>
          <label className="text-sm">Profile
            <select required className={field} style={fieldStyle} value={income.profile} onChange={(e) => setIncome({ ...income, profile: e.target.value })}>
              <option value="">Choose a profile</option>
              {data.profiles.map((p) => <option key={p._id} value={p._id}>{p.label}</option>)}
            </select>
          </label>
          <label className="text-sm">Pay period
            <select required className={field} style={fieldStyle} value={income.periodStart} onChange={(e) => setIncome({ ...income, periodStart: e.target.value })}>
              <option value="">Choose a period</option>
              {data.periods.map((p) => <option key={p.start} value={p.start}>{day(p.start)} to {day(p.end)}</option>)}
            </select>
          </label>
          <label className="text-sm">Amount (₦)
            <input required type="number" min="0.01" step="0.01" inputMode="decimal" className={field} style={fieldStyle} value={income.amount} onChange={(e) => setIncome({ ...income, amount: e.target.value })} />
          </label>
          <label className="text-sm">Reference (optional)
            <input className={field} style={fieldStyle} maxLength={200} value={income.reference} onChange={(e) => setIncome({ ...income, reference: e.target.value })} />
          </label>
          <p className="text-xs sm:col-span-2">Saving the same profile and period again corrects the amount and keeps the original partner shares. To apply new shares, delete the record first.</p>
          <Button type="submit" isLoading={busy} className="sm:col-span-2">Save amount</Button>
        </form>
      )}

      <section className={box} style={boxStyle}>
        <h2 className="px-4 py-3 text-base font-semibold">By pay period</h2>
        {!data.rows.length && <Empty>No money recorded yet.</Empty>}
        {data.rows.map((r) => (
          <div key={r._id} className="border-t px-4 py-3 text-sm" style={boxStyle}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>
                <strong style={{ color: 'var(--text-primary)' }}>{r.profile}</strong>, {day(r.periodStart)} to {day(r.periodEnd)}
                {!r.paid && ' (rater not yet paid)'}
              </p>
              {owner && (
                <Button size="sm" variant="ghost" onClick={() => window.confirm('Delete this record?') && act(() => partnerApi.removeIncome(r._id))}>Delete</Button>
              )}
            </div>
            <dl className="mt-1 grid grid-cols-2 gap-2 tabular-nums sm:grid-cols-5">
              {([['Received', r.amount], ['Fee', r.fee], ['Rater', r.raterPay], ['Partners', r.partnerTotal], ['Admin', r.adminEarnings]] as const).map(([label, value]) => (
                <div key={label}><dt className="text-xs">{label}</dt><dd className="font-semibold" style={{ color: 'var(--text-primary)' }}>{usd(value)}</dd></div>
              ))}
            </dl>
          </div>
        ))}
      </section>

      {owner && (
        <section className={box} style={boxStyle}>
          <div className="px-4 py-3">
            <h2 className="text-base font-semibold">Partner badges</h2>
            <input aria-label="Search people" placeholder="Search by name or email" className={`${field} mt-2`} style={fieldStyle} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {(search ? found : partners).map((p) => (
            <div key={p._id} className={row} style={boxStyle}>
              <p className="min-w-0 truncate text-sm">{p.name} ({p.email})</p>
              <Button size="sm" variant={p.partnerBadge ? 'secondary' : 'primary'} disabled={busy}
                onClick={() => (!p.partnerBadge || window.confirm(`Remove partner access from ${p.name}?`)) && act(() => partnerApi.setBadge(p._id, !p.partnerBadge))}>
                {p.partnerBadge ? 'Remove badge' : 'Make partner'}
              </Button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}