import { apiClient } from './client';

export interface Period { start: string; end: string; secondWeekStart: string }
export interface TimeLog {
  _id: string;
  date: string;
  hours: number;
  quality: number;
  notes?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminHours?: number;
  adminQuality?: number;
  adminNotes?: string;
  worker?: { _id: string; name: string; email: string };
}
export interface Totals {
  hours: number;
  avgQuality: number;
  approvedCount: number;
  pendingCount: number;
  pendingHours: number;
  base: number;
}
export interface Payout {
  _id: string;
  periodStart: string;
  periodEnd: string;
  hours: number;
  hourlyRate: number;
  base: number;
  bonus: number;
  total: number;
  paidAt: string;
  reference?: string;
}
export interface Bank { bankName?: string; accountNumber?: string; accountName?: string }
export interface Summary {
  profile?: string | null;
  today: string;
  anchorDate: string;
  period: Period | null;
  previousDate: string | null;
  hourlyRate: number | null;
  totals: Totals;
  pendingBonus: number;
  payout: Payout | null;
  logs: TimeLog[];
}
export interface PayrollRow extends Totals {
  user: { _id: string; name: string; email: string; bankDetails?: Bank };
  bonus: number;
  total: number;
  payout: Payout | null;
}
export interface Person { _id: string; name: string; email: string; isApproved: boolean; usraterBadge?: boolean }
export interface Overview {
  raters: number;
  pendingLogs: number;
  period: Period | null;
  hourlyRate: number | null;
  hours: number;
  earnings: number;
  company?: { amount: number; fee: number; raterPay: number; partnerTotal: number; adminEarnings: number };
}
export interface Analysis {
  _id: string;
  mode: 'needs_met' | 'page_quality' | 'both';
  query?: string;
  url?: string;
  report?: string;
  sources?: { url: string; title: string }[];
  createdAt: string;
}

const data = <T>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);

export const raterApi = {
  summary: (date?: string) => data<Summary>(apiClient.get('/rater/summary', { params: { date } })),
  addLog: (body: object) => data<TimeLog>(apiClient.post('/rater/logs', body)),
  deleteLog: (id: string) => apiClient.delete(`/rater/logs/${id}`),
  payouts: () => data<{ payouts: Payout[] }>(apiClient.get('/rater/payouts')),
};

export const raterAdminApi = {
  users: () => data<Person[]>(apiClient.get('/rater/admin/users')),
  setAccess: (id: string, granted: boolean) =>
    granted ? apiClient.post(`/rater/admin/users/${id}/badge`) : apiClient.delete(`/rater/admin/users/${id}/badge`),
  overview: () => data<Overview>(apiClient.get('/rater/admin/overview')),
  logs: (status: string) => data<TimeLog[]>(apiClient.get('/rater/admin/logs', { params: { status } })),
  vet: (id: string, body: object) => apiClient.put(`/rater/admin/logs/${id}`, body),
};

export interface UsageCounts {
  runs: number;
  done: number;
  failed: number;
  needsMet: number;
  pageQuality: number;
  both: number;
  images: number;
  inputTokens: number;
  outputTokens: number;
  searches: number;
  lastUsed: string | null;
}
export interface Usage {
  days: number;
  from: string;
  to: string;
  totals: UsageCounts;
  activeUsers: number;
  daily: { date: string; done: number; failed: number }[];
  users: (UsageCounts & { user: { _id: string; name: string; email: string; role: string } })[];
}

export const superApi = {
  usage: (days: number) => data<Usage>(apiClient.get('/rater/super/usage', { params: { days } })),
  settings: () =>
    data<{
      settings: { anchorDate: string; rates: { effectiveFrom: string; hourlyRate: number }[] } | null;
      today: string;
      periods: Period[];
      scheduleLocked: boolean;
    }>(apiClient.get('/rater/super/settings')),
  saveSchedule: (body: object) => apiClient.put('/rater/super/schedule', body),
  setRate: (body: object) => apiClient.put('/rater/super/rate', body),
  payroll: (start: string) =>
    data<{ period: Period; hourlyRate: number; ended: boolean; rows: PayrollRow[] }>(
      apiClient.get(`/rater/super/periods/${start}`),
    ),
  pay: (start: string, body: object) => apiClient.post(`/rater/super/periods/${start}/pay`, body),
  addBonus: (body: object) => apiClient.post('/rater/super/bonuses', body),
  resetBonuses: (userId: string) => apiClient.delete(`/rater/super/bonuses/${userId}`),
};

export const analysisApi = {
  // Research can take a few minutes.
  run: (body: object) => data<Analysis>(apiClient.post('/rater/analysis', body, { timeout: 600000 })),
  list: () => data<Analysis[]>(apiClient.get('/rater/analysis')),
  get: (id: string) => data<Analysis>(apiClient.get(`/rater/analysis/${id}`)),
};

export const errorMessage = (error: unknown) => {
  const e = error as { response?: { data?: { message?: string } }; message?: string };
  return e.response?.data?.message || e.message || 'Something went wrong';
};

/** Naira. The name is kept so the pages that import it need no changes. */
export const usd = (n: number) => `₦${n.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** "2026-12-13" -> "Sun, Dec 13". Read as UTC so the day never shifts. */
export const day = (s: string) =>
  new Date(`${s}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });

/** Move a "YYYY-MM-DD" date by whole days, without time zone shifts. */
export const addDays = (s: string, n: number) =>
  new Date(Date.parse(`${s}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** The Sunday that starts the week containing the date. */
export const weekStart = (s: string) => addDays(s, -new Date(`${s}T00:00:00Z`).getUTCDay());

export const weekLabel = (start: string) => `${day(start)} to ${day(addDays(start, 6))}`;