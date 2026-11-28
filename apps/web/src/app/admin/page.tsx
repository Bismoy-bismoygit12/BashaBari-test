'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ApiClientError } from '@bashabari/shared';
import { webApi } from '@/lib/api';
import { InteractiveCard } from '@/components/MotionPrimitives';

interface AdminSummary {
  homeownerCount: number;
  tenantCount: number;
  activeUsersCount: number;
  suspendedUsersCount: number;
  activeTenanciesCount: number;
  failedPaymentsCount: number;
  failedRemindersCount: number;
  failedJobsCount: number;
}

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    webApi
      .get<{ summary: AdminSummary }>('/admin/dashboard')
      .then((res) => setSummary(res.summary))
      .catch((err) => setError(err instanceof ApiClientError ? err.message : 'Sign in at /admin/login to access the console.'));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Platform Administration</h1>
        <p className="mt-1 text-sm text-slate-600">
          Account oversight, active tenancies, operational payment/notification failures, and database-backed CMS.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}{' '}
          <Link href="/admin/login" className="font-semibold underline">
            Go to /admin/login
          </Link>
        </div>
      )}

      {summary && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <InteractiveCard delay={0}>
              <Link href="/admin/users?role=HOMEOWNER" className="block rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-teal-700">
                <p className="text-xs text-slate-500">Total Homeowners</p>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">{summary.homeownerCount}</p>
              </Link>
            </InteractiveCard>
            <InteractiveCard delay={0.05}>
              <Link href="/admin/users?role=TENANT" className="block rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-teal-700">
                <p className="text-xs text-slate-500">Total Tenants</p>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">{summary.tenantCount}</p>
              </Link>
            </InteractiveCard>
            <InteractiveCard delay={0.1}>
              <Link href="/admin/users?status=ACTIVE" className="block rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-teal-700">
                <p className="text-xs text-slate-500">Active / Suspended Accounts</p>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
                  {summary.activeUsersCount} / <span className="text-red-700">{summary.suspendedUsersCount}</span>
                </p>
              </Link>
            </InteractiveCard>
            <InteractiveCard delay={0.15} className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Active Tenancies</p>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-teal-800">{summary.activeTenanciesCount}</p>
            </InteractiveCard>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <InteractiveCard delay={0.18}>
              <Link href="/admin/audit" className="block rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-teal-700">
                <p className="text-xs text-slate-500">Payment Failures / Reconcile</p>
                <p className="mt-2 font-mono text-xl font-bold tabular-nums text-red-700">{summary.failedPaymentsCount}</p>
              </Link>
            </InteractiveCard>
            <InteractiveCard delay={0.22}>
              <Link href="/admin/audit" className="block rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-teal-700">
                <p className="text-xs text-slate-500">Notification Failures</p>
                <p className="mt-2 font-mono text-xl font-bold tabular-nums text-amber-700">{summary.failedRemindersCount}</p>
              </Link>
            </InteractiveCard>
            <InteractiveCard delay={0.26}>
              <Link href="/admin/audit" className="block rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-teal-700">
                <p className="text-xs text-slate-500">Failed Worker Jobs</p>
                <p className="mt-2 font-mono text-xl font-bold tabular-nums text-red-700">{summary.failedJobsCount}</p>
              </Link>
            </InteractiveCard>
          </div>
        </>
      )}
    </div>
  );
}
