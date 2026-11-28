'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield } from 'lucide-react';
import { ApiClientError } from '@bashabari/shared';
import { webApi } from '@/lib/api';
import { DbSetupBanner } from '@/components/DbSetupBanner';

export default function AdminLoginPage() {
  const router = useRouter();
  const [needsBootstrap, setNeedsBootstrap] = useState(false);
  const [fullName, setFullName] = useState('Platform Administrator');
  const [email, setEmail] = useState('admin@bashabari.bd');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    webApi
      .get<{ needsFirstRunBootstrap: boolean }>('/auth/admin/bootstrap-status')
      .then((res) => setNeedsBootstrap(res.needsFirstRunBootstrap))
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (needsBootstrap) {
        await webApi.post('/auth/admin/bootstrap', { fullName, email, password });
      } else {
        await webApi.post('/auth/admin/login', { email, password });
      }
      router.push('/admin');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Admin authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <DbSetupBanner />
      <main className="mx-auto flex min-h-[85vh] max-w-md flex-col justify-center px-6">
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-8">
          <div className="flex items-center gap-2.5 text-teal-400">
            <Shield className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wider">Restricted Administration</span>
          </div>
          <h1 className="mt-3 text-2xl font-bold text-white">
            {needsBootstrap ? 'Claim Initial Admin Account' : 'Admin Portal Sign In'}
          </h1>
          <p className="mt-1.5 text-xs text-slate-400">
            {needsBootstrap
              ? 'No administrator or ADMIN_BOOTSTRAP_PASSCODE is set yet. Create the initial admin credential now.'
              : 'Separate from Homeowner and Tenant sign-in. Authorized platform operators only.'}
          </p>

          {error && (
            <div role="alert" className="mt-4 rounded-lg border border-red-800 bg-red-950/60 p-3 text-xs text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {needsBootstrap && (
              <div>
                <label className="block text-xs font-medium text-slate-300">Administrator Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-300">Administrator Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-500 disabled:opacity-60"
            >
              {submitting ? 'Authenticating...' : needsBootstrap ? 'Claim Admin Access' : 'Sign in to Admin Console'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-800 pt-4 text-xs text-slate-400">
            <Link href="/login" className="hover:text-white">
              Return to public Homeowner / Tenant login
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
