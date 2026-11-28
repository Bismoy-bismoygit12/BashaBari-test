'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { LogOut, Menu, X } from 'lucide-react';
import { webApi } from '@/lib/api';
import { EASE_OUT_EXPO } from './MotionPrimitives';

export interface NavItem {
  href: string;
  label: string;
}

interface PortalShellProps {
  brandSubtitle: string;
  navItems: NavItem[];
  userName?: string;
  userMeta?: string;
  loginRedirectPath?: string;
  children: React.ReactNode;
}

export function PortalShell({
  brandSubtitle,
  navItems,
  userName,
  userMeta,
  loginRedirectPath = '/login',
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await webApi.post('/auth/logout');
    } catch {
      // Ignore if session already expired
    } finally {
      router.push(loginRedirectPath);
      setSigningOut(false);
    }
  }

  function isNavActive(href: string) {
    if (pathname === href) return true;
    if (href === '/admin' || href === '/homeowner/dashboard' || href === '/tenant/dashboard') {
      return false;
    }
    return pathname.startsWith(href);
  }

  const currentNav = navItems.find((n) => isNavActive(n.href));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="border-b border-slate-200 px-6 py-5">
          <Link href="/" className="text-lg font-bold tracking-tight text-slate-900">
            Bashabari
          </Link>
          <p className="mt-1 text-xs text-slate-500">{brandSubtitle}</p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Portal Navigation">
          {navItems.map((item) => {
            const active = isNavActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative block whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active ? 'text-teal-900' : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="portal-sidebar-active"
                    transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                    className="absolute inset-0 rounded-lg bg-teal-50"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4">
          {userName ? (
            <div className="mb-3">
              <p className="truncate text-sm font-medium text-slate-900">{userName}</p>
              {userMeta && <p className="truncate text-xs text-slate-500">{userMeta}</p>}
            </div>
          ) : null}
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
          </button>
        </div>
      </aside>

      {/* Animated Mobile/Tablet Slide-Over Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
              className="relative z-50 flex w-72 max-w-[82vw] flex-col bg-white shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <div>
                  <span className="text-base font-bold text-slate-900">Bashabari</span>
                  <p className="text-xs text-slate-500">{brandSubtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                  aria-label="Close navigation menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Mobile Portal Navigation">
                {navItems.map((item) => {
                  const active = isNavActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        active ? 'bg-teal-50 text-teal-800' : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
              <div className="border-t border-slate-200 p-4">
                {userName ? (
                  <div className="mb-3">
                    <p className="truncate text-sm font-medium text-slate-900">{userName}</p>
                    {userMeta && <p className="truncate text-xs text-slate-500">{userMeta}</p>}
                  </div>
                ) : null}
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={signingOut}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-4 px-4 py-3 lg:px-8 lg:py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex min-w-0 items-center gap-2 text-sm text-slate-500">
                <span className="hidden truncate sm:inline">{brandSubtitle}</span>
                <span className="hidden sm:inline" aria-hidden="true">
                  /
                </span>
                <span className="truncate font-semibold text-slate-900">{currentNav?.label || 'Overview'}</span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3 text-xs text-slate-500">
              <span className="hidden sm:inline">Currency: BDT · Timezone: Asia/Dhaka</span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={signingOut}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 lg:hidden"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </div>

          {/* One-tap horizontally scrollable portal switcher for phones and tablets */}
          <nav
            aria-label="Quick portal sections"
            className="flex gap-1.5 overflow-x-auto border-t border-slate-100 px-4 py-2 lg:hidden"
          >
            {navItems.map((item) => {
              const active = isNavActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <motion.main
          key={pathname}
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8"
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}
