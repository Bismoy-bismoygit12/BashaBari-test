'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Database, AlertTriangle, ChevronDown, X } from 'lucide-react';
import type { HealthStatusDto } from '@bashabari/shared';
import { webApi } from '@/lib/api';

export function DbSetupBanner() {
  const [health, setHealth] = useState<HealthStatusDto | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    webApi
      .get<HealthStatusDto>('/health')
      .then((res) => {
        if (active) setHealth(res);
      })
      .catch(() => {
        if (active) {
          setHealth({
            ok: false,
            service: 'bashabari-api',
            dbStatus: 'unreachable',
            dbMessage: 'Unable to reach /api/v1/health.',
            paymentProviderMode: 'simulator',
            messagingProviderMode: 'simulator',
            setupCommands: [
              'docker compose up -d',
              'cp .env.example .env',
              'npx prisma migrate deploy',
              'npm run db:seed',
            ],
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (!health || health.dbStatus === 'connected' || dismissed) {
    return null;
  }

  return (
    <div role="status" className="border-b border-amber-200 bg-amber-50/95 px-4 py-2 text-xs text-amber-950">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
          <p className="truncate font-medium">
            MySQL setup required ({health.dbStatus === 'unconfigured' ? 'DATABASE_URL unset' : 'MySQL unreachable'})
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-950 transition-colors hover:bg-amber-100/60"
          >
            <span>{expanded ? 'Hide steps' : 'Setup steps'}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss database notice"
            className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-md text-amber-800 transition-colors hover:bg-amber-200/50"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="mx-auto max-w-7xl overflow-hidden"
          >
            <div className="mt-2 flex flex-col gap-2 border-t border-amber-200/80 pt-2 md:flex-row md:items-center md:justify-between">
              <p className="text-amber-900">
                MySQL is the system of record. Preview interfaces work now; live sign-in and persistence activate once MySQL runs.
              </p>
              <div className="flex items-center gap-2 overflow-x-auto rounded-md border border-amber-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-800">
                <Database className="h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
                <span className="whitespace-nowrap">docker compose up -d && npx prisma migrate deploy && npm run db:seed</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
