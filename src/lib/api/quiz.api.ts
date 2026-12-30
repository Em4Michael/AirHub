import { apiClient } from './client';

export type QuizType = 'needs_met' | 'page_quality' | 'side_by_side';
export const TYPE_NAMES: Record<QuizType, string> = {
  needs_met: 'Needs Met',
  page_quality: 'Page Quality',
  side_by_side: 'Side by side',
};

export interface Rating {
  needsMet?: number;
  pageQuality?: number;
  reason?: string;
}
export interface Result extends Rating {
  title: string;
  url?: string;
  snippet?: string;
  note?: string;
}
export interface QuizDraft {
  title: string;
  type: QuizType;
  query?: string;
  locale?: string;
  userLocation?: string;
  instructions?: string;
  left: Result[];
  right: Result[];
  finalAnswer?: number;
  explanation?: string;
  published: boolean;
}
export interface Quiz extends QuizDraft {
  _id: string;
}
export interface Attempt {
  left: Rating[];
  right: Rating[];
  final?: number;
  finalReason?: string;
}
export interface Score { exact: number; close: number; total: number }
export interface Answer extends Attempt {
  _id: string;
  score: Score;
  createdAt: string;
  user: { _id: string; name: string; email: string } | null;
}
export interface QuizRow {
  _id: string;
  title: string;
  type: QuizType;
  createdAt: string;
  score?: Score | null;
  published?: boolean;
  answers?: number;
}

const data = <T>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);

export const quizApi = {
  list: () => data<QuizRow[]>(apiClient.get('/rater/quizzes')),
  get: (id: string) => data<{ quiz: Quiz; answer: Answer | null }>(apiClient.get(`/rater/quizzes/${id}`)),
  submit: (id: string, body: Attempt) => data<{ quiz: Quiz; answer: Answer }>(apiClient.post(`/rater/quizzes/${id}/answer`, body)),
};

export const quizAdminApi = {
  list: () => data<QuizRow[]>(apiClient.get('/rater/admin/quizzes')),
  get: (id: string) => data<{ quiz: Quiz; answers: Answer[] }>(apiClient.get(`/rater/admin/quizzes/${id}`)),
  create: (body: QuizDraft) => apiClient.post('/rater/admin/quizzes', body),
  update: (id: string, body: QuizDraft | { published: boolean }) => apiClient.put(`/rater/admin/quizzes/${id}`, body),
  remove: (id: string) => apiClient.delete(`/rater/admin/quizzes/${id}`),
  removeAnswer: (id: string) => apiClient.delete(`/rater/admin/quiz-answers/${id}`),
};