'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Report } from '@/components/rater/Report';
import { PageTitle, box, boxStyle, field, fieldStyle } from '@/components/rater/parts';
import { analysisApi, Analysis, errorMessage } from '@/lib/api/rater.api';

const MODES = [
  ['needs_met', 'Needs Met'],
  ['page_quality', 'Page Quality'],
  ['both', 'Both'],
] as const;
const RESULT_TYPES = ['', 'Web Search Result Block', 'Special Content Result Block', 'Link only'];
const PER_PAGE = 5;
const modeLabel = (m: Analysis['mode']) => MODES.find(([value]) => value === m)?.[1];
const EMPTY = { query: '', url: '', locale: 'English (US)', userLocation: '', resultType: '', text: '' };

const toBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('Could not read the image.'));
    reader.readAsDataURL(file);
  });

export default function PracticePage() {
  const [mode, setMode] = useState<Analysis['mode']>('needs_met');
  const [form, setForm] = useState(EMPTY);
  const [image, setImage] = useState<File>();
  const [confirmed, setConfirmed] = useState(false);
  const [result, setResult] = useState<Analysis>();
  const [history, setHistory] = useState<Analysis[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [page, setPage] = useState(0);
  const resultRef = useRef<HTMLElement>(null);
  const pages = Math.ceil(history.length / PER_PAGE);

  const open = (id: string) =>
    analysisApi
      .get(id)
      .then((item) => {
        setResult(item);
        setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
      })
      .catch((e) => setError(errorMessage(e)));

  const loadHistory = () => analysisApi.list().then(setHistory).catch(() => {});
  useEffect(() => {
    loadHistory();
  }, []);

  const pickImage = (file?: File) => {
    setError('');
    if (file && (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 4 * 1024 * 1024)) {
      setError('Use a PNG, JPEG or WebP image up to 4 MB.');
      return;
    }
    setImage(file);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    setResult(undefined);
    try {
      const body = {
        ...form,
        mode,
        practiceConfirmed: confirmed,
        image: image ? { mediaType: image.type, data: await toBase64(image) } : undefined,
      };
      setResult(await analysisApi.run(body));
      loadHistory();
      setPage(0);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const input = (key: keyof typeof EMPTY, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block text-sm">{label}
      <input className={field} style={fieldStyle} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...props} />
    </label>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageTitle title="Rating practice" sub="Needs Met and Page Quality notes to study and check. You make the rating." />
      <Alert type="warning" message="For training and practice only. Do not paste or upload live rating tasks unless your program allows it in writing. What you submit is sent to an AI provider." />

      <form onSubmit={submit} onPaste={(e) => { const f = e.clipboardData.files[0]; if (f) pickImage(f); }}
        className={`${box} grid gap-3 p-4 sm:grid-cols-2`} style={boxStyle}>
        <div className="flex gap-2 sm:col-span-2" role="group" aria-label="What to analyse">
          {MODES.map(([value, label]) => (
            <Button key={value} type="button" size="sm" variant={mode === value ? 'primary' : 'secondary'} aria-pressed={mode === value} onClick={() => setMode(value)}>
              {label}
            </Button>
          ))}
        </div>
        {mode !== 'page_quality' && input('query', 'Query', { maxLength: 500 })}
        {input('url', 'Result or page URL', { type: 'url', maxLength: 250, placeholder: 'https://' })}
        {mode !== 'page_quality' && (
          <>
            {input('locale', 'Locale')}
            {input('userLocation', 'User location (city, state)')}
            <label className="block text-sm">Result type
              <select className={field} style={fieldStyle} value={form.resultType} onChange={(e) => setForm({ ...form, resultType: e.target.value })}>
                {RESULT_TYPES.map((t) => <option key={t} value={t}>{t || 'Work it out'}</option>)}
              </select>
            </label>
          </>
        )}
        <label className="block text-sm sm:col-span-2">Text or snippet
          <textarea rows={4} maxLength={20000} className={field} style={fieldStyle} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
        </label>
        <div className="text-sm sm:col-span-2">
          <label className="block">Screenshot (choose a file, or paste it anywhere in this form)
            <input type="file" accept="image/png,image/jpeg,image/webp" className="mt-1 block w-full text-sm" onChange={(e) => pickImage(e.target.files?.[0])} />
          </label>
          {image && (
            <p className="mt-1 text-xs">
              Attached: {image.name} ·{' '}
              <button type="button" className="underline" onClick={() => setImage(undefined)}>remove</button>
            </p>
          )}
        </div>
        <label className="flex items-start gap-2 text-sm sm:col-span-2">
          <input type="checkbox" className="mt-1" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
          This is practice material, not a live rating task.
        </label>
        {error && <div className="sm:col-span-2"><Alert type="error" message={error} /></div>}
        <Button type="submit" className="sm:col-span-2" disabled={!confirmed} isLoading={busy} loadingText="Researching, this can take a few minutes">
          Analyse
        </Button>
      </form>

      {result && (
        <section ref={resultRef} className={`${box} scroll-mt-20 p-4 sm:p-6`} style={boxStyle} aria-live="polite">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold">Research notes: check before relying on them</h2>
            <Button size="sm" variant="secondary" onClick={() => { navigator.clipboard.writeText(result.report || '').then(() => setCopied(true)); setTimeout(() => setCopied(false), 1500); }}>
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <Report text={result.report || ''} />
          {!!result.sources?.length && (
            <>
              <h3 className="mt-4 text-sm font-semibold">Pages the research used</h3>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                {result.sources.filter((s) => /^https?:\/\//i.test(s.url)).map((s) => (
                  <li key={s.url} className="break-all"><a className="underline" href={s.url} target="_blank" rel="noreferrer noopener">{s.title}</a></li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {history.length > 0 && (
        <section className={box} style={boxStyle}>
          <h2 className="px-4 py-3 text-base font-semibold">Recent practice</h2>
          {history.slice(page * PER_PAGE, (page + 1) * PER_PAGE).map((h) => (
            <button key={h._id} type="button" className="flex w-full items-center gap-3 border-t px-4 py-3 text-left text-sm" style={boxStyle}
              onClick={() => open(h._id)}>
              <span className="min-w-0 flex-1 truncate">{h.query || h.url || 'Screenshot'}</span>
              <span className="shrink-0 text-xs">{modeLabel(h.mode)}</span>
              <span className="shrink-0 text-xs tabular-nums">{new Date(h.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
            </button>
          ))}
          {pages > 1 && (
            <div className="flex items-center justify-between gap-3 border-t px-4 py-3 text-xs" style={boxStyle}>
              <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Newer</Button>
              <span>Page {page + 1} of {pages}</span>
              <Button size="sm" variant="secondary" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Older</Button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}