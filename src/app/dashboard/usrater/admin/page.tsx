'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { Search, Users, Clock, CheckCircle2 } from 'lucide-react';
import { PageTitle, Empty, StatusBadge, field, fieldStyle } from '@/components/rater/parts';
import { raterAdminApi, Person, TimeLog, day, errorMessage } from '@/lib/api/rater.api';

const muted = { color: 'var(--text-muted)' };
const strong = { color: 'var(--text-primary)' };
const card = 'rounded-2xl border overflow-hidden';
const cardStyle = { borderColor: 'var(--border-color)', background: 'var(--bg-secondary)' };
const line = 'border-t px-5 py-4';

const Avatar = ({ name = '?' }: { name?: string }) => (
  <span aria-hidden className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
    style={{ background: 'var(--accent-color)' }}>
    {name.trim().charAt(0).toUpperCase()}
  </span>
);

const PersonCell = ({ name, detail }: { name?: string; detail: string }) => (
  <div className="flex min-w-0 items-center gap-3">
    <Avatar name={name} />
    <div className="min-w-0">
      <p className="truncate text-sm font-semibold" style={strong}>{name || 'Removed user'}</p>
      <p className="truncate text-xs" style={muted}>{detail}</p>
    </div>
  </div>
);

const Figure = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) => (
  <div className={`${card} flex items-center gap-4 p-5`} style={cardStyle}>
    <span className="flex h-11 w-11 items-center justify-center rounded-xl"
      style={{ color: 'var(--accent-color)', background: 'color-mix(in srgb, var(--accent-color) 12%, transparent)' }}>
      {icon}
    </span>
    <div>
      <p className="text-xs font-semibold" style={muted}>{label}</p>
      <p className="text-2xl font-black tabular-nums" style={strong}>{value}</p>
    </div>
  </div>
);

const Tabs = ({ options, value, onChange }: { options: [string, string][]; value: string; onChange: (v: string) => void }) => (
  <div className="inline-flex gap-1 rounded-xl p-1" style={{ background: 'var(--bg-tertiary)' }}>
    {options.map(([key, label]) => (
      <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}
        className="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
        style={key === value ? { background: 'var(--accent-color)', color: '#fff' } : { color: 'var(--text-secondary)' }}>
        {label}
      </button>
    ))}
  </div>
);

