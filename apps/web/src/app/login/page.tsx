'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Building2, Eye, EyeOff, Home } from 'lucide-react';
import { ApiClientError, UserRole } from '@bashabari/shared';
import { webApi } from '@/lib/api';
import { DbSetupBanner } from '@/components/DbSetupBanner';
import { EASE_OUT_EXPO } from '@/components/MotionPrimitives';

type SelectedFlow = 'HOMEOWNER' | 'TENANT' | null;
type SubMode = 'LOGIN' | 'REGISTER_HOMEOWNER' | 'RECOVERY';

export default function LoginPage() {
  const router = useRouter();
  const [selectedFlow, setSelectedFlow] = useState<SelectedFlow>(null);
  const [subMode, setSubMode] = useState<SubMode>('LOGIN');

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Homeowner registration fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Recovery fields
  const [recoveryId, setRecoveryId] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mismatchRole, setMismatchRole] = useState<'HOMEOWNER' | 'TENANT' | null>(null);

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFlow) return;
    setSubmitting(true);
    setErrorMsg(null);
    setMismatchRole(null);

    try {
      const res = await webApi.post<{ user: { role: string } }>('/auth/login', {
        identifier,
        password,
        selectedRole: selectedFlow,
      });
      if (res.user.role === UserRole.HOMEOWNER) {
        router.push('/homeowner/dashboard');
      } else {
        router.push('/tenant/dashboard');
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMsg(err.message);
        const details = err.details as { actualRole?: 'HOMEOWNER' | 'TENANT' } | undefined;
        if (err.code === 'ROLE_MISMATCH' && details?.actualRole) {
          setMismatchRole(details.actualRole);
        }
      } else {
        setErrorMsg('Unable to sign in. Verify MySQL is running.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      await webApi.post('/auth/register/homeowner', {
        fullName,
        email,
        phone,
        password: regPassword,
        language: 'EN',
      });
      router.push('/homeowner/properties');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRecoveryRequest(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await webApi.post<{ sent: boolean; devResetToken?: string }>('/auth/recovery/request', {
        identifier: recoveryId,
      });
      setRecoveryNotice(
        res.devResetToken
          ? `Recovery requested. Development reset token: ${res.devResetToken}`
          : 'If an account matches that email or phone, a recovery link has been sent.',
      );
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Recovery request failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await webApi.post('/auth/recovery/reset', { token: resetToken, newPassword });
      setRecoveryNotice('Password updated. You may now sign in.');
      setSubMode('LOGIN');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Password reset failed.');
    } finally {
      setSubmitting(false);
    }
  }

  function switchRoleAndClear(role: 'HOMEOWNER' | 'TENANT') {
    setSelectedFlow(role);
    setSubMode('LOGIN');
    setErrorMsg(null);
    setMismatchRole(null);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <DbSetupBanner />

      <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href="/" className="text-lg font-bold tracking-tight text-slate-900">
            Bashabari
          </Link>
          <Link href="/" className="text-xs font-medium text-slate-600 transition-colors hover:text-slate-900">
            Back to public site
          </Link>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-16">
        {/* Left Context Panel on Desktop */}
        <aside className="hidden space-y-6 lg:col-span-5 lg:block">
          <p className="text-xs font-medium text-teal-700">Bangladesh Residential Rent Portals</p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
            One transparent ledger for homeowners and families
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            Every apartment unit keeps a permanent HomeID, itemized Rent and fixed Service Charge billing in BDT, verified bKash/Nagad checkouts, and Promise-to-Pay tracking.
          </p>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <img
              src="/src/assets/images/modern_apartment_living_1795890374369.jpg"
              alt="Residential apartment interior in Dhaka"
              referrerPolicy="no-referrer"
              className="h-44 w-full object-cover"
            />
            <div className="grid grid-cols-2 divide-x divide-slate-100 border-t border-slate-100 p-4 font-mono text-xs tabular-nums">
              <div>
                <span className="block text-slate-400">Timezone</span>
                <span className="font-semibold text-slate-900">Asia/Dhaka</span>
              </div>
              <div className="pl-4">
                <span className="block text-slate-400">Currency</span>
                <span className="font-semibold text-slate-900">BDT (Paisa)</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Interactive Auth Surface */}
        <section className="mx-auto w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Sign in to Bashabari</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Select your account role to continue to your residential rent portal.
          </p>

          <AnimatePresence initial={false} mode="wait">
            {/* Strictly two visible options */}
            {selectedFlow === null ? (
              <motion.div
                key="role-chooser"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => switchRoleAndClear('HOMEOWNER')}
                  className="group flex min-h-[144px] flex-col items-start justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-6 text-left transition-colors hover:border-teal-700 hover:bg-teal-50/40 focus-visible:outline-2 focus-visible:outline-teal-700"
                >
                  <div className="flex w-full items-center justify-between">
                    <Building2 className="h-6 w-6 text-teal-700" aria-hidden="true" />
                    <ArrowRight
                      className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-700"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-4">
                    <span className="block text-base font-semibold text-slate-900">Log in as Homeowner</span>
                    <span className="mt-1 block text-xs leading-relaxed text-slate-600">
                      Manage properties, HomeIDs, monthly billing, reminders, and collection reports.
                    </span>
                  </div>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => switchRoleAndClear('TENANT')}
                  className="group flex min-h-[144px] flex-col items-start justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-6 text-left transition-colors hover:border-teal-700 hover:bg-teal-50/40 focus-visible:outline-2 focus-visible:outline-teal-700"
                >
                  <div className="flex w-full items-center justify-between">
                    <Home className="h-6 w-6 text-teal-700" aria-hidden="true" />
                    <ArrowRight
                      className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-700"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-4">
                    <span className="block text-base font-semibold text-slate-900">Log in as Tenant</span>
                    <span className="mt-1 block text-xs leading-relaxed text-slate-600">
                      View invoices, pay via bKash or Nagad, submit payment proofs, and track requests.
                    </span>
                  </div>
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key={`form-${selectedFlow}-${subMode}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                className="mt-6"
              >
                <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFlow(null);
                      setErrorMsg(null);
                      setMismatchRole(null);
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Choose role</span>
                  </button>
                  <span className="text-xs font-semibold text-teal-800">
                    {selectedFlow === 'HOMEOWNER' ? 'Homeowner Sign In' : 'Tenant Sign In'}
                  </span>
                </div>

                {errorMsg && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    role="alert"
                    className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
                  >
                    <p>{errorMsg}</p>
                    {mismatchRole && (
                      <button
                        type="button"
                        onClick={() => switchRoleAndClear(mismatchRole)}
                        className="mt-2.5 inline-flex min-h-[36px] items-center rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-50"
                      >
                        Switch to Log in as {mismatchRole === 'HOMEOWNER' ? 'Homeowner' : 'Tenant'}
                      </button>
                    )}
                  </motion.div>
                )}

                {recoveryNotice && (
                  <div role="status" className="mb-5 rounded-lg border border-teal-200 bg-teal-50 p-3.5 text-xs text-teal-900">
                    {recoveryNotice}
                  </div>
                )}

                {subMode === 'LOGIN' && (
                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="identifier" className="block text-xs font-medium text-slate-700">
                        Email or Bangladesh Mobile Number
                      </label>
                      <input
                        id="identifier"
                        type="text"
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder={selectedFlow === 'HOMEOWNER' ? 'tariq.homeowner@bashabari.bd' : '01711000201 or nusrat.tenant@bashabari.bd'}
                        className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm transition-colors focus:border-teal-700 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="password" className="block text-xs font-medium text-slate-700">
                        Password
                      </label>
                      <div className="relative mt-1.5">
                        <input
                          id="password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-11 text-sm transition-colors focus:border-teal-700 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="min-h-[44px] w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-teal-800 active:scale-[0.99] disabled:opacity-60"
                    >
                      {submitting
                        ? 'Verifying...'
                        : selectedFlow === 'HOMEOWNER'
                          ? 'Log in as Homeowner'
                          : 'Log in as Tenant'}
                    </button>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-slate-600">
                      <button
                        type="button"
                        onClick={() => {
                          setSubMode('RECOVERY');
                          setErrorMsg(null);
                        }}
                        className="min-h-[36px] hover:text-slate-900 hover:underline"
                      >
                        Forgot password?
                      </button>
                      {selectedFlow === 'HOMEOWNER' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSubMode('REGISTER_HOMEOWNER');
                            setErrorMsg(null);
                          }}
                          className="min-h-[36px] font-medium text-teal-700 hover:underline"
                        >
                          Create homeowner account
                        </button>
                      ) : (
                        <span>Tenants onboard via homeowner invitation link</span>
                      )}
                    </div>
                  </form>
                )}

                {subMode === 'REGISTER_HOMEOWNER' && selectedFlow === 'HOMEOWNER' && (
                  <form onSubmit={handleRegisterSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="regName" className="block text-xs font-medium text-slate-700">
                        Full Name
                      </label>
                      <input
                        id="regName"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="regEmail" className="block text-xs font-medium text-slate-700">
                          Email Address
                        </label>
                        <input
                          id="regEmail"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="regPhone" className="block text-xs font-medium text-slate-700">
                          Bangladesh Mobile (+8801XXXXXXXXX)
                        </label>
                        <input
                          id="regPhone"
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="01712345678"
                          className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="regPass" className="block text-xs font-medium text-slate-700">
                        Password (min 8 chars)
                      </label>
                      <input
                        id="regPass"
                        type="password"
                        required
                        minLength={8}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="min-h-[44px] w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-teal-800 active:scale-[0.99] disabled:opacity-60"
                    >
                      {submitting ? 'Creating account...' : 'Register & Add First Property'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubMode('LOGIN')}
                      className="block w-full text-center text-xs text-slate-600 hover:underline"
                    >
                      Already registered? Return to sign in
                    </button>
                  </form>
                )}

                {subMode === 'RECOVERY' && (
                  <div className="space-y-6">
                    <form onSubmit={handleRecoveryRequest} className="space-y-3">
                      <p className="text-xs text-slate-600">Step 1: Request a recovery token for your email or phone.</p>
                      <input
                        type="text"
                        required
                        value={recoveryId}
                        onChange={(e) => setRecoveryId(e.target.value)}
                        placeholder="Email or +8801XXXXXXXXX"
                        className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                      />
                      <button
                        type="submit"
                        disabled={submitting}
                        className="min-h-[40px] rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Send Recovery Link
                      </button>
                    </form>

                    <form onSubmit={handleResetSubmit} className="space-y-3 border-t border-slate-100 pt-4">
                      <p className="text-xs text-slate-600">Step 2: Apply recovery token and new password.</p>
                      <input
                        type="text"
                        required
                        value={resetToken}
                        onChange={(e) => setResetToken(e.target.value)}
                        placeholder="Recovery token"
                        className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                      />
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="New password (min 8 chars)"
                        className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                      />
                      <button
                        type="submit"
                        disabled={submitting}
                        className="min-h-[40px] rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                      >
                        Reset Password
                      </button>
                    </form>

                    <button
                      type="button"
                      onClick={() => setSubMode('LOGIN')}
                      className="text-xs text-slate-600 hover:underline"
                    >
                      Return to sign in
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>
    </div>
  );
}
