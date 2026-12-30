import { apiClient } from './client';
import { Period } from './rater.api';

export interface LedgerRow {
  _id: string;
  profileId: string;
  profile: string;
  periodStart: string;
  periodEnd: string;
  reference?: string;
  amount: number;
  fee: number;
  raterPay: number;
  paid: boolean;
  profit: number;
}
export type PartnerRow = LedgerRow & { percent: number; share: number };
export type AdminRow = LedgerRow & { partnerTotal: number; adminEarnings: number };

export interface Profile {
  _id: string;
  label: string;
  active: boolean;
  holder: { _id: string; name: string; email: string } | null;
  partners: { user: { _id: string; name: string; email: string } | null; percent: number }[];
}
export interface Member { _id: string; name: string; email: string; usraterBadge?: boolean; partnerBadge?: boolean }
export interface Company {
  profiles: Profile[];
  rows: AdminRow[];
  totals: { amount: number; fee: number; raterPay: number; partnerTotal: number; adminEarnings: number };
  periods: Period[];
  feePercent: number;
}
export interface Share { user: string; percent: number }

const data = <T>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);

export const partnerApi = {
  mine: () => data<{ total: number; rows: PartnerRow[] }>(apiClient.get('/rater/partner')),
  company: () => data<Company>(apiClient.get('/rater/admin/profiles')),
  people: () => data<Member[]>(apiClient.get('/rater/super/people')),
  setBadge: (id: string, granted: boolean) =>
    granted ? apiClient.post(`/rater/super/people/${id}/partner`) : apiClient.delete(`/rater/super/people/${id}/partner`),
  createProfile: (body: { holder: string; label: string; partners: Share[]; confirmed: boolean }) =>
    apiClient.post('/rater/super/profiles', body),
  updateProfile: (id: string, body: { label?: string; active?: boolean; partners?: Share[] }) =>
    apiClient.put(`/rater/super/profiles/${id}`, body),
  saveIncome: (id: string, body: { periodStart: string; amount: string; reference: string }) =>
    apiClient.post(`/rater/super/profiles/${id}/income`, body),
  removeIncome: (id: string) => apiClient.delete(`/rater/super/income/${id}`),
};