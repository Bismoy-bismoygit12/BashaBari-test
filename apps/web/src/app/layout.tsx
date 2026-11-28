import type { Metadata } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { MotionProvider } from '@/components/MotionPrimitives';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'Bashabari — Residential Rent Management Platform',
  description:
    'Residential rent management platform for Bangladesh with homeowner, tenant, and admin portals, BDT billing, bKash/Nagad adapters, Promise-to-Pay, and dynamic CMS.',
  openGraph: {
    title: 'Bashabari — Residential Rent Management Platform',
    description:
      'Transparent monthly rent invoicing, fixed service charges, Promise-to-Pay, and bKash/Nagad reconciliation for Bangladesh homes.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable} scroll-smooth`}>
      <body className="min-h-screen overflow-x-clip bg-slate-50 text-slate-900">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
