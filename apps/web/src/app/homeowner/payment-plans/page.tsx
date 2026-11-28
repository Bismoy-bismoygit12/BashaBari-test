'use client';

import { useCallback, useEffect, useState } from 'react';
import { ApiClientError } from '@bashabari/shared';
import { formatMoney, webApi } from '@/lib/api';
import { StatusText } from '@/components/StatusText';

interface PtpPlanRow {
  id: string;
  invoiceNumber: string;
  billingPeriod: string;
  invoiceRemainingPaisa: number;
  homeId: string;
  tenantName: string;
  status: string;
  coveredAmountPaisa: number;
  notes: string | null;
  homeownerNote: string | null;
  installments: Array<{
    id: string;
    installmentNo: number;
    dueDate: string;
    amountPaisa: number;
    paidPaisa: number;
    status: string;
  }>;
}

export default function HomeownerPaymentPlansPage() {
  const [plans, setPlans] = useState<PtpPlanRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await webApi.get<{ plans: PtpPlanRow[] }>('/homeowner/payment-plans');
      setPlans(res.plans);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load payment plans.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function decide(planId: string, decision: 'APPROVE' | 'DECLINE' | 'REQUEST_REVISION') {
    setError(null);
    try {
      await webApi.post(`/homeowner/payment-plans/${planId}/decide`, {
        decision,
        homeownerNote:
          decision === 'APPROVE'
            ? 'Approved; reminders will follow installment schedule.'
            : decision === 'REQUEST_REVISION'
              ? 'Please adjust dates earlier.'
              : 'Declined.',
      });
      setNotice(`Plan updated to ${decision}.`);
      load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Decision failed.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Promise-to-Pay Plans</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review tenant installment proposals. Proposed or revised plans only take effect after your approval.
        </p>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {notice && <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">{notice}</div>}

      <div className="space-y-4">
        {plans.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No Promise-to-Pay proposals yet.
          </div>
        ) : (
          plans.map((p) => (
            <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <p className="font-mono text-xs text-slate-500">
                    {p.homeId} · {p.invoiceNumber}
                  </p>
                  <h2 className="mt-1 text-base font-semibold text-slate-900">
                    {p.tenantName} · Covered: {formatMoney(p.coveredAmountPaisa)} / Remaining: {formatMoney(p.invoiceRemainingPaisa)}
                  </h2>
                  {p.notes && <p className="mt-1 text-xs text-slate-600">Tenant note: {p.notes}</p>}
                </div>
                <StatusText status={p.status} />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {p.installments.map((inst) => (
                  <div key={inst.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                    <p className="font-mono text-slate-500">
                      #{inst.installmentNo} · Due {inst.dueDate}
                    </p>
                    <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900">
                      {formatMoney(inst.amountPaisa)} (Paid {formatMoney(inst.paidPaisa)})
                    </p>
                    <StatusText status={inst.status} />
                  </div>
                ))}
              </div>

              {(p.status === 'PROPOSED' || p.status === 'REVISION_REQUESTED') && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => decide(p.id, 'APPROVE')}
                    className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white"
                  >
                    Approve Plan
                  </button>
                  <button
                    type="button"
                    onClick={() => decide(p.id, 'REQUEST_REVISION')}
                    className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-800"
                  >
                    Request Revision
                  </button>
                  <button
                    type="button"
                    onClick={() => decide(p.id, 'DECLINE')}
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-800"
                  >
                    Decline
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
