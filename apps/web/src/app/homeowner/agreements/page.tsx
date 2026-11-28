'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { ApiClientError } from '@bashabari/shared';
import { formatMoney, webApi } from '@/lib/api';
import { StatusText } from '@/components/StatusText';

interface TenancyAgreementRow {
  id: string;
  homeId: string;
  propertyName: string;
  unitCode: string;
  tenantName: string;
  status: string;
  securityDepositPaisa: number;
  advanceRentPaisa: number;
  agreements: Array<{
    id: string;
    version: number;
    title: string;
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

export default function HomeownerAgreementsPage() {
  const [tenancies, setTenancies] = useState<TenancyAgreementRow[]>([]);
  const [selectedTenancyId, setSelectedTenancyId] = useState('');
  const [title, setTitle] = useState('Residential Tenancy Agreement');
  const [termsSummary, setTermsSummary] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
  const [expiresAt, setExpiresAt] = useState('2027-12-31');
  const [scheduledIncreaseBdt, setScheduledIncreaseBdt] = useState('');
  const [scheduledIncreaseDate, setScheduledIncreaseDate] = useState('');

  const [settleTenancyId, setSettleTenancyId] = useState('');
  const [moveOutDate, setMoveOutDate] = useState(new Date().toISOString().slice(0, 10));
  const [adjustmentBdt, setAdjustmentBdt] = useState('0');
  const [adjustmentReason, setAdjustmentReason] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await webApi.get<{ tenancies: TenancyAgreementRow[] }>('/homeowner/agreements');
      setTenancies(res.tenancies);
      if (res.tenancies[0] && !selectedTenancyId) {
        setSelectedTenancyId(res.tenancies[0].id);
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load agreements.');
    }
  }, [selectedTenancyId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreateAgreement(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await webApi.post('/homeowner/agreements', {
        tenancyId: selectedTenancyId,
        title,
        termsSummary,
        effectiveFrom,
        expiresAt,
        scheduledIncreaseBdt: scheduledIncreaseBdt ? Number(scheduledIncreaseBdt) : undefined,
        scheduledIncreaseDate: scheduledIncreaseDate || undefined,
        noticePeriodDays: 30,
      });
      setTermsSummary('');
      setNotice('New agreement version saved.');
      load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to create agreement.');
    }
  }

  async function handleRenewal(agreementId: string, decision: 'APPROVED' | 'DECLINED') {
    setError(null);
    try {
      await webApi.post(`/homeowner/agreements/${agreementId}/renewal-response`, { decision });
      setNotice(`Renewal request marked ${decision}.`);
      load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to respond.');
    }
  }

  async function handleFinalizeSettlement(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await webApi.post('/homeowner/settlements/finalize', {
        tenancyId: settleTenancyId,
        moveOutDate,
        adjustmentBdt: Number(adjustmentBdt),
        adjustmentReason,
      });
      setSettleTenancyId('');
      setNotice('Move-out settlement finalized, tenancy closed, and Auto-Pay safely terminated.');
      load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to finalize settlement.');
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Agreements &amp; Move-Out Settlement</h1>
        <p className="mt-1 text-sm text-slate-600">
          Preserve agreement versions, track security deposits and scheduled rent increases, and issue final move-out settlement PDFs.
        </p>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {notice && <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">{notice}</div>}

      <form onSubmit={handleCreateAgreement} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">Create / Version Digital Agreement</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            value={selectedTenancyId}
            onChange={(e) => setSelectedTenancyId(e.target.value)}
            required
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {tenancies.map((t) => (
              <option key={t.id} value={t.id}>
                {t.homeId} · {t.tenantName}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Agreement Title"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <input type="date" required value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input type="date" required value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input
            type="number"
            value={scheduledIncreaseBdt}
            onChange={(e) => setScheduledIncreaseBdt(e.target.value)}
            placeholder="Scheduled Increase (BDT)"
            className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
          />
          <input
            type="date"
            value={scheduledIncreaseDate}
            onChange={(e) => setScheduledIncreaseDate(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <textarea
          required
          rows={3}
          value={termsSummary}
          onChange={(e) => setTermsSummary(e.target.value)}
          placeholder="Agreement terms (rent, fixed all-inclusive utility service charge, deposit, notice period)..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <button type="submit" className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white">
          Publish Agreement Version
        </button>
      </form>

      <div className="space-y-4">
        {tenancies.map((t) => (
          <div key={t.id} className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="font-mono text-xs text-slate-500">
                  {t.homeId} · {t.propertyName} ({t.unitCode})
                </p>
                <h3 className="mt-1 text-base font-semibold text-slate-900">
                  {t.tenantName} · Deposit Held: {formatMoney(t.securityDepositPaisa)}
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <StatusText status={t.status} />
                {t.status === 'ACTIVE' && (
                  <button
                    type="button"
                    onClick={() => setSettleTenancyId(t.id)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Finalize Move-Out Settlement
                  </button>
                )}
                {t.settlement && (
                  <a
                    href={`/api/v1/files/settlement/${t.id}/pdf`}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Settlement PDF</span>
                  </a>
                )}
              </div>
            </div>

            {t.settlement && (
              <p className="mt-3 font-mono text-xs text-slate-700">
                Settled {t.settlement.moveOutDate} · Refund to Tenant: {formatMoney(t.settlement.netRefundToTenantPaisa)} · Payable by Tenant: {formatMoney(t.settlement.netPayableByTenantPaisa)}
              </p>
            )}

            <div className="mt-4 space-y-2">
              {t.agreements.map((a) => (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 px-4 py-3 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">
                      v{a.version} — {a.title}
                    </p>
                    <p className="font-mono text-slate-500">
                      {a.effectiveFrom} → {a.expiresAt}
                      {a.scheduledIncreasePaisa ? ` · Increase +${formatMoney(a.scheduledIncreasePaisa)} on ${a.scheduledIncreaseDate}` : ''}
                    </p>
                    {a.renewalStatus && <p className="mt-1 text-teal-800">Renewal: {a.renewalStatus}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    {a.renewalStatus === 'REQUESTED' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleRenewal(a.id, 'APPROVED')}
                          className="rounded-md bg-teal-700 px-2.5 py-1 font-semibold text-white"
                        >
                          Approve Renewal
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRenewal(a.id, 'DECLINED')}
                          className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 font-semibold text-red-800"
                        >
                          Decline
                        </button>
                      </>
                    )}
                    <a
                      href={`/api/v1/files/agreement/${a.id}/pdf`}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>PDF</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {settleTenancyId && (
        <form onSubmit={handleFinalizeSettlement} className="space-y-4 rounded-xl border border-amber-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">Finalize Move-Out Settlement</h2>
          <p className="text-xs text-slate-600">
            Closing the tenancy ends future monthly billing, cancels active Auto-Pay mandates, and produces an itemized settlement PDF.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input type="date" required value={moveOutDate} onChange={(e) => setMoveOutDate(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input
              type="number"
              value={adjustmentBdt}
              onChange={(e) => setAdjustmentBdt(e.target.value)}
              placeholder="Adjustment (BDT)"
              className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
            <input
              type="text"
              value={adjustmentReason}
              onChange={(e) => setAdjustmentReason(e.target.value)}
              placeholder="Adjustment reason (optional)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
              Finalize Settlement &amp; Close Tenancy
            </button>
            <button type="button" onClick={() => setSettleTenancyId('')} className="px-3 py-2 text-xs text-slate-600">
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
