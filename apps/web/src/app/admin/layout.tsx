'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { PortalShell } from '@/components/PortalShell';
import { DbSetupBanner } from '@/components/DbSetupBanner';
import { webApi } from '@/lib/api';

const ADMIN_NAV = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/cms', label: 'Dynamic CMS' },
  { href: '/admin/audit', label: 'Audit & Jobs' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<{ fullName: string; email?: string | null } | null>(null);

  useEffect(() => {
    if (pathname === '/admin/login') return;
    webApi
      .get<{ user: { fullName: string; email?: string | null } }>('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => {});
  }, [pathname]);

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  return (
    <>
      <DbSetupBanner />
      <PortalShell
        brandSubtitle="Admin Console"
        navItems={ADMIN_NAV}
        userName={user?.fullName}
        userMeta={user?.email || undefined}
        loginRedirectPath="/admin/login"
      >
        {children}
      </PortalShell>
    </>
  );
}
