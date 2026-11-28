'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { AlertCircle } from 'lucide-react';
import { ApiClientError } from '@bashabari/shared';
import { formatMoney, webApi } from '@/lib/api';
import { StatusText } from '@/components/StatusText';
import { EASE_OUT_EXPO, InteractiveCard } from '@/components/MotionPrimitives';

interface TenantDashboardPayload {
  tenancy: {
    id: string;
    status: string;
    homeId: string;
    propertyName: string;
    unitCode: string;
    homeownerName: string;
    monthlyRentPaisa: number;
    fixedServiceChargePaisa: number;
    securityDepositPaisa: number;
    advanceRentPaisa: number;
    dueDay: number;
    preferredLanguage: 'EN' | 'BN';
    autopay: Array<{
      id: string;
      provider: string;
      status: string;
      authorizedMaxPaisa: number;
      scheduleDay: number;
      nextAttemptAt: string | null;
      lastFailureReason: string | null;
    }>;
  } | null;
  pendingInvoices: Array<{
    id: string;
    invoiceNumber: string;
    billingPeriod: string;
    status: string;
    remainingAmountPaisa: number;
    dueAt: string;
    activePtpSummary: string | null;
  }>;
  openMaintenanceCount: number;
}

export default function TenantDashboardPage() {
  const [data, setData] = useState<TenantDashboardPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    webApi
      .get<TenantDashboardPayload>('/tenant/dashboard')
      .then((res) => setData(res))
      .catch((err) => setError(err instanceof ApiClientError ? err.message : 'Sign in as a Tenant to load your portal.'));
  }, []);

  const exhaustedAutoPay = data?.tenancy?.autopay.find(
    (m) => m.status === 'EXHAUSTED' || m.status === 'CANCELLED' || m.status === 'REQUIRES_REAUTHORIZATION',
  );
  const retryingAutoPay = data?.tenancy?.autopay.find((m) => m.status === 'RETRYING');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tenant Overview</h1>
        <p className="mt-1 text-sm text-slate-600">
          Monthly rent, fixed all-inclusive service charge, deposit details, and pending invoices.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}{' '}
          <Link href="/login" className="font-semibold underline">
            Go to /login
          </Link>
        </div>
      )}

      {/* Failed Auto-Pay Recovery Notice */}
      {exhaustedAutoPay && data?.pendingInvoices[0] && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold text-red-900">
                Auto-Pay ({exhaustedAutoPay.provider.toUpperCase()}) {exhaustedAutoPay.status.toLowerCase()}
              </h2>
              <p className="mt-1 text-xs text-red-800">
                {exhaustedAutoPay.lastFailureReason || 'Automatic debit could not complete.'} Complete payment manually via Nagad, bKash, or submit a Promise-to-Pay proposal.
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
                <Link
                  href="/tenant/invoices"
                  className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800"
                >
                  Pay Manually (Nagad / bKash)
                </Link>
                <Link
                  href="/tenant/payment-plans"
                  className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-900 transition-colors hover:bg-red-50"
                >
                  Propose Promise-to-Pay
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {retryingAutoPay && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          Auto-Pay retry scheduled for {retryingAutoPay.nextAttemptAt?.slice(0, 16)}. Duplicate manual checkouts are paused until retry completes.
        </div>
      )}

      {data?.tenancy && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <InteractiveCard delay={0} className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="font-mono text-xs text-slate-500">{data.tenancy.homeId}</p>
              <p className="mt-1 font-semibold text-slate-900">
                {data.tenancy.propertyName} ({data.tenancy.unitCode})
              </p>
              <p className="mt-1 text-xs text-slate-500">Homeowner: {data.tenancy.homeownerName}</p>
            </InteractiveCard>

            <InteractiveCard delay={0.05} className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Monthly Rent + Fixed Service</p>
              <p className="mt-2 font-mono text-xl font-bold tabular-nums text-slate-900">
                {formatMoney(data.tenancy.monthlyRentPaisa + data.tenancy.fixedServiceChargePaisa)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Rent {formatMoney(data.tenancy.monthlyRentPaisa)} + Service {formatMoney(data.tenancy.fixedServiceChargePaisa)}
              </p>
            </InteractiveCard>

            <InteractiveCard delay={0.1} className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Security Deposit Held</p>
              <p className="mt-2 font-mono text-xl font-bold tabular-nums text-slate-900">
                {formatMoney(data.tenancy.securityDepositPaisa)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Advance credit: {formatMoney(data.tenancy.advanceRentPaisa)}
              </p>
            </InteractiveCard>

            <InteractiveCard delay={0.15} className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Due Day &amp; Maintenance</p>
              <p className="mt-2 font-mono text-xl font-bold tabular-nums text-slate-900">Day {data.tenancy.dueDay}</p>
              <p className="mt-1 text-xs text-slate-500">
                <Link href="/tenant/maintenance" className="underline">
                  {data.openMaintenanceCount} open maintenance ticket(s)
                </Link>
              </p>
            </InteractiveCard>
          </div>

          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4 sm:px-6">
              <h2 className="text-base font-semibold text-slate-900">Pending Invoices</h2>
              <Link href="/tenant/invoices" className="text-xs font-medium text-teal-700 hover:underline">
                View full history
              </Link>
            </div>
            {data.pendingInvoices.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">All invoices are paid up to date.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.pendingInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-col justify-between gap-4 px-4 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:px-6"
                  >
                    <div>
                      <p className="font-mono text-xs font-semibold text-slate-900">{inv.invoiceNumber}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Billing Month {inv.billingPeriod} · Due {inv.dueAt.slice(0, 10)}
                        {inv.activePtpSummary ? ` · Plan: ${inv.activePtpSummary}` : ''}
                      </p>
                      <StatusText status={inv.status} />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end sm:gap-4">
                      <span className="font-mono text-base font-bold tabular-nums text-slate-900">
                        {formatMoney(inv.remainingAmountPaisa)}
                      </span>
                      <Link
                        href="/tenant/invoices"
                        className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-teal-800 active:scale-[0.98]"
                      >
                        Pay / Manage
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
