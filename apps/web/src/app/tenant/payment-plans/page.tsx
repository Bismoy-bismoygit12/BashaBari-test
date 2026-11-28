'use client';

import { useCallback, useEffect, useState } from 'react';
import { ApiClientError } from '@bashabari/shared';
import { formatMoney, webApi } from '@/lib/api';
import { StatusText } from '@/components/StatusText';

interface PlanRow {
  id: string;
  invoiceNumber: string;
  billingPeriod: string;
  invoiceRemainingPaisa: number;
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

export default function TenantPaymentPlansPage() {
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [openInvoices, setOpenInvoices] = useState<Array<{ id: string; invoiceNumber: string; remainingAmountPaisa: number }>>([]);
  const [invoiceId, setInvoiceId] = useState('');
  const [dueDate1, setDueDate1] = useState('');
  const [amount1, setAmount1] = useState('');
  const [dueDate2, setDueDate2] = useState('');
  const [amount2, setAmount2] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [pRes, iRes] = await Promise.all([
        webApi.get<{ plans: PlanRow[] }>('/tenant/payment-plans'),
        webApi.get<{ items: Array<{ id: string; invoiceNumber: string; remainingAmountPaisa: number; status: string }> }>(
          '/tenant/invoices',
        ),
      ]);
      setPlans(pRes.plans);
      const unpaid = iRes.items.filter((i) => i.status !== 'PAID' && i.remainingAmountPaisa > 0);
      setOpenInvoices(unpaid);
      if (unpaid[0] && !invoiceId) {
        setInvoiceId(unpaid[0].id);
        setAmount1(String(unpaid[0].remainingAmountPaisa / 100));
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load payment plans.');
    }
  }, [invoiceId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handlePropose(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const installments = [{ dueDate: dueDate1, amountBdt: Number(amount1) }];
    if (dueDate2 && Number(amount2) > 0) {
      installments.push({ dueDate: dueDate2, amountBdt: Number(amount2) });
    }
    try {
      await webApi.post('/tenant/payment-plans', { invoiceId, notes, installments });
      setNotice('Promise-to-Pay proposal submitted for homeowner review.');
      load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to propose plan.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Promise-to-Pay Plans</h1>
        <p className="mt-1 text-sm text-slate-600">
          Propose a single payment date or installment schedule. Plans take effect once your homeowner approves.
        </p>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {notice && <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">{notice}</div>}

      {openInvoices.length > 0 && (
        <form onSubmit={handlePropose} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">Propose Payment Schedule</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              value={invoiceId}
              onChange={(e) => setInvoiceId(e.target.value)}
              required
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {openInvoices.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.invoiceNumber} (Remaining {formatMoney(i.remainingAmountPaisa)})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Note for homeowner (optional)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <input type="date" required value={dueDate1} onChange={(e) => setDueDate1(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input type="number" required min={1} value={amount1} onChange={(e) => setAmount1(e.target.value)} placeholder="Installment 1 BDT" className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
            <input type="date" value={dueDate2} onChange={(e) => setDueDate2(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input type="number" min={0} value={amount2} onChange={(e) => setAmount2(e.target.value)} placeholder="Installment 2 (opt)" className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
          </div>
          <button type="submit" className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white">
            Submit Promise-to-Pay Proposal
          </button>
        </form>
      )}

      <div className="space-y-4">
        {plans.map((p) => (
          <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <p className="font-mono text-xs text-slate-500">
                  {p.invoiceNumber} · Covered {formatMoney(p.coveredAmountPaisa)}
                </p>
                {p.homeownerNote && <p className="mt-1 text-xs text-slate-600">Homeowner note: {p.homeownerNote}</p>}
              </div>
              <StatusText status={p.status} />
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {p.installments.map((inst) => (
                <div key={inst.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                  <p className="font-mono text-slate-500">
                    #{inst.installmentNo} · {inst.dueDate}
                  </p>
                  <p className="font-mono font-semibold tabular-nums">{formatMoney(inst.amountPaisa)}</p>
                  <StatusText status={inst.status} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
