'use client';

import { useCallback, useEffect, useState } from 'react';
import { ApiClientError, MAINTENANCE_CATEGORY_LABELS, MaintenanceCategory, MaintenanceStatus } from '@bashabari/shared';
import { webApi } from '@/lib/api';
import { StatusText } from '@/components/StatusText';

interface MaintenanceRow {
  id: string;
  category: MaintenanceCategory;
  title: string;
  description: string;
  status: MaintenanceStatus;
  responseNote: string | null;
  homeId: string;
  propertyName: string;
  tenantName: string;
  createdAt: string;
}

export default function HomeownerMaintenancePage() {
  const [items, setItems] = useState<MaintenanceRow[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await webApi.get<{ items: MaintenanceRow[] }>('/homeowner/maintenance');
      setItems(res.items);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load maintenance requests.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStatus(id: string, status: MaintenanceStatus) {
    setError(null);
    try {
      await webApi.patch(`/homeowner/maintenance/${id}`, {
        status,
        responseNote: notes[id] || `Updated status to ${status}`,
      });
      setNotice(`Maintenance ticket updated to ${status}.`);
      load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to update ticket.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Maintenance Requests</h1>
        <p className="mt-1 text-sm text-slate-600">
          Track tenant requests across plumbing, bathroom fixtures, electricity, AC, and door locks.
        </p>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {notice && <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">{notice}</div>}

      <div className="space-y-4">
        {items.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No maintenance requests submitted yet.
          </div>
        ) : (
          items.map((m) => (
            <div key={m.id} className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs text-slate-500">
                    {m.homeId} · {m.propertyName} · {MAINTENANCE_CATEGORY_LABELS[m.category]?.en || m.category}
                  </p>
                  <h2 className="mt-1 text-base font-semibold text-slate-900">{m.title}</h2>
                  <p className="mt-1 text-sm text-slate-600">{m.description}</p>
                  <p className="mt-2 text-xs text-slate-500">Reported by {m.tenantName} on {m.createdAt.slice(0, 10)}</p>
                  {m.responseNote && <p className="mt-2 text-xs font-medium text-teal-800">Response: {m.responseNote}</p>}
                </div>
                <StatusText status={m.status} />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                <input
                  type="text"
                  value={notes[m.id] ?? ''}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [m.id]: e.target.value }))}
                  placeholder="Response note for tenant"
                  className="min-w-[240px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => updateStatus(m.id, MaintenanceStatus.IN_PROGRESS)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
                >
                  Mark In Progress
                </button>
                <button
                  type="button"
                  onClick={() => updateStatus(m.id, MaintenanceStatus.RESOLVED)}
                  className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Mark Resolved
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
