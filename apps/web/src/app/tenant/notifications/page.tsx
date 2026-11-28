'use client';

import { useEffect, useState } from 'react';
import { ApiClientError } from '@bashabari/shared';
import { webApi } from '@/lib/api';
import { StatusText } from '@/components/StatusText';

interface NotificationRow {
  id: string;
  channel: string;
  language: string;
  templateKey: string;
  renderedBody: string;
  status: string;
  createdAt: string;
}

export default function TenantNotificationsPage() {
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    webApi
      .get<{ items: NotificationRow[] }>('/tenant/notifications')
      .then((res) => setItems(res.items))
      .catch((err) => setError(err instanceof ApiClientError ? err.message : 'Unable to load notifications.'));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Notifications &amp; Reminders</h1>
        <p className="mt-1 text-sm text-slate-600">Email, SMS, and WhatsApp notices in English and বাংলা.</p>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}

      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No notifications logged yet.
          </div>
        ) : (
          items.map((n) => (
            <div key={n.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs text-slate-500">
                  {n.channel} · {n.language} · {n.createdAt.slice(0, 16).replace('T', ' ')}
                </p>
                <StatusText status={n.status} />
              </div>
              <p className="mt-2 text-sm text-slate-800">{n.renderedBody}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
