'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import { PageTitle, Empty, box, boxStyle, row } from '@/components/rater/parts';
import { raterApi, Payout, day, usd, errorMessage } from '@/lib/api/rater.api';

export default function EarningsPage() {
  const [payouts, setPayouts] = useState<Payout[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    raterApi
      .payouts()
      .then((d) => setPayouts(d.payouts))
      .catch((e) => {
        setPayouts([]);
        setError(errorMessage(e));
      });
  }, []);

  if (!payouts) return <Spinner size="lg" />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageTitle title="US Rater earnings" sub="Payments for your own work, to your own account." />
      {error && <Alert type="error" message={error} />}

      <section className={box} style={boxStyle}>
        <h2 className="px-4 py-3 text-base font-semibold">Payments</h2>
        {payouts.length === 0 && <Empty>No payments yet.</Empty>}
        {payouts.map((p) => (
          <div key={p._id} className={row} style={boxStyle}>
            <div>
              <p className="text-sm font-semibold">{day(p.periodStart)} to {day(p.periodEnd)}</p>
              <p className="text-xs">
                {p.hours} h × {usd(p.hourlyRate)}
                {p.bonus ? ` + ${usd(p.bonus)} bonus` : ''}
                {p.reference ? ` · ref ${p.reference}` : ''}
              </p>
            </div>
            <p className="font-bold tabular-nums">{usd(p.total)}</p>
          </div>
        ))}
      </section>

      <p className="text-sm">
        Payments use your AIRhub bank details. <Link href="/dashboard/user/bank" className="underline">Update them here</Link>.
      </p>
    </div>
  );
}
