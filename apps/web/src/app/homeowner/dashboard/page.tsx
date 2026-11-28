'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { Send } from 'lucide-react';
import { ApiClientError, getDhakaBillingPeriod } from '@bashabari/shared';
import { formatMoney, webApi } from '@/lib/api';
import { StatusText } from '@/components/StatusText';
import { AnimatedProgressBar, InteractiveCard } from '@/components/MotionPrimitives';

interface DashboardData {
  billingPeriod: string;
  summary: {
    invoiceCount: number;
    expectedTotalPaisa: number;
    confirmedForPeriodPaisa: number;
    outstandingBalancePaisa: number;
    collectedByPaymentDatePaisa: number;
    expectedRentPaisa: number;
    expectedServiceChargePaisa: number;
    openingArrearsPaisa: number;
    pendingProofsCount: number;
    pendingPtpCount: number;
  };
  overdueList: Array<{
    invoiceId: string;
    invoiceNumber: string;
    billingPeriod: string;
    homeId: string;
    propertyName: string;
    unitCode: string;
    tenantName: string;
    remainingAmountPaisa: number;
    dueAt: string;
    lastReminderAt: string | null;
    activePtpSummary: string | null;
  }>;
}

interface PropertyItem {
  id: string;
  name: string;
  units: Array<{ id: string; homeId: string; unitCode: string }>;
}

