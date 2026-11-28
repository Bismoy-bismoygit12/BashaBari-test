'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ApiClientError } from '@bashabari/shared';
import { formatMoney, webApi } from '@/lib/api';

interface InviteDetail {
  id: string;
  homeId: string;
  propertyName: string;
  unitCode: string;
  homeownerName: string;
  inviteeName: string;
  inviteePhoneMasked: string;
  monthlyRentPaisa: number;
  fixedServicePaisa: number;
  securityDepositPaisa: number;
  advanceRentPaisa: number;
  openingArrearsPaisa: number;
  moveInDate: string;
  expiresAt: string;
}

export default function InviteAcceptPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [invite, setInvite] = useState<InviteDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [otpCode, setOtpCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [language, setLanguage] = useState<'EN' | 'BN'>('EN');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    webApi
      .get<{ invitation: InviteDetail }>(`/auth/invite/${encodeURIComponent(params.token)}`)
      .then((res) => {
        setInvite(res.invitation);
        setFullName(res.invitation.inviteeName);
      })
      .catch((err) => {
        setError(err instanceof ApiClientError ? err.message : 'Unable to load invitation.');
      })
      .finally(() => setLoading(false));
  }, [params.token]);

  async function handleAccept(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await webApi.post(`/auth/invite/${encodeURIComponent(params.token)}/accept`, {
        otpCode,
        fullName,
        email,
        password,
        language,
      });
      router.push('/tenant/dashboard');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <Link href="/" className="text-lg font-bold text-slate-900">
            Bashabari
          </Link>
          <Link href="/login" className="text-xs font-medium text-slate-600 hover:underline">
            Sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-12">
        <div className="rounded-xl border border-slate-200 bg-white p-8">
          <h1 className="text-2xl font-bold text-slate-900">Verify Contact &amp; Activate Tenancy</h1>

          {loading ? (
            <p className="mt-4 text-sm text-slate-500">Loading invitation details...</p>
          ) : error && !invite ? (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>
          ) : invite ? (
            <>
              <div className="mt-5 grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
                <div>
                  <span className="text-slate-500">Permanent HomeID</span>
                  <p className="mt-0.5 font-mono font-semibold text-slate-900">{invite.homeId}</p>
                </div>
                <div>
                  <span className="text-slate-500">Property &amp; Unit</span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {invite.propertyName} · {invite.unitCode}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Monthly Rent + Fixed Service</span>
                  <p className="mt-0.5 font-mono tabular-nums text-slate-900">
                    {formatMoney(invite.monthlyRentPaisa)} + {formatMoney(invite.fixedServicePaisa)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Deposit / Opening Arrears</span>
                  <p className="mt-0.5 font-mono tabular-nums text-slate-900">
                    {formatMoney(invite.securityDepositPaisa)} / {formatMoney(invite.openingArrearsPaisa)}
                  </p>
                </div>
              </div>

              {error && (
                <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  {error}
                </div>
              )}

              <form onSubmit={handleAccept} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="otp" className="block text-xs font-medium text-slate-700">
                    6-Digit Contact Verification Code (sent to {invite.inviteePhoneMasked})
                  </label>
                  <input
                    id="otp"
                    type="text"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className="block text-xs font-medium text-slate-700">
                      Full Name
                    </label>
                    <input
                      id="name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="lang" className="block text-xs font-medium text-slate-700">
                      Reminder Language
                    </label>
                    <select
                      id="lang"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as 'EN' | 'BN')}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                    >
                      <option value="EN">English</option>
                      <option value="BN">বাংলা (Bangla)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="email" className="block text-xs font-medium text-slate-700">
                    Email (optional)
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="pass" className="block text-xs font-medium text-slate-700">
                    Create Tenant Password (min 8 chars)
                  </label>
                  <input
                    id="pass"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  {submitting ? 'Verifying & Activating...' : 'Verify Contact & Enter Tenant Portal'}
                </button>
              </form>
            </>
          ) : null}
        </div>
      </main>
    </div>
  );
}
