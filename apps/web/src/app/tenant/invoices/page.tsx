'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { ApiClientError, PaymentMethod } from '@bashabari/shared';
import { formatMoney, webApi } from '@/lib/api';
import { StatusText } from '@/components/StatusText';

interface TenantInvoice {
  id: string;
  invoiceNumber: string;
  billingPeriod: string;
  status: string;
  isOverdue: boolean;
  totalAmountPaisa: number;
  paidAmountPaisa: number;
  remainingAmountPaisa: number;
  dueAt: string;
  homeId: string;
  activePtpSummary: string | null;
  pendingProofsCount: number;
  lines: Array<{ description: string; lineType: string; amountPaisa: number; paidPaisa: number }>;
}

export default function TenantInvoicesPage() {
  const [items, setItems] = useState<TenantInvoice[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [activeInvoice, setActiveInvoice] = useState<TenantInvoice | null>(null);
  const [mode, setMode] = useState<'ONLINE' | 'PROOF' | null>(null);

  const [method, setMethod] = useState<PaymentMethod>(PaymentMethod.BKASH);
  const [amountBdt, setAmountBdt] = useState('');
  const [externalRef, setExternalRef] = useState('');
  const [paidDate, setPaidDate] = useState(new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async (cursor?: string | null) => {
    try {
      const qs = cursor ? `?cursor=${encodeURIComponent(cursor)}&limit=25` : '?limit=25';
      const res = await webApi.get<{ items: TenantInvoice[]; nextCursor: string | null }>(`/tenant/invoices${qs}`);
      setItems((prev) => (cursor ? [...prev, ...res.items] : res.items));
      setNextCursor(res.nextCursor);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load invoices.');
    }
  }, []);

  useEffect(() => {
    load(null);
  }, [load]);

  async function handleStartOnline(e: React.FormEvent) {
    e.preventDefault();
    if (!activeInvoice) return;
    setError(null);
    try {
      const res = await webApi.post<{ checkoutUrl: string }>('/tenant/payments/checkout', {
        invoiceId: activeInvoice.id,
        method,
        amountBdt: Number(amountBdt),
        idempotencyKey: `web-${activeInvoice.id}-${Date.now()}`,
      });
      if (res.checkoutUrl) {
        window.location.assign(res.checkoutUrl);
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to initiate payment.');
    }
  }

  async function handleSubmitProof(e: React.FormEvent) {
    e.preventDefault();
    if (!activeInvoice) return;
    setError(null);
    try {
      await webApi.post('/tenant/payments/offline-proof', {
        invoiceId: activeInvoice.id,
        method: method === PaymentMethod.CARD ? PaymentMethod.BANK : method,
        amountBdt: Number(amountBdt),
        externalRef,
        paidDate,
      });
      setNotice('Proof submitted for homeowner confirmation. Your balance updates once confirmed.');
      setMode(null);
      setExternalRef('');
      load(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to submit proof.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Your Invoices</h1>
        <p className="mt-1 text-sm text-slate-600">
          View itemized Rent &amp; fixed Service Charge lines, download PDFs, pay via bKash/Nagad, or submit transaction proof.
        </p>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {notice && <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">{notice}</div>}

      <div className="space-y-4">
        {items.map((inv) => (
          <div key={inv.id} className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="font-mono text-xs text-slate-500">
                  {inv.homeId} · {inv.invoiceNumber} · Period {inv.billingPeriod}
                </p>
                <div className="mt-1 flex items-center gap-3">
                  <StatusText status={inv.status} />
                  {inv.isOverdue && <StatusText status="OVERDUE" label="Past Due" />}
                  {inv.pendingProofsCount > 0 && (
                    <span className="text-xs text-amber-700">{inv.pendingProofsCount} proof pending confirmation</span>
                  )}
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Remaining Balance</p>
                <p className="font-mono text-xl font-bold tabular-nums text-slate-900">
                  {formatMoney(inv.remainingAmountPaisa)}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-1.5 text-xs">
              {inv.lines.map((l, idx) => (
                <div key={idx} className="flex justify-between text-slate-600">
                  <span>{l.description}</span>
                  <span className="font-mono tabular-nums">{formatMoney(l.amountPaisa)}</span>
                </div>
              ))}
              <div className="flex justify-between pt-1 font-medium text-emerald-700">
                <span>Confirmed Paid</span>
                <span className="font-mono tabular-nums">-{formatMoney(inv.paidAmountPaisa)}</span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <a
                href={`/api/v1/files/invoice/${inv.id}/pdf`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Invoice PDF</span>
              </a>
              {inv.status !== 'PAID' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveInvoice(inv);
                      setMode('ONLINE');
                      setMethod(PaymentMethod.BKASH);
                      setAmountBdt(String(inv.remainingAmountPaisa / 100));
                    }}
                    className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white"
                  >
                    Pay Online (bKash / Nagad)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveInvoice(inv);
                      setMode('PROOF');
                      setMethod(PaymentMethod.BANK);
                      setAmountBdt(String(inv.remainingAmountPaisa / 100));
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-800"
                  >
                    Submit Cash / Bank Proof
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {activeInvoice && mode === 'ONLINE' && (
        <form onSubmit={handleStartOnline} className="space-y-4 rounded-xl border border-teal-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Pay {activeInvoice.invoiceNumber}</h2>
            <button type="button" onClick={() => setMode(null)} className="text-xs text-slate-500">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value={PaymentMethod.BKASH}>bKash</option>
              <option value={PaymentMethod.NAGAD}>Nagad</option>
              <option value={PaymentMethod.ROCKET}>Rocket</option>
              <option value={PaymentMethod.CARD}>Debit / Credit Card</option>
            </select>
            <input
              type="number"
              required
              min={1}
              max={activeInvoice.remainingAmountPaisa / 100}
              value={amountBdt}
              onChange={(e) => setAmountBdt(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
          </div>
          <button type="submit" className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white">
            Proceed to Payment Gateway
          </button>
        </form>
      )}

      {activeInvoice && mode === 'PROOF' && (
        <form onSubmit={handleSubmitProof} className="space-y-4 rounded-xl border border-slate-300 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Submit Transaction Reference / Proof</h2>
            <button type="button" onClick={() => setMode(null)} className="text-xs text-slate-500">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value={PaymentMethod.BANK}>Bank Transfer</option>
              <option value={PaymentMethod.CASH}>Cash</option>
              <option value={PaymentMethod.BKASH}>bKash Ref</option>
              <option value={PaymentMethod.NAGAD}>Nagad Ref</option>
              <option value={PaymentMethod.ROCKET}>Rocket Ref</option>
            </select>
            <input
              type="number"
              required
              min={1}
              value={amountBdt}
              onChange={(e) => setAmountBdt(e.target.value)}
              placeholder="Amount BDT"
              className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
            <input
              type="text"
              required
              value={externalRef}
              onChange={(e) => setExternalRef(e.target.value)}
              placeholder="Reference / TrxID"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="date"
              required
              value={paidDate}
              onChange={(e) => setPaidDate(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
            Submit Proof for Confirmation
          </button>
        </form>
      )}

      {nextCursor && (
        <button
          type="button"
          onClick={() => load(nextCursor)}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800"
        >
          Load older invoices
        </button>
      )}
    </div>
  );
}
