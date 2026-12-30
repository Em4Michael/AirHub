import React from 'react';
import { Badge } from '@/components/ui/Badge';

export const PageTitle = ({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) => (
  <div className="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-2xl sm:text-3xl">{title}</h1>
      {sub && <p className="mt-1 text-sm">{sub}</p>}
    </div>
    {children}
  </div>
);

export const Stat = ({ label, value, hint }: { label: string; value: string; hint?: string }) => (
  <div className="rounded-xl border p-4" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-secondary)' }}>
    <p className="text-xs">{label}</p>
    <p className="mt-1 text-2xl font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>{value}</p>
    {hint && <p className="mt-1 text-xs">{hint}</p>}
  </div>
);

export const StatusBadge = ({ status }: { status: string }) => (
  <Badge variant={status === 'approved' || status === 'paid' ? 'success' : status === 'pending' ? 'warning' : 'danger'}>
    {status}
  </Badge>
);

export const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="px-4 py-8 text-center text-sm">{children}</p>
);

export const box = 'rounded-xl border overflow-hidden';
export const boxStyle = { borderColor: 'var(--border-color)', background: 'var(--bg-secondary)' };
export const field = 'w-full rounded-xl border px-3 py-2.5 text-sm';
export const fieldStyle = { borderColor: 'var(--border-color)', background: 'var(--bg-primary)', color: 'var(--text-primary)' };
export const row = 'flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3';