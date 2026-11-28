'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { ApiClientError, getDhakaBillingPeriod } from '@bashabari/shared';
import { formatMoney, webApi } from '@/lib/api';

interface ReportPayload {
  billingPeriod: string;
  totals: {
    totalInvoicedPaisa: number;
    totalOpeningArrearsPaisa: number;
    totalAppliedToPeriodInvoicesPaisa: number;
    totalOutstandingOnPeriodInvoicesPaisa: number;
    totalCollectedByPaymentDatePaisa: number;
    byMethodPaisa: Record<string, number>;
  };
  invoiceRows: Array<{
    invoiceId: string;
    invoiceNumber: string;
    billingPeriod: string;
    homeId: string;
    tenantName: string;
    status: string;
    openingArrearsPaisa: number;
    totalAmountPaisa: number;
    paidAmountPaisa: number;
    remainingAmountPaisa: number;
  }>;
  paymentRows: Array<{
    paymentId: string;
    receiptNumber: string | null;
    invoiceNumber: string;
    invoiceBillingPeriod: string;
    paymentMonth: string;
    paidDate: string;
    homeId: string;
    tenantName: string;
    method: string;
    amountPaisa: number;
  }>;
}

export default function HomeownerReportsPage() {
  const [month, setMonth] = useState(getDhakaBillingPeriod());
  const [report, setReport] = useState<ReportPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    webApi
      .get<ReportPayload>(`/homeowner/reports/monthly?month=${encodeURIComponent(month)}`)
      .then((res) => setReport(res))
      .catch((err) => setError(err instanceof ApiClientError ? err.message : 'Unable to load monthly report.'));
  }, [month]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Monthly Collection Report</h1>
          <p className="mt-1 text-sm text-slate-600">
            Reconciles invoice billing month separately from actual payment date and method in Asia/Dhaka.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
          />
          <a
            href={`/api/v1/homeowner/reports/monthly/csv?month=${encodeURIComponent(month)}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </a>
        </div>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}

      {report && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Invoiced ({report.billingPeriod})</p>
              <p className="mt-2 font-mono text-xl font-bold tabular-nums">{formatMoney(report.totals.totalInvoicedPaisa)}</p>
              <p className="mt-1 text-xs text-slate-500">Opening arrears: {formatMoney(report.totals.totalOpeningArrearsPaisa)}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Applied to {report.billingPeriod} Invoices</p>
              <p className="mt-2 font-mono text-xl font-bold tabular-nums text-emerald-700">
                {formatMoney(report.totals.totalAppliedToPeriodInvoicesPaisa)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Outstanding on {report.billingPeriod} Invoices</p>
              <p className="mt-2 font-mono text-xl font-bold tabular-nums text-red-700">
                {formatMoney(report.totals.totalOutstandingOnPeriodInvoicesPaisa)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Collected by Payment Date ({report.billingPeriod})</p>
              <p className="mt-2 font-mono text-xl font-bold tabular-nums text-teal-800">
                {formatMoney(report.totals.totalCollectedByPaymentDatePaisa)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {Object.entries(report.totals.byMethodPaisa)
                  .map(([m, v]) => `${m}: ${formatMoney(v)}`)
                  .join(' · ') || 'No collections'}
              </p>
            </div>
          </div>

          <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">Cash Collected in {report.billingPeriod} (by Payment Date)</h2>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-medium">Payment Date</th>
                  <th className="px-4 py-3 font-medium">Invoice (Month)</th>
                  <th className="px-4 py-3 font-medium">HomeID / Tenant</th>
                  <th className="px-4 py-3 font-medium">Method / Receipt</th>
                  <th className="px-6 py-3 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.paymentRows.map((p) => (
                  <tr key={p.paymentId}>
                    <td className="px-6 py-3 font-mono text-xs">{p.paidDate}</td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {p.invoiceNumber} ({p.invoiceBillingPeriod})
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="font-mono text-slate-500">{p.homeId}</span> · {p.tenantName}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {p.method} · <span className="font-mono">{p.receiptNumber || '-'}</span>
                    </td>
                    <td className="px-6 py-3 text-right font-mono text-xs font-semibold tabular-nums text-emerald-700">
                      {formatMoney(p.amountPaisa)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