function Review({ log, onDone }: { log: TimeLog; onDone: (work: () => Promise<unknown>) => void }) {
  const [adminHours, setHours] = useState(String(log.adminHours ?? log.hours));
  const [adminQuality, setQuality] = useState(String(log.adminQuality ?? log.quality));
  const [adminNotes, setNotes] = useState(log.adminNotes || '');
  const vet = (decision: 'approved' | 'rejected') =>
    onDone(() => raterAdminApi.vet(log._id, { decision, adminHours, adminQuality, adminNotes }));

  return (
    <div className={`${line} space-y-3`} style={cardStyle}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PersonCell name={log.worker?.name} detail={`Week of ${day(log.date)} · logged ${log.hours} h, quality ${log.quality}`} />
        <StatusBadge status={log.status} />
      </div>
      {log.notes && <p className="text-sm" style={muted}>{log.notes}</p>}
      <div className="grid grid-cols-2 items-end gap-2 md:grid-cols-[7rem_7rem_1fr_auto_auto]">
        <label className="text-xs" style={muted}>Hours
          <input type="number" step="0.01" min="0" max="168" className={field} style={fieldStyle} value={adminHours} onChange={(e) => setHours(e.target.value)} />
        </label>
        <label className="text-xs" style={muted}>Quality
          <input type="number" step="0.01" min="0" max="100" className={field} style={fieldStyle} value={adminQuality} onChange={(e) => setQuality(e.target.value)} />
        </label>
        <label className="col-span-2 text-xs md:col-span-1" style={muted}>Note to rater
          <input className={field} style={fieldStyle} value={adminNotes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        <Button variant="success" onClick={() => vet('approved')}>Approve</Button>
        <Button variant="secondary" onClick={() => vet('rejected')}>Reject</Button>
      </div>
    </div>
  );
}

export default function RaterAdminPage() {
  const [tab, setTab] = useState('time');
  const [status, setStatus] = useState('pending');
  const [logs, setLogs] = useState<TimeLog[]>([]);
  const [people, setPeople] = useState<Person[] | null>(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [l, p] = await Promise.all([raterAdminApi.logs(status), raterAdminApi.users()]);
      setLogs(l);
      setPeople(p);
    } catch (e) {
      setError(errorMessage(e));
      setPeople((old) => old || []);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (work: () => Promise<unknown>) => {
    setError('');
    try {
      await work();
    } catch (e) {
      setError(errorMessage(e));
    }
    await load();
  };

  if (!people) return <div className="flex h-96 items-center justify-center"><Spinner size="lg" /></div>;

  const approved = people.filter((p) => p.usraterBadge).length;
  const term = search.trim().toLowerCase();
  const shown = people
    .filter((p) => `${p.name} ${p.email}`.toLowerCase().includes(term))
    .sort((a, b) => Number(!!b.usraterBadge) - Number(!!a.usraterBadge));

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-20 lg:pb-6">
      <PageTitle title="US Rater administration" sub="Choose who can use US Rater and check weekly hours.">
        <Tabs value={tab} onChange={setTab} options={[['time', 'Time review'], ['access', 'User access']]} />
      </PageTitle>
      {error && <Alert type="error" message={error} />}

      <div className="grid gap-3 sm:grid-cols-3">
        <Figure icon={<CheckCircle2 className="h-5 w-5" />} label="Approved raters" value={approved} />
        <Figure icon={<Users className="h-5 w-5" />} label="Users without access" value={people.length - approved} />
        <Figure icon={<Clock className="h-5 w-5" />} label={`${status[0].toUpperCase()}${status.slice(1)} entries`} value={logs.length} />
      </div>

      {tab === 'time' ? (
        <section className={card} style={cardStyle}>
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <h2 className="text-base font-semibold" style={strong}>Weekly entries</h2>
            <Tabs value={status} onChange={setStatus} options={[['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected']]} />
          </div>
          {logs.length === 0 && <Empty>No {status} entries.</Empty>}
          {logs.map((log) =>
            log.status === 'pending' ? (
              <Review key={log._id} log={log} onDone={act} />
            ) : (
              <div key={log._id} className={`${line} flex flex-wrap items-center justify-between gap-3`} style={cardStyle}>
                <PersonCell name={log.worker?.name} detail={`Week of ${day(log.date)} · ${log.adminHours ?? log.hours} h · quality ${log.adminQuality ?? log.quality}`} />
                <StatusBadge status={log.status} />
              </div>
            ),
          )}
        </section>
      ) : (
        <section className={card} style={cardStyle}>
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <h2 className="text-base font-semibold" style={strong}>Users</h2>
            <div className="w-full sm:w-72">
              <Input aria-label="Search users" placeholder="Search name or email" value={search}
                onChange={(e) => setSearch(e.target.value)} leftIcon={<Search className="h-5 w-5" />} />
            </div>
          </div>
          <div className="max-h-[32rem] overflow-y-auto">
            {shown.length === 0 && <Empty>No users found.</Empty>}
            {shown.map((p) => (
              <div key={p._id} className={`${line} flex flex-wrap items-center justify-between gap-3`} style={cardStyle}>
                <PersonCell name={p.name} detail={p.isApproved ? p.email : `${p.email} · account not approved yet`} />
                <Button size="sm" variant={p.usraterBadge ? 'secondary' : 'primary'}
                  disabled={!p.isApproved && !p.usraterBadge}
                  onClick={() => act(() => raterAdminApi.setAccess(p._id, !p.usraterBadge))}>
                  {p.usraterBadge ? 'Remove access' : 'Approve for US Rater'}
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}