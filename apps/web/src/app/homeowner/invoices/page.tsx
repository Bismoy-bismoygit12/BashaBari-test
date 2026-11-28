'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download, Send } from 'lucide-react';
import { ApiClientError, getDhakaBillingPeriod } from '@bashabari/shared';
import { formatMoney, webApi } from '@/lib/api';
import { StatusText } from '@/components/StatusText';

interface InvoiceItem {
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
  propertyName: string;
  unitCode: string;
  tenantName: string;
  activePtpSummary: string | null;
  lines: Array<{ description: string; lineType: string; amountPaisa: number }>;
}

export default function HomeownerInvoicesPage() {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [billingPeriod, setBillingPeriod] = useState(getDhakaBillingPeriod());
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(
    async (cursor?: string | null) => {
      try {
        const params = new URLSearchParams({ limit: '25' });
        if (statusFilter !== 'ALL') params.set('status', statusFilter);
        if (cursor) params.set('cursor', cursor);
        const res = await webApi.get<{ items: InvoiceItem[]; nextCursor: string | null }>(
          `/homeowner/invoices?${params.toString()}`,
        );
        setItems((prev) => (cursor ? [...prev, ...res.items] : res.items));
        setNextCursor(res.nextCursor);
      } catch (err) {
        setError(err instanceof ApiClientError ? err.message : 'Unable to load invoices.');
      }
    },
    [statusFilter],
  );

  useEffect(() => {
    load(null);
  }, [load]);

  async function handleGenerateBatch() {
    setError(null);
    try {
      const res = await webApi.post<{ createdCount: number; skippedExisting: number }>('/homeowner/invoices/generate', {
        billingPeriod,
      });
      setNotice(`Generated ${res.createdCount} invoice(s) for ${billingPeriod} (${res.skippedExisting} already existed).`);
      load(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Invoice batch failed.');
    }
  }

  async function handleRemind(invoiceId: string) {
    setError(null);
    try {
      const res = await webApi.post<{ reminderPath?: string; skipped?: boolean }>('/homeowner/reminders/send', {
        invoiceId,
        channel: 'WHATSAPP',
      });
      setNotice(res.skipped ? 'Already paid; reminder skipped.' : `Reminder sent. Action link: ${res.reminderPath}`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to send reminder.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Monthly Invoices</h1>
          <p className="mt-1 text-sm text-slate-600">
            Unique per tenancy &amp; billing month with separate Rent, fixed Service Charge, and Opening Arrears lines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={billingPeriod}
            onChange={(e) => setBillingPeriod(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
          />
          <button
            type="button"
            onClick={handleGenerateBatch}
            className="rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            Generate Monthly Invoices
          </button>
        </div>
      </div>

      <div className="flex w-full gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-slate-100 p-1 sm:w-fit">
        {['ALL', 'UNPAID', 'PARTIALLY_PAID', 'OVERDUE', 'PAID'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`relative whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              statusFilter === st ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {statusFilter === st && (
              <span className="absolute inset-0 rounded-md bg-white shadow-sm" />
            )}
            <span className="relative z-10">{st.replace('_', ' ')}</span>
          </button>
        ))}
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {notice && <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">{notice}</div>}

      {/* Mobile stacked invoice cards (< md) */}
      <div className="space-y-3 md:hidden">
        {items.map((inv) => (
          <div key={inv.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs font-semibold text-slate-900">{inv.invoiceNumber}</p>
                <p className="font-mono text-xs text-slate-500">
                  {inv.homeId} · {inv.billingPeriod}
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900">{inv.tenantName}</p>
              </div>
              <div className="text-right">
                <p className="font-mono text-sm font-bold tabular-nums text-slate-900">
                  {formatMoney(inv.remainingAmountPaisa)}
                </p>
                <p className="font-mono text-xs tabular-nums text-slate-500">
                  of {formatMoney(inv.totalAmountPaisa)}
                </p>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <StatusText status={inv.status} />
              {inv.isOverdue && <StatusText status="OVERDUE" label="Past Due" />}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href={`/api/v1/files/invoice/${inv.id}/pdf`}
                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Invoice PDF</span>
              </a>
              {inv.status !== 'PAID' && (
                <button
                  type="button"
                  onClick={() => handleRemind(inv.id)}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Send Reminder</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop & tablet table (md+) */}
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-6 py-3 font-medium">Invoice / HomeID</th>
              <th className="px-4 py-3 font-medium">Tenant</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Total</th>
              <th className="px-4 py-3 text-right font-medium">Confirmed Paid</th>
              <th className="px-4 py-3 text-right font-medium">Remaining</th>
              <th className="px-6 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((inv) => (
              <tr key={inv.id} className="transition-colors hover:bg-slate-50">
                <td className="px-6 py-3.5">
                  <p className="font-mono text-xs font-semibold text-slate-900">{inv.invoiceNumber}</p>
                  <p className="font-mono text-xs text-slate-500">
                    {inv.homeId} · {inv.billingPeriod}
                  </p>
                </td>
                <td className="px-4 py-3.5">
                  <p className="font-medium text-slate-900">{inv.tenantName}</p>
                  <p className="text-xs text-slate-500">{inv.activePtpSummary || `Due ${inv.dueAt.slice(0, 10)}`}</p>
                </td>
                <td className="px-4 py-3.5">
                  <div className="space-y-0.5">
                    <StatusText status={inv.status} />
                    {inv.isOverdue && <StatusText status="OVERDUE" label="Past Due" />}
                  </div>
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">{formatMoney(inv.totalAmountPaisa)}</td>
                <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-emerald-700">
                  {formatMoney(inv.paidAmountPaisa)}
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                  {formatMoney(inv.remainingAmountPaisa)}
                </td>
                <td className="px-6 py-3.5 text-right">
                  <div className="inline-flex items-center gap-2">
                    <a
                      href={`/api/v1/files/invoice/${inv.id}/pdf`}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>PDF</span>
                    </a>
                    {inv.status !== 'PAID' && (
                      <button
                        type="button"
                        onClick={() => handleRemind(inv.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remind</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {nextCursor && (
        <button
          type="button"
          onClick={() => load(nextCursor)}
          className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
        >
          Load older invoices
        </button>
      )}
    </div>
  );
}