export default function HomeownerDashboardPage() {
  const [month, setMonth] = useState(getDhakaBillingPeriod());
  const [propertyId, setPropertyId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ month });
      if (propertyId) params.set('propertyId', propertyId);
      if (unitId) params.set('unitId', unitId);

      const [dash, propsRes] = await Promise.all([
        webApi.get<DashboardData>(`/homeowner/dashboard?${params.toString()}`),
        webApi.get<{ properties: PropertyItem[] }>('/homeowner/properties'),
      ]);
      setData(dash);
      setProperties(propsRes.properties);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Sign in as a Homeowner to load your dashboard.');
    } finally {
      setLoading(false);
    }
  }, [month, propertyId, unitId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleSendReminder(invoiceId: string) {
    setNotice(null);
    try {
      const res = await webApi.post<{ skipped: boolean; reminderPath?: string; deliveryStatus?: string }>(
        '/homeowner/reminders/send',
        { invoiceId, channel: 'WHATSAPP' },
      );
      if (res.skipped) {
        setNotice('Reminder skipped because invoice is already settled.');
      } else {
        setNotice(`Reminder dispatched (${res.deliveryStatus}). Action link: ${res.reminderPath}`);
        loadDashboard();
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to send reminder.');
    }
  }

  const selectedProp = properties.find((p) => p.id === propertyId);
  const collectionRatio =
    data && data.summary.expectedTotalPaisa > 0
      ? data.summary.confirmedForPeriodPaisa / data.summary.expectedTotalPaisa
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Homeowner Overview</h1>
          <p className="mt-1 text-sm text-slate-600">
            Expected rent, confirmed collections, outstanding balances, and overdue follow-up.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            aria-label="Billing Month"
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
          />
          <select
            value={propertyId}
            onChange={(e) => {
              setPropertyId(e.target.value);
              setUnitId('');
            }}
            aria-label="Filter by property"
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
          >
            <option value="">All Properties</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            value={unitId}
            onChange={(e) => setUnitId(e.target.value)}
            aria-label="Filter by unit"
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
          >
            <option value="">All Units</option>
            {(selectedProp ? selectedProp.units : properties.flatMap((p) => p.units)).map((u) => (
              <option key={u.id} value={u.id}>
                {u.homeId} ({u.unitCode})
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}{' '}
          <Link href="/login" className="font-semibold underline">
            Go to /login
          </Link>
        </div>
      )}

      {notice && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900"
        >
          {notice}
        </motion.div>
      )}

      {loading && !data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl border border-slate-200 bg-white p-5 opacity-70" />
          ))}
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <InteractiveCard delay={0} className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Expected ({data.billingPeriod})</p>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
                {formatMoney(data.summary.expectedTotalPaisa)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Rent {formatMoney(data.summary.expectedRentPaisa)} · Service {formatMoney(data.summary.expectedServiceChargePaisa)}
              </p>
            </InteractiveCard>

            <InteractiveCard delay={0.05} className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Confirmed for Invoice Month</p>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-700">
                {formatMoney(data.summary.confirmedForPeriodPaisa)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Cash collected in month: {formatMoney(data.summary.collectedByPaymentDatePaisa)}
              </p>
            </InteractiveCard>

            <InteractiveCard delay={0.1} className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Outstanding Balance</p>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-red-700">
                {formatMoney(data.summary.outstandingBalancePaisa)}
              </p>
              <p className="mt-1 text-xs text-slate-500">{data.summary.invoiceCount} invoices in period</p>
            </InteractiveCard>

            <InteractiveCard delay={0.15} className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Pending Decisions</p>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-700">
                {data.summary.pendingProofsCount + data.summary.pendingPtpCount}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                <Link href="/homeowner/payments" className="underline">
                  {data.summary.pendingProofsCount} proofs
                </Link>
                {' · '}
                <Link href="/homeowner/payment-plans" className="underline">
                  {data.summary.pendingPtpCount} payment plans
                </Link>
              </p>
            </InteractiveCard>
          </div>

          {/* Animated Monthly Collection Progress */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-900">
                Collection Progress ({data.billingPeriod})
              </span>
              <span className="font-mono font-medium tabular-nums text-slate-600">
                {Math.round(collectionRatio * 100)}% confirmed ({formatMoney(data.summary.confirmedForPeriodPaisa)} /{' '}
                {formatMoney(data.summary.expectedTotalPaisa)})
              </span>
            </div>
            <AnimatedProgressBar
              ratio={collectionRatio}
              label="Monthly rent collection progress"
              barClassName={collectionRatio >= 0.99 ? 'bg-emerald-600' : 'bg-teal-700'}
            />
          </div>

          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-4 sm:px-6">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Overdue Balances</h2>
                <p className="text-xs text-slate-500">Send verified SMS/WhatsApp reminders directly from the overdue queue.</p>
              </div>
              <Link href="/homeowner/invoices" className="text-xs font-medium text-teal-700 hover:underline">
                View all invoices
              </Link>
            </div>

            {data.overdueList.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">No overdue invoices for this filter.</div>
            ) : (
              <>
                {/* Mobile Card Queue (< md) */}
                <div className="divide-y divide-slate-100 md:hidden">
                  {data.overdueList.map((row) => (
                    <div key={row.invoiceId} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-mono text-xs text-slate-500">{row.homeId}</p>
                          <p className="font-semibold text-slate-900">{row.tenantName}</p>
                          <p className="font-mono text-xs text-slate-600">{row.invoiceNumber}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-base font-bold tabular-nums text-red-700">
                            {formatMoney(row.remainingAmountPaisa)}
                          </p>
                          <StatusText status="OVERDUE" label={`Due ${row.dueAt.slice(0, 10)}`} />
                        </div>
                      </div>
                      <p className="text-xs text-slate-500">
                        {row.activePtpSummary || 'No active plan'} ·{' '}
                        {row.lastReminderAt ? `Last reminded ${row.lastReminderAt.slice(0, 10)}` : 'Never reminded'}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleSendReminder(row.invoiceId)}
                        className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Send Reminder</span>
                      </button>
                    </div>
                  ))}
                </div>

                {/* Desktop & Tablet Table (md+) */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="px-6 py-3 font-medium">HomeID / Tenant</th>
                        <th className="px-4 py-3 font-medium">Invoice</th>
                        <th className="px-4 py-3 font-medium">Promise-to-Pay / Last Reminder</th>
                        <th className="px-4 py-3 text-right font-medium">Remaining Due</th>
                        <th className="px-6 py-3 text-right font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.overdueList.map((row) => (
                        <tr key={row.invoiceId} className="transition-colors hover:bg-slate-50">
                          <td className="px-6 py-3.5">
                            <p className="font-mono text-xs text-slate-500">{row.homeId}</p>
                            <p className="font-medium text-slate-900">{row.tenantName}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-mono text-xs text-slate-800">{row.invoiceNumber}</p>
                            <StatusText status="OVERDUE" label={`Due ${row.dueAt.slice(0, 10)}`} />
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-600">
                            <p>{row.activePtpSummary || 'No active plan'}</p>
                            <p className="text-slate-400">
                              {row.lastReminderAt ? `Last reminded ${row.lastReminderAt.slice(0, 10)}` : 'Never reminded'}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-red-700">
                            {formatMoney(row.remainingAmountPaisa)}
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleSendReminder(row.invoiceId)}
                              className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 active:scale-[0.98]"
                            >
                              <Send className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Send Reminder</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
