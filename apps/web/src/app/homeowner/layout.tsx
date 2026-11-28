'use client';

import { useEffect, useState } from 'react';
import { PortalShell } from '@/components/PortalShell';
import { DbSetupBanner } from '@/components/DbSetupBanner';
import { webApi } from '@/lib/api';

const HOMEOWNER_NAV = [
  { href: '/homeowner/dashboard', label: 'Dashboard' },
  { href: '/homeowner/properties', label: 'Properties & HomeID' },
  { href: '/homeowner/tenants', label: 'Tenants' },
  { href: '/homeowner/invoices', label: 'Invoices' },
  { href: '/homeowner/payments', label: 'Payments' },
  { href: '/homeowner/payment-plans', label: 'Payment Plans' },
  { href: '/homeowner/maintenance', label: 'Maintenance' },
  { href: '/homeowner/agreements', label: 'Agreements & Exit' },
  { href: '/homeowner/reports', label: 'Reports' },
];

export default function HomeownerLayout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<{ fullName: string; email?: string | null } | null>(null);

  useEffect(() => {
    webApi
      .get<{ user: { fullName: string; email?: string | null } }>('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => {});
  }, []);

  return (
    <>
      <DbSetupBanner />
      <PortalShell
        brandSubtitle="Homeowner Portal"
        navItems={HOMEOWNER_NAV}
        userName={user?.fullName}
        userMeta={user?.email || undefined}
      >
        {children}
      </PortalShell>
    </>
  );
}
