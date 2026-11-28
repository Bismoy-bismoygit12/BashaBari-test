'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { ApiClientError } from '@bashabari/shared';
import { formatMoney, webApi } from '@/lib/api';
import { StatusText } from '@/components/StatusText';

interface TenantAgreementGroup {
  id: string;
  homeId: string;
  propertyName: string;
  unitCode: string;
  status: string;
  securityDepositPaisa: number;
  advanceRentPaisa: number;
  agreements: Array<{
    id: string;
    version: number;
    title: string;
    termsSummary: string;
    effectiveFrom: string;
    expiresAt: string;
    scheduledIncreasePaisa: number | null;
    scheduledIncreaseDate: string | null;
    renewalStatus: string | null;
    renewalResponseNote: string | null;
  }>;
  settlement: {
    id: string;
    moveOutDate: string;
    netRefundToTenantPaisa: number;
    netPayableByTenantPaisa: number;
  } | null;
}

export default function TenantAgreementPage() {
  const [tenancies, setTenancies] = useState<TenantAgreementGroup[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await webApi.get<{ tenancies: TenantAgreementGroup[] }>('/tenant/agreements');
      setTenancies(res.tenancies);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load agreements.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function requestRenewal(agreementId: string) {
    setError(null);
    try {
      await webApi.post(`/tenant/agreements/${agreementId}/renewal-request`, {
        note: 'Tenant requested renewal.',
      });
      setNotice('Renewal request sent to homeowner.');
      load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to request renewal.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tenancy Agreement &amp; Deposit</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review security deposit, agreement versions, scheduled rent increases, and move-out settlement PDFs.
        </p>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {notice && <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">{notice}</div>}

      <div className="space-y-4">
        {tenancies.map((t) => (
          <div key={t.id} className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="font-mono text-xs text-slate-500">
                  {t.homeId} · {t.propertyName} ({t.unitCode})
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  Deposit Held: {formatMoney(t.securityDepositPaisa)} · Advance Credit: {formatMoney(t.advanceRentPaisa)}
                </p>
              </div>
              <StatusText status={t.status} />
            </div>

            {t.settlement && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">Final Move-Out Settlement ({t.settlement.moveOutDate})</p>
                  <p className="font-mono text-slate-700">
                    Refund: {formatMoney(t.settlement.netRefundToTenantPaisa)} · Payable: {formatMoney(t.settlement.netPayableByTenantPaisa)}
                  </p>
                </div>
                <a
                  href={`/api/v1/files/settlement/${t.id}/pdf`}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Settlement PDF</span>
                </a>
              </div>
            )}

            <div className="mt-4 space-y-3">
              {t.agreements.map((a) => (
                <div key={a.id} className="rounded-lg border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        v{a.version} — {a.title}
                      </p>
                      <p className="font-mono text-xs text-slate-500">
                        {a.effectiveFrom} → {a.expiresAt}
                        {a.scheduledIncreasePaisa ? ` · Scheduled increase +${formatMoney(a.scheduledIncreasePaisa)} on ${a.scheduledIncreaseDate}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {!a.renewalStatus && t.status === 'ACTIVE' && (
                        <button
                          type="button"
                          onClick={() => requestRenewal(a.id)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-800"
                        >
                          Request Renewal
                        </button>
                      )}
                      <a
                        href={`/api/v1/files/agreement/${a.id}/pdf`}
                        className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Agreement PDF</span>
                      </a>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">{a.termsSummary}</p>
                  {a.renewalStatus && <p className="mt-2 text-xs font-medium text-teal-800">Renewal Status: {a.renewalStatus}</p>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
