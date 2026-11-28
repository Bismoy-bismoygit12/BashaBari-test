'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ApiClientError, PaymentMethod } from '@bashabari/shared';
import { formatMoney, webApi } from '@/lib/api';
import { StatusText } from '@/components/StatusText';

interface ReminderMeta {
  expired: boolean;
  expiresAt: string;
  invoiceNumber: string;
  homeId: string;
  propertyName: string;
  maskedPhone: string;
}

interface VerifiedInvoice {
  id: string;
  invoiceNumber: string;
  billingPeriod: string;
  status: string;
  totalAmountPaisa: number;
  paidAmountPaisa: number;
  remainingAmountPaisa: number;
  dueAt: string;
  homeId: string;
  propertyName: string;
  unitCode: string;
  tenantName: string;
  homeownerName: string;
  lines: Array<{ description: string; lineType: string; amountPaisa: number }>;
  receipts: Array<{ id: string; receiptNumber: string; issuedAt: string }>;
}

export default function ReminderActionPage() {
  const params = useParams<{ token: string }>();
  const [meta, setMeta] = useState<ReminderMeta | null>(null);
  const [phone, setPhone] = useState('');
  const [invoice, setInvoice] = useState<VerifiedInvoice | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [ptpDate, setPtpDate] = useState('');
  const [ptpAmount, setPtpAmount] = useState('');
  const [issueText, setIssueText] = useState('');
  const [issueRef, setIssueRef] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>(PaymentMethod.BKASH);

  useEffect(() => {
    webApi
      .get<ReminderMeta>(`/reminder/${encodeURIComponent(params.token)}`)
      .then((res) => setMeta(res))
      .catch((err) => setError(err instanceof ApiClientError ? err.message : 'Invalid reminder link.'))
      .finally(() => setLoading(false));
  }, [params.token]);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const res = await webApi.post<{ verified: boolean; invoice: VerifiedInvoice }>(
        `/reminder/${encodeURIComponent(params.token)}/verify`,
        { phone },
      );
      setInvoice(res.invoice);
      setPtpAmount(String(res.invoice.remainingAmountPaisa / 100));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Phone verification failed.');
    }
  }

  async function handlePayNow() {
    if (!invoice) return;
    setError(null);
    try {
      const res = await webApi.post<{ checkoutUrl: string }>(
        `/reminder/${encodeURIComponent(params.token)}/checkout`,
        {
          phone,
          invoiceId: invoice.id,
          method: payMethod,
          amountBdt: invoice.remainingAmountPaisa / 100,
          idempotencyKey: `rem-${invoice.id}-${Date.now()}`,
        },
      );
      if (res.checkoutUrl) {
        window.location.assign(res.checkoutUrl);
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to start checkout.');
    }
  }

  async function handleProposePtp(e: React.FormEvent) {
    e.preventDefault();
    if (!invoice) return;
    setError(null);
    try {
      await webApi.post(`/reminder/${encodeURIComponent(params.token)}/ptp`, {
        phone,
        invoiceId: invoice.id,
        installments: [{ dueDate: ptpDate, amountBdt: Number(ptpAmount) }],
      });
      setStatusMsg('Promise-to-Pay proposal sent to your homeowner for approval.');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to submit Promise-to-Pay.');
    }
  }

  async function handleReportProblem(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await webApi.post(`/reminder/${encodeURIComponent(params.token)}/report-problem`, {
        phone,
        issueSummary: issueText,
        transactionRef: issueRef,
      });
      setStatusMsg('Payment issue reported directly to your homeowner with this invoice attached.');
      setIssueText('');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to report issue.');
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <Link href="/" className="text-lg font-bold text-slate-900">
            Bashabari
          </Link>
          <Link href="/login" className="text-xs font-medium text-teal-700 hover:underline">
            Tenant Portal Sign In
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-10">
        <div className="rounded-xl border border-slate-200 bg-white p-8">
          {loading ? (
            <p className="text-sm text-slate-500">Checking reminder link...</p>
          ) : meta?.expired ? (
            <div>
              <h1 className="text-xl font-bold text-slate-900">Reminder Link Expired</h1>
              <p className="mt-2 text-sm text-slate-600">
                For your privacy, SMS and WhatsApp action links expire automatically. Sign in to your Tenant Portal or ask your homeowner to send a fresh reminder link.
              </p>
              <Link
                href="/login"
                className="mt-5 inline-flex rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white"
              >
                Sign in as Tenant
              </Link>
            </div>
          ) : !invoice ? (
            <div>
              <h1 className="text-xl font-bold text-slate-900">Verify Your Mobile Number</h1>
              {meta && (
                <p className="mt-1.5 text-sm text-slate-600">
                  Invoice <span className="font-mono">{meta.invoiceNumber}</span> · {meta.propertyName} ({meta.homeId})
                </p>
              )}
              {error && (
                <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  {error}
                </div>
              )}
              <form onSubmit={handleVerify} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="remPhone" className="block text-xs font-medium text-slate-700">
                    Enter Tenant Mobile ({meta?.maskedPhone || '+8801XXXXXXXXX'})
                  </label>
                  <input
                    id="remPhone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01611000444"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  Verify &amp; View Balance
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <p className="font-mono text-xs text-slate-500">
                    {invoice.homeId} · {invoice.invoiceNumber}
                  </p>
                  <h1 className="mt-1 text-xl font-bold text-slate-900">
                    {invoice.propertyName} ({invoice.unitCode})
                  </h1>
                </div>
                <StatusText status={invoice.status} />
              </div>

              {error && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  {error}
                </div>
              )}
              {statusMsg && (
                <div role="status" className="rounded-lg border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900">
                  {statusMsg}
                </div>
              )}

              <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                {invoice.lines.map((l, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span className="text-slate-600">{l.description}</span>
                    <span className="font-mono tabular-nums text-slate-900">{formatMoney(l.amountPaisa)}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold">
                  <span>Remaining Balance Due</span>
                  <span className="font-mono tabular-nums text-slate-900">{formatMoney(invoice.remainingAmountPaisa)}</span>
                </div>
              </div>

              {invoice.status === 'PAID' || invoice.remainingAmountPaisa <= 0 ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                  <p className="text-sm font-semibold text-emerald-900">This invoice is Paid in full.</p>
                  <p className="mt-1 text-xs text-emerald-800">
                    Sign in to download your official PDF receipts ({invoice.receipts.map((r) => r.receiptNumber).join(', ') || 'issued'}).
                  </p>
                  <Link href="/login" className="mt-3 inline-block text-xs font-semibold text-teal-800 underline">
                    Go to Tenant Portal for Receipt PDF
                  </Link>
                </div>
              ) : (
                <>
                  <div className="space-y-3 border-t border-slate-200 pt-4">
                    <h2 className="text-sm font-semibold text-slate-900">1. Pay Now</h2>
                    <div className="flex flex-wrap items-center gap-3">
                      <select
                        value={payMethod}
                        onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        <option value={PaymentMethod.BKASH}>bKash</option>
                        <option value={PaymentMethod.NAGAD}>Nagad</option>
                        <option value={PaymentMethod.ROCKET}>Rocket</option>
                        <option value={PaymentMethod.CARD}>Card</option>
                      </select>
                      <button
                        type="button"
                        onClick={handlePayNow}
                        className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                      >
                        Pay {formatMoney(invoice.remainingAmountPaisa)} Now
                      </button>
                    </div>
                  </div>

                  <form onSubmit={handleProposePtp} className="space-y-3 border-t border-slate-200 pt-4">
                    <h2 className="text-sm font-semibold text-slate-900">2. Propose a Payment Date (Promise-to-Pay)</h2>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="date"
                        required
                        value={ptpDate}
                        onChange={(e) => setPtpDate(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="number"
                        required
                        min={1}
                        value={ptpAmount}
                        onChange={(e) => setPtpAmount(e.target.value)}
                        placeholder="Amount (BDT)"
                        className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Propose Payment Date
                    </button>
                  </form>

                  <form onSubmit={handleReportProblem} className="space-y-3 border-t border-slate-200 pt-4">
                    <h2 className="text-sm font-semibold text-slate-900">3. Report a Payment Problem</h2>
                    <input
                      type="text"
                      value={issueRef}
                      onChange={(e) => setIssueRef(e.target.value)}
                      placeholder="Transaction ID (optional)"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <textarea
                      required
                      rows={2}
                      value={issueText}
                      onChange={(e) => setIssueText(e.target.value)}
                      placeholder="Describe the payment issue (e.g. bKash debited but balance not updated)"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-100"
                    >
                      Report Issue to Homeowner
                    </button>
                  </form>
                </>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
