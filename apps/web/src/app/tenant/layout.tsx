'use client';

import { useEffect, useState } from 'react';
import { PortalShell } from '@/components/PortalShell';
import { DbSetupBanner } from '@/components/DbSetupBanner';
import { webApi } from '@/lib/api';

const TENANT_NAV = [
  { href: '/tenant/dashboard', label: 'Dashboard' },
  { href: '/tenant/invoices', label: 'Invoices' },
  { href: '/tenant/payments', label: 'Payments' },
  { href: '/tenant/payment-plans', label: 'Payment Plans' },
  { href: '/tenant/notifications', label: 'Notifications' },
  { href: '/tenant/maintenance', label: 'Maintenance' },
  { href: '/tenant/agreement', label: 'Agreement' },
  { href: '/tenant/settings', label: 'Settings' },
];

export default function TenantLayout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<{ fullName: string; phone?: string | null } | null>(null);

  useEffect(() => {
    webApi
      .get<{ user: { fullName: string; phone?: string | null } }>('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => {});
  }, []);

  return (
    <>
      <DbSetupBanner />
      <PortalShell
        brandSubtitle="Tenant Portal"
        navItems={TENANT_NAV}
        userName={user?.fullName}
        userMeta={user?.phone || undefined}
      >
        {children}
      </PortalShell>
    </>
  );
}
