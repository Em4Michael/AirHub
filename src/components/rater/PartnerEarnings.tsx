'use client';

import React, { useEffect, useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Stat, Empty, box, boxStyle } from '@/components/rater/parts';
import { partnerApi, PartnerRow } from '@/lib/api/partner.api';
import { usd, day, errorMessage } from '@/lib/api/rater.api';

/** Shown on a partner's dashboard. */
export function PartnerEarnings() {
  const [data, setData] = useState<{ total: number; rows: PartnerRow[] }>();
  const [error, setError] = useState('');

  useEffect(() => {
    partnerApi.mine().then(setData).catch((e) => setError(errorMessage(e)));
  }, []);

  if (error) return <Alert type="error" message={error} />;
  if (!data) return null;

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold">Partner earnings</h2>
      <Stat label="Your share, all periods" value={usd(data.total)} />
      <div className={box} style={boxStyle}>
        {!data.rows.length && <Empty>Your earnings appear here once money is recorded for your profile.</Empty>}
        {data.rows.map((r) => (
          <details key={r._id} className="border-t px-4 py-3 first:border-t-0" style={boxStyle}>
            <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 text-sm">
              <span>
                <strong style={{ color: 'var(--text-primary)' }}>{r.profile}</strong>, {day(r.periodStart)} to {day(r.periodEnd)}
                {!r.paid && ' (not final)'}
              </span>
              <strong className="tabular-nums" style={{ color: 'var(--text-primary)' }}>{usd(r.share)}</strong>
            </summary>
            <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm tabular-nums">
              <dt>Money received</dt><dd className="text-right">{usd(r.amount)}</dd>
              <dt>Operational fee</dt><dd className="text-right">- {usd(r.fee)}</dd>
              <dt>Rater&apos;s pay</dt><dd className="text-right">- {usd(r.raterPay)}</dd>
              <dt className="font-semibold">{r.profit < 0 ? 'Loss' : 'Profit'}</dt><dd className="text-right font-semibold">{usd(r.profit)}</dd>
              <dt>Your share ({r.percent}%)</dt><dd className="text-right">{usd(r.share)}</dd>
            </dl>
          </details>
        ))}
      </div>
    </section>
  );
}