'use client';

import { useEffect, useState } from 'react';
import { ApiClientError } from '@bashabari/shared';
import { formatMoney, webApi } from '@/lib/api';
import { StatusText } from '@/components/StatusText';

interface TenancyRow {
  id: string;
  homeId: string;
  unitCode: string;
  propertyName: string;
  status: string;
  monthlyRentPaisa: number;
  fixedServiceChargePaisa: number;
  securityDepositPaisa: number;
  openingArrearsPaisa: number;
  moveInDate: string;
  moveOutDate: string | null;
  tenant: { id: string; fullName: string; email: string | null; phoneNormalized: string | null } | null;
}

export default function HomeownerTenantsPage() {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'MOVED_OUT'>('ALL');
  const [tenancies, setTenancies] = useState<TenancyRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    webApi
      .get<{ tenancies: TenancyRow[] }>(`/homeowner/tenants?status=${statusFilter}`)
      .then((res) => setTenancies(res.tenancies))
      .catch((err) => setError(err instanceof ApiClientError ? err.message : 'Unable to load tenants.'));
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Current &amp; Former Tenants</h1>
          <p className="mt-1 text-sm text-slate-600">
            Distinct tenancy records per HomeID ensure outgoing and incoming tenants remain strictly isolated.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
          {(['ALL', 'ACTIVE', 'MOVED_OUT'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                statusFilter === s ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {s === 'ALL' ? 'All' : s === 'ACTIVE' ? 'Active' : 'Moved Out'}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-6 py-3 font-medium">HomeID / Unit</th>
              <th className="px-4 py-3 font-medium">Tenant</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Rent + Service</th>
              <th className="px-4 py-3 text-right font-medium">Deposit</th>
              <th className="px-6 py-3 font-medium">Dates</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tenancies.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50">
                <td className="px-6 py-3.5">
                  <p className="font-mono text-xs font-semibold text-teal-800">{t.homeId}</p>
                  <p className="text-xs text-slate-500">
                    {t.propertyName} · {t.unitCode}
                  </p>
                </td>
                <td className="px-4 py-3.5">
                  <p className="font-medium text-slate-900">{t.tenant?.fullName || 'Pending'}</p>
                  <p className="font-mono text-xs text-slate-500">{t.tenant?.phoneNormalized || ''}</p>
                </td>
                <td className="px-4 py-3.5">
                  <StatusText status={t.status} />
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                  {formatMoney(t.monthlyRentPaisa)} + {formatMoney(t.fixedServiceChargePaisa)}
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                  {formatMoney(t.securityDepositPaisa)}
                </td>
                <td className="px-6 py-3.5 font-mono text-xs text-slate-600">
                  {t.moveInDate} {t.moveOutDate ? `→ ${t.moveOutDate}` : '→ Present'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
