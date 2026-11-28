'use client';

import { useEffect, useState } from 'react';
import { ApiClientError } from '@bashabari/shared';
import { webApi } from '@/lib/api';

export default function TenantSettingsPage() {
  const [language, setLanguage] = useState<'EN' | 'BN'>('EN');
  const [maxBdt, setMaxBdt] = useState('25000');
  const [scheduleDay, setScheduleDay] = useState('10');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    webApi
      .get<{ user: { language: 'EN' | 'BN' } }>('/auth/me')
      .then((res) => setLanguage(res.user.language))
      .catch(() => {});
  }, []);

  async function saveLanguage(nextLang: 'EN' | 'BN') {
    setError(null);
    try {
      await webApi.patch('/tenant/settings', { language: nextLang });
      setLanguage(nextLang);
      setNotice(`Notification language updated to ${nextLang === 'BN' ? 'বাংলা (BN)' : 'English (EN)'}.`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save settings.');
    }
  }

  async function enableBkashAutoPay(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await webApi.post('/tenant/autopay/consent', {
        provider: 'bkash',
        authorizedMaxBdt: Number(maxBdt),
        scheduleDay: Number(scheduleDay),
      });
      setNotice('bKash Auto-Pay consent authorized.');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to enable Auto-Pay.');
    }
  }

  async function cancelBkashAutoPay() {
    setError(null);
    try {
      await webApi.post('/tenant/autopay/cancel', { provider: 'bkash' });
      setNotice('bKash Auto-Pay cancelled.');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to cancel Auto-Pay.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tenant Settings &amp; Auto-Pay</h1>
        <p className="mt-1 text-sm text-slate-600">Manage notification language and provider-authorized Auto-Pay consent.</p>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {notice && <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">{notice}</div>}

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">Preferred Language</h2>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => saveLanguage('EN')}
            className={`rounded-lg border px-4 py-2 text-xs font-semibold ${
              language === 'EN' ? 'border-teal-700 bg-teal-50 text-teal-900' : 'border-slate-300 bg-white text-slate-700'
            }`}
          >
            English (EN)
          </button>
          <button
            type="button"
            onClick={() => saveLanguage('BN')}
            className={`rounded-lg border px-4 py-2 text-xs font-semibold ${
              language === 'BN' ? 'border-teal-700 bg-teal-50 text-teal-900' : 'border-slate-300 bg-white text-slate-700'
            }`}
          >
            বাংলা (BN)
          </button>
        </div>
      </div>

      <form onSubmit={enableBkashAutoPay} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">bKash Recurring Auto-Pay Consent</h2>
        <p className="text-xs text-slate-600">
          Nagad Auto-Pay remains disabled until merchant recurring onboarding is confirmed. Rent/service charge changes require renewed Auto-Pay authorization.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs text-slate-600">Authorized Maximum (BDT)</label>
            <input
              type="number"
              required
              value={maxBdt}
              onChange={(e) => setMaxBdt(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600">Monthly Debit Day (1–28)</label>
            <input
              type="number"
              required
              min={1}
              max={28}
              value={scheduleDay}
              onChange={(e) => setScheduleDay(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white">
            Authorize bKash Auto-Pay
          </button>
          <button
            type="button"
            onClick={cancelBkashAutoPay}
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800"
          >
            Cancel Auto-Pay Mandate
          </button>
        </div>
      </form>
    </div>
  );
}
