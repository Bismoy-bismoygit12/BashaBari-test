'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { ApiClientError, PaymentMethod } from '@bashabari/shared';
import { formatMoney, webApi } from '@/lib/api';
import { StatusText } from '@/components/StatusText';

interface ProofRow {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  homeId: string;
  tenantName: string;
  method: string;
  amountPaisa: number;
  externalRef: string;
  paidDate: string;
  notes: string | null;
  status: string;
}

interface PaymentRow {
  id: string;
  invoiceNumber: string;
  billingPeriod: string;
  homeId: string;
  tenantName: string;
  method: string;
  referenceKey: string;
  amountPaisa: number;
  paidDate: string;
  reconciliationFlag: boolean;
  receiptId: string | null;
  receiptNumber: string | null;
}

export default function HomeownerPaymentsPage() {
  const [proofs, setProofs] = useState<ProofRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [openInvoices, setOpenInvoices] = useState<Array<{ id: string; invoiceNumber: string; remainingAmountPaisa: number; tenantName: string }>>([]);

  const [invoiceId, setInvoiceId] = useState('');
  const [method, setMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [amountBdt, setAmountBdt] = useState('');
  const [externalRef, setExternalRef] = useState('');
  const [paidDate, setPaidDate] = useState(new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [pRes, lRes, iRes] = await Promise.all([
        webApi.get<{ proofs: ProofRow[] }>('/homeowner/offline-proofs'),
        webApi.get<{ items: PaymentRow[] }>('/homeowner/payments'),
        webApi.get<{ items: Array<{ id: string; invoiceNumber: string; remainingAmountPaisa: number; tenantName: string }> }>(
          '/homeowner/invoices?status=UNPAID',
        ),
      ]);
      setProofs(pRes.proofs);
      setPayments(lRes.items);
      setOpenInvoices(iRes.items);
      if (iRes.items[0] && !invoiceId) {
        setInvoiceId(iRes.items[0].id);
        setAmountBdt(String(iRes.items[0].remainingAmountPaisa / 100));
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load payment records.');
    }
  }, [invoiceId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleReviewProof(proofId: string, decision: 'CONFIRM' | 'REJECT') {
    setError(null);
    try {
      await webApi.post(`/homeowner/offline-proofs/${proofId}/review`, { decision });
      setNotice(decision === 'CONFIRM' ? 'Payment proof confirmed and posted to ledger.' : 'Payment proof rejected.');
      load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to review proof.');
    }
  }

  async function handleRecordOffline(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const res = await webApi.post<{ receiptNumber: string }>('/homeowner/payments/record', {
        invoiceId,
        method,
        amountBdt: Number(amountBdt),
        externalRef,
        paidDate,
      });
      setNotice(`Payment confirmed and receipt ${res.receiptNumber} issued.`);
      setExternalRef('');
      load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to record payment.');
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Payments &amp; Proof Confirmation</h1>
        <p className="mt-1 text-sm text-slate-600">
          Tenant-submitted offline proofs never alter balances until confirmed here. Every confirmed payment issues one official PDF receipt.
        </p>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {notice && <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">{notice}</div>}

      {/* Pending Offline Proofs */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Tenant Submitted Payment Proofs</h2>
        </div>
        {proofs.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No offline payment proofs submitted yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {proofs.map((p) => (
              <div key={p.id} className="flex flex-col justify-between gap-4 px-6 py-4 sm:flex-row sm:items-center">
                <div>
                  <p className="font-mono text-xs text-slate-500">
                    {p.homeId} · {p.invoiceNumber} · Ref: {p.externalRef}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-slate-900">
                    {p.tenantName} · {p.method} · <span className="font-mono tabular-nums">{formatMoney(p.amountPaisa)}</span>
                  </p>
                  <StatusText status={p.status} />
                </div>
                {p.status === 'PENDING_CONFIRMATION' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleReviewProof(p.id, 'CONFIRM')}
                      className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Confirm &amp; Post
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReviewProof(p.id, 'REJECT')}
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Record Cash / Bank / MFS directly */}
      <form onSubmit={handleRecordOffline} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">Record Confirmed Cash, Bank, or Wallet Payment</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={invoiceId}
            onChange={(e) => setInvoiceId(e.target.value)}
            required
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Select open invoice</option>
            {openInvoices.map((i) => (
              <option key={i.id} value={i.id}>
                {i.invoiceNumber} ({i.tenantName} · {formatMoney(i.remainingAmountPaisa)})
              </option>
            ))}
          </select>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as PaymentMethod)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value={PaymentMethod.CASH}>Cash</option>
            <option value={PaymentMethod.BANK}>Bank Transfer</option>
            <option value={PaymentMethod.BKASH}>bKash (External)</option>
            <option value={PaymentMethod.NAGAD}>Nagad (External)</option>
            <option value={PaymentMethod.ROCKET}>Rocket (External)</option>
          </select>
          <input
            type="number"
            required
            min={1}
            value={amountBdt}
            onChange={(e) => setAmountBdt(e.target.value)}
            placeholder="Amount (BDT)"
            className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
          />
          <input
            type="text"
            required
            value={externalRef}
            onChange={(e) => setExternalRef(e.target.value)}
            placeholder="Receipt / TrxID"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex items-center gap-3">
          <input
            type="date"
            required
            value={paidDate}
            onChange={(e) => setPaidDate(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
            Confirm &amp; Issue Receipt
          </button>
        </div>
      </form>

      {/* Immutable Ledger */}
      <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Confirmed Payment Ledger</h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-6 py-3 font-medium">Receipt / Ref</th>
              <th className="px-4 py-3 font-medium">HomeID / Tenant</th>
              <th className="px-4 py-3 font-medium">Method</th>
              <th className="px-4 py-3 text-right font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Paid Date</th>
              <th className="px-6 py-3 text-right font-medium">PDF</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {payments.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-6 py-3.5">
                  <p className="font-mono text-xs font-semibold text-slate-900">{p.receiptNumber || 'Pending'}</p>
                  <p className="font-mono text-xs text-slate-500">{p.referenceKey}</p>
                </td>
                <td className="px-4 py-3.5">
                  <p className="font-mono text-xs text-slate-500">{p.homeId}</p>
                  <p className="font-medium text-slate-900">{p.tenantName}</p>
                </td>
                <td className="px-4 py-3.5 text-xs">{p.method}</td>
                <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-emerald-700">
                  {formatMoney(p.amountPaisa)}
                </td>
                <td className="px-4 py-3.5 font-mono text-xs text-slate-600">{p.paidDate}</td>
                <td className="px-6 py-3.5 text-right">
                  {p.receiptId && (
                    <a
                      href={`/api/v1/files/receipt/${p.receiptId}/pdf`}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Receipt</span>
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
