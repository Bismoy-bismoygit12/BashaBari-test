'use client';

import { useCallback, useEffect, useState } from 'react';
import { ApiClientError, MAINTENANCE_CATEGORY_LABELS, MaintenanceCategory } from '@bashabari/shared';
import { webApi } from '@/lib/api';
import { StatusText } from '@/components/StatusText';

interface MaintenanceItem {
  id: string;
  category: MaintenanceCategory;
  title: string;
  description: string;
  status: string;
  responseNote: string | null;
  createdAt: string;
}

export default function TenantMaintenancePage() {
  const [items, setItems] = useState<MaintenanceItem[]>([]);
  const [category, setCategory] = useState<MaintenanceCategory>(MaintenanceCategory.PLUMBING_WATER);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await webApi.get<{ items: MaintenanceItem[] }>('/tenant/maintenance');
      setItems(res.items);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load maintenance requests.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await webApi.post('/tenant/maintenance', { category, title, description });
      setTitle('');
      setDescription('');
      setNotice('Maintenance request submitted.');
      load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Submission failed.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Maintenance Requests</h1>
        <p className="mt-1 text-sm text-slate-600">
          Report plumbing, bathroom fixtures, electrical, air conditioning, or door lock issues.
        </p>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {notice && <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">{notice}</div>}

      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">New Maintenance Request</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as MaintenanceCategory)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {Object.entries(MAINTENANCE_CATEGORY_LABELS).map(([k, labels]) => (
              <option key={k} value={k}>
                {labels.en} ({labels.bn})
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Brief title"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <textarea
          required
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the issue and location inside the unit..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <button type="submit" className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white">
          Submit Request
        </button>
      </form>

      <div className="space-y-3">
        {items.map((m) => (
          <div key={m.id} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">
                  {MAINTENANCE_CATEGORY_LABELS[m.category]?.en || m.category} · {m.createdAt.slice(0, 10)}
                </p>
                <h3 className="mt-1 font-semibold text-slate-900">{m.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{m.description}</p>
                {m.responseNote && <p className="mt-2 text-xs font-medium text-teal-800">Homeowner update: {m.responseNote}</p>}
              </div>
              <StatusText status={m.status} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
