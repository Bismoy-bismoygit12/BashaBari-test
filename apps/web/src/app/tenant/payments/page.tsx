'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { ApiClientError } from '@bashabari/shared';
import { formatMoney, webApi } from '@/lib/api';

interface PaymentItem {
  id: string;
  invoiceNumber: string;
  billingPeriod: string;
  method: string;
  referenceKey: string;
  amountPaisa: number;
  paidDate: string;
  receiptId: string | null;
  receiptNumber: string | null;
}

export default function TenantPaymentsPage() {
  const [items, setItems] = useState<PaymentItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    webApi
      .get<{ items: PaymentItem[] }>('/tenant/payments')
      .then((res) => setItems(res.items))
      .catch((err) => setError(err instanceof ApiClientError ? err.message : 'Unable to load payment history.'));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Confirmed Payments &amp; Receipts</h1>
        <p className="mt-1 text-sm text-slate-600">Download official PDF receipts for all verified payments.</p>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-6 py-3 font-medium">Receipt / Reference</th>
              <th className="px-4 py-3 font-medium">Invoice (Month)</th>
              <th className="px-4 py-3 font-medium">Method</th>
              <th className="px-4 py-3 text-right font-medium">Amount Paid</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-6 py-3 text-right font-medium">PDF</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((p) => (
              <tr key={p.id}>
                <td className="px-6 py-3.5">
                  <p className="font-mono text-xs font-semibold text-slate-900">{p.receiptNumber || 'Pending'}</p>
                  <p className="font-mono text-xs text-slate-500">{p.referenceKey}</p>
                </td>
                <td className="px-4 py-3.5 font-mono text-xs">
                  {p.invoiceNumber} ({p.billingPeriod})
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
      </div>
    </div>
  );
}
