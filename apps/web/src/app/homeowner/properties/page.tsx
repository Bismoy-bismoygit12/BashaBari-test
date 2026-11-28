'use client';

import { useCallback, useEffect, useState } from 'react';
import { ApiClientError } from '@bashabari/shared';
import { formatMoney, webApi } from '@/lib/api';

interface PropertyItem {
  id: string;
  name: string;
  addressLine: string;
  area: string;
  city: string;
  units: Array<{
    id: string;
    homeId: string;
    unitCode: string;
    floorLabel: string | null;
    defaultRentPaisa: number;
    defaultServicePaisa: number;
    activeTenancy: {
      id: string;
      status: string;
      tenant: { fullName: string; phoneNormalized: string | null } | null;
    } | null;
    pendingInvite: {
      id: string;
      inviteeName: string;
      inviteePhone: string;
      expiresAt: string;
    } | null;
  }>;
}

export default function HomeownerPropertiesPage() {
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Create Property state
  const [propName, setPropName] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [area, setArea] = useState('Gulshan');

  // Create Unit state
  const [unitPropertyId, setUnitPropertyId] = useState('');
  const [unitCode, setUnitCode] = useState('');
  const [defaultRentBdt, setDefaultRentBdt] = useState('15000');
  const [defaultServiceBdt, setDefaultServiceBdt] = useState('3000');

  // Invite Tenant state
  const [inviteUnitId, setInviteUnitId] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [invitePhone, setInvitePhone] = useState('');
  const [inviteRentBdt, setInviteRentBdt] = useState('15000');
  const [inviteServiceBdt, setInviteServiceBdt] = useState('3000');
  const [inviteDepositBdt, setInviteDepositBdt] = useState('30000');
  const [inviteArrearsBdt, setInviteArrearsBdt] = useState('0');
  const [inviteMoveIn, setInviteMoveIn] = useState(new Date().toISOString().slice(0, 10));

  // Excel import state
  const [importPropId, setImportPropId] = useState('');
  const [importPreview, setImportPreview] = useState<{
    batchId: string;
    totalRows: number;
    validRows: number;
    invalidRows: number;
    rows: Array<{ rowNumber: number; isValid: boolean; errorMessage: string | null; payloadJson: Record<string, unknown> }>;
  } | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await webApi.get<{ properties: PropertyItem[] }>('/homeowner/properties');
      setProperties(res.properties);
      if (res.properties[0] && !unitPropertyId) {
        setUnitPropertyId(res.properties[0].id);
        setImportPropId(res.properties[0].id);
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load properties.');
    }
  }, [unitPropertyId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreateProperty(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await webApi.post('/homeowner/properties', { name: propName, addressLine, area, city: 'Dhaka' });
      setPropName('');
      setAddressLine('');
      setNotice('Property created.');
      load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to create property.');
    }
  }

  async function handleCreateUnit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const res = await webApi.post<{ unit: { homeId: string } }>('/homeowner/units', {
        propertyId: unitPropertyId,
        unitCode,
        defaultRentBdt: Number(defaultRentBdt),
        defaultServiceChargeBdt: Number(defaultServiceBdt),
      });
      setUnitCode('');
      setNotice(`Unit created with permanent HomeID: ${res.unit.homeId}`);
      load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to create unit.');
    }
  }

  async function handleIssueInvite(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const res = await webApi.post<{ invitePath: string; devOtpCode?: string; homeId: string }>(
        '/homeowner/invitations',
        {
          unitId: inviteUnitId,
          tenantName: inviteName,
          tenantPhone: invitePhone,
          monthlyRentBdt: Number(inviteRentBdt),
          fixedServiceChargeBdt: Number(inviteServiceBdt),
          securityDepositBdt: Number(inviteDepositBdt),
          openingArrearsBdt: Number(inviteArrearsBdt),
          moveInDate: inviteMoveIn,
          dueDay: 10,
          language: 'EN',
        },
      );
      setNotice(
        `Invitation issued for ${res.homeId}. Link: ${res.invitePath}${res.devOtpCode ? ` (Dev OTP: ${res.devOtpCode})` : ''}`,
      );
      setInviteUnitId('');
      setInviteName('');
      setInvitePhone('');
      load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to issue invite.');
    }
  }

  async function handleInviteAction(invitationId: string, action: 'revoke' | 'reissue') {
    setError(null);
    try {
      const res = await webApi.post<{ invitePath?: string; devOtpCode?: string }>(
        `/homeowner/invitations/${invitationId}/${action}`,
      );
      setNotice(
        action === 'reissue'
          ? `Invitation reissued: ${res.invitePath}${res.devOtpCode ? ` (Dev OTP: ${res.devOtpCode})` : ''}`
          : 'Invitation revoked.',
      );
      load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Invitation update failed.');
    }
  }

  async function handleExcelFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !importPropId) return;
    setError(null);
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    const fileBase64 = btoa(binary);
    try {
      const res = await webApi.post<typeof importPreview>('/homeowner/import/preview', {
        propertyId: importPropId,
        fileName: file.name,
        fileBase64,
      });
      setImportPreview(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Excel preview failed.');
    }
  }

  async function handleCommitImport() {
    if (!importPreview) return;
    setError(null);
    try {
      const res = await webApi.post<{ importedCount: number }>(`/homeowner/import/${importPreview.batchId}/commit`);
      setNotice(`Committed ${res.importedCount} valid units & tenant invitations from Excel import.`);
      setImportPreview(null);
      load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Import commit failed.');
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Properties, Units &amp; Permanent HomeIDs</h1>
        <p className="mt-1 text-sm text-slate-600">
          Each rentable unit carries one permanent HomeID across tenant turnover. Invite tenants via OTP contact verification or bulk Excel import.
        </p>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {notice && <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">{notice}</div>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={handleCreateProperty} className="space-y-3 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">Add Property</h2>
          <input
            type="text"
            required
            value={propName}
            onChange={(e) => setPropName(e.target.value)}
            placeholder="Property Name (e.g. Banani Heights)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              placeholder="House & Road"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="Area (e.g. Banani)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
            Save Property
          </button>
        </form>

        <form onSubmit={handleCreateUnit} className="space-y-3 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">Add Rentable Unit (Assigns HomeID)</h2>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={unitPropertyId}
              onChange={(e) => setUnitPropertyId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={unitCode}
              onChange={(e) => setUnitCode(e.target.value)}
              placeholder="Unit Code (e.g. 6B)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              required
              value={defaultRentBdt}
              onChange={(e) => setDefaultRentBdt(e.target.value)}
              placeholder="Monthly Rent (BDT)"
              className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
            <input
              type="number"
              required
              value={defaultServiceBdt}
              onChange={(e) => setDefaultServiceBdt(e.target.value)}
              placeholder="Fixed Service Charge (BDT)"
              className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
          </div>
          <button type="submit" className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white">
            Create Unit &amp; Generate HomeID
          </button>
        </form>
      </div>

      {/* Properties & Units List */}
      <div className="space-y-4">
        {properties.map((p) => (
          <div key={p.id} className="rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-slate-900">{p.name}</h3>
              <p className="text-xs text-slate-500">
                {p.addressLine} · {p.area}, {p.city}
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {p.units.map((u) => (
                <div key={u.id} className="flex flex-col justify-between gap-4 px-6 py-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-mono text-xs font-semibold text-teal-800">{u.homeId}</p>
                    <p className="text-sm font-medium text-slate-900">
                      Unit {u.unitCode} · Rent {formatMoney(u.defaultRentPaisa)} + Fixed Service {formatMoney(u.defaultServicePaisa)}
                    </p>
                    {u.activeTenancy ? (
                      <p className="mt-1 text-xs text-emerald-700">
                        Occupied by {u.activeTenancy.tenant?.fullName || 'Tenant'} ({u.activeTenancy.tenant?.phoneNormalized})
                      </p>
                    ) : u.pendingInvite ? (
                      <p className="mt-1 text-xs text-amber-700">
                        Pending invite for {u.pendingInvite.inviteeName} ({u.pendingInvite.inviteePhone})
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-slate-500">Vacant · Ready to invite tenant</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!u.activeTenancy && (
                      <button
                        type="button"
                        onClick={() => {
                          setInviteUnitId(u.id);
                          setInviteRentBdt(String(u.defaultRentPaisa / 100));
                          setInviteServiceBdt(String(u.defaultServicePaisa / 100));
                        }}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                      >
                        Invite Tenant
                      </button>
                    )}
                    {u.pendingInvite && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleInviteAction(u.pendingInvite!.id, 'reissue')}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                        >
                          Reissue Invite
                        </button>
                        <button
                          type="button"
                          onClick={() => handleInviteAction(u.pendingInvite!.id, 'revoke')}
                          className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-800"
                        >
                          Revoke
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Invite Tenant Form */}
      {inviteUnitId && (
        <form onSubmit={handleIssueInvite} className="space-y-4 rounded-xl border border-teal-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Issue Single-Use Tenant Invitation</h2>
            <button type="button" onClick={() => setInviteUnitId('')} className="text-xs text-slate-500">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="Tenant Full Name"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="tel"
              required
              value={invitePhone}
              onChange={(e) => setInvitePhone(e.target.value)}
              placeholder="017XXXXXXXX"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="date"
              required
              value={inviteMoveIn}
              onChange={(e) => setInviteMoveIn(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <input
              type="number"
              required
              value={inviteRentBdt}
              onChange={(e) => setInviteRentBdt(e.target.value)}
              placeholder="Monthly Rent"
              className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
            <input
              type="number"
              required
              value={inviteServiceBdt}
              onChange={(e) => setInviteServiceBdt(e.target.value)}
              placeholder="Service Charge"
              className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
            <input
              type="number"
              required
              value={inviteDepositBdt}
              onChange={(e) => setInviteDepositBdt(e.target.value)}
              placeholder="Deposit (BDT)"
              className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
            <input
              type="number"
              required
              value={inviteArrearsBdt}
              onChange={(e) => setInviteArrearsBdt(e.target.value)}
              placeholder="Opening Arrears"
              className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
          </div>
          <button type="submit" className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white">
            Generate OTP Invite Link
          </button>
        </form>
      )}

      {/* Excel Import Section */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">Excel / CSV Bulk Tenant Import</h2>
        <p className="mt-1 text-xs text-slate-600">
          Columns supported: <span className="font-mono">unitCode, tenantName, tenantPhone, monthlyRentBdt, fixedServiceChargeBdt, openingArrearsBdt</span>. Preview validates rows and catches duplicates before committing.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <select
            value={importPropId}
            onChange={(e) => setImportPropId(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <input type="file" accept=".xlsx,.xls,.csv" onChange={handleExcelFile} className="text-xs text-slate-700" />
        </div>

        {importPreview && (
          <div className="mt-5 space-y-3 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-700">
                Total: {importPreview.totalRows} · Valid: {importPreview.validRows} · Invalid: {importPreview.invalidRows}
              </p>
              <button
                type="button"
                onClick={handleCommitImport}
                disabled={importPreview.validRows === 0}
                className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                Commit {importPreview.validRows} Valid Rows
              </button>
            </div>
            <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 text-xs">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Unit / Tenant</th>
                    <th className="px-3 py-2">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {importPreview.rows.map((r) => (
                    <tr key={r.rowNumber}>
                      <td className="px-3 py-2 font-mono">{r.rowNumber}</td>
                      <td className="px-3 py-2">
                        {String(r.payloadJson.unitCode)} · {String(r.payloadJson.tenantName)} ({String(r.payloadJson.tenantPhone)})
                      </td>
                      <td className="px-3 py-2">
                        {r.isValid ? (
                          <span className="text-emerald-700">Valid</span>
                        ) : (
                          <span className="text-red-700">{r.errorMessage}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
