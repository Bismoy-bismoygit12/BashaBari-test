'use client';

import { useCallback, useEffect, useState } from 'react';
import { ApiClientError } from '@bashabari/shared';
import { webApi } from '@/lib/api';
import { StatusText } from '@/components/StatusText';

interface AdminUserRow {
  id: string;
  fullName: string;
  emailMasked: string;
  phoneMasked: string;
  role: 'HOMEOWNER' | 'TENANT';
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
  suspendedReason: string | null;
  createdAt: string;
}

interface AdminUserDetail {
  id: string;
  fullName: string;
  emailMasked: string;
  phoneMasked: string;
  role: string;
  status: string;
  suspendedReason: string | null;
  properties: Array<{ id: string; name: string; area: string; units: Array<{ homeId: string; unitCode: string; tenanciesCount: number }> }>;
  tenancies: Array<{ id: string; homeId: string; propertyName: string; unitCode: string; homeownerName: string; status: string; moveInDate: string; moveOutDate: string | null }>;
}

export default function AdminUsersPage() {
  const [role, setRole] = useState<'ALL' | 'HOMEOWNER' | 'TENANT'>('ALL');
  const [status, setStatus] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED'>('ALL');
  const [q, setQ] = useState('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'fullName'>('createdAt');
  const [items, setItems] = useState<AdminUserRow[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(
    async (cursor?: string | null) => {
      try {
        const params = new URLSearchParams({ role, status, sortBy, limit: '25' });
        if (q.trim()) params.set('q', q.trim());
        if (cursor) params.set('cursor', cursor);
        const res = await webApi.get<{ items: AdminUserRow[]; nextCursor: string | null }>(`/admin/users?${params.toString()}`);
        setItems((prev) => (cursor ? [...prev, ...res.items] : res.items));
        setNextCursor(res.nextCursor);
      } catch (err) {
        setError(err instanceof ApiClientError ? err.message : 'Unable to load users.');
      }
    },
    [role, status, sortBy, q],
  );

  useEffect(() => {
    const timer = setTimeout(() => load(null), 150);
    return () => clearTimeout(timer);
  }, [load]);

  async function inspectUser(userId: string) {
    setError(null);
    try {
      const res = await webApi.get<{ user: AdminUserDetail }>(`/admin/users/${userId}`);
      setDetail(res.user);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load user details.');
    }
  }

  async function toggleStatus(userId: string, action: 'suspend' | 'reactivate') {
    if (reason.trim().length < 5) {
      setError('Enter a reason of at least 5 characters.');
      return;
    }
    setError(null);
    try {
      await webApi.post(`/admin/users/${userId}/${action}`, { reason });
      setNotice(
        action === 'suspend'
          ? 'Account suspended, active sessions immediately revoked, and audit log recorded.'
          : 'Account reactivated and audit log recorded.',
      );
      setReason('');
      load(null);
      inspectUser(userId);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Action failed.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">User Management</h1>
        <p className="mt-1 text-sm text-slate-600">
          Search by name prefix, email, Bangladesh phone, or HomeID. Sensitive identifiers remain masked in lists.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
          {(['ALL', 'HOMEOWNER', 'TENANT'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                role === r ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {r === 'ALL' ? 'All Users' : r === 'HOMEOWNER' ? 'Homeowners' : 'Tenants'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Name, email, phone, or BD-..."
            className="w-60 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'ALL' | 'ACTIVE' | 'SUSPENDED')}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'createdAt' | 'fullName')}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="createdAt">Newest</option>
            <option value="fullName">Name A–Z</option>
          </select>
        </div>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {notice && <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">{notice}</div>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white lg:col-span-7">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <p className="font-medium text-slate-900">{u.fullName}</p>
                    <p className="font-mono text-xs text-slate-500">
                      {u.emailMasked} · {u.phoneMasked}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs">{u.role}</td>
                  <td className="px-4 py-3">
                    <StatusText status={u.status} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => inspectUser(u.id)}
                      className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {nextCursor && (
            <div className="border-t border-slate-100 p-4">
              <button
                type="button"
                onClick={() => load(nextCursor)}
                className="text-xs font-medium text-teal-700 hover:underline"
              >
                Load more users
              </button>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          {!detail ? (
            <p className="text-sm text-slate-500">Select a user to view properties, HomeID tenancies, and moderation controls.</p>
          ) : (
            <div className="space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-semibold text-slate-900">{detail.fullName}</h2>
                <p className="font-mono text-xs text-slate-500">
                  {detail.role} · {detail.emailMasked} · {detail.phoneMasked}
                </p>
                <div className="mt-2">
                  <StatusText status={detail.status} />
                </div>
                {detail.suspendedReason && <p className="mt-1 text-xs text-red-700">Reason: {detail.suspendedReason}</p>}
              </div>

              {detail.properties.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-700">Properties &amp; HomeIDs</p>
                  <div className="mt-2 space-y-2 text-xs">
                    {detail.properties.map((p) => (
                      <div key={p.id} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                        <p className="font-medium">{p.name} ({p.area})</p>
                        <p className="font-mono text-slate-500">
                          {p.units.map((u) => `${u.homeId} (${u.unitCode})`).join(', ')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {detail.tenancies.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-700">Tenancy Links</p>
                  <div className="mt-2 space-y-2 text-xs">
                    {detail.tenancies.map((t) => (
                      <div key={t.id} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                        <p className="font-mono font-semibold">{t.homeId}</p>
                        <p>
                          {t.propertyName} ({t.unitCode}) · Homeowner: {t.homeownerName}
                        </p>
                        <p className="text-slate-500">
                          {t.status} · {t.moveInDate} {t.moveOutDate ? `→ ${t.moveOutDate}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2 border-t border-slate-100 pt-4">
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Required audit reason (min 5 chars)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                {detail.status === 'ACTIVE' ? (
                  <button
                    type="button"
                    onClick={() => toggleStatus(detail.id, 'suspend')}
                    className="w-full rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
                  >
                    Suspend Account &amp; Revoke Sessions
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleStatus(detail.id, 'reactivate')}
                    className="w-full rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    Reactivate Account
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
