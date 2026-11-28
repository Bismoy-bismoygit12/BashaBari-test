'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Building2,
  ChevronDown,
  Home,
  Menu,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { formatBdt } from '@bashabari/shared/constants';
import { webApi } from '@/lib/api';
import { DbSetupBanner } from './DbSetupBanner';
import { AnimatedProgressBar, EASE_OUT_EXPO, RevealBlock } from './MotionPrimitives';

interface CmsSection {
  id: string;
  slug: string;
  sectionType: string;
  language: 'EN' | 'BN';
  title: string;
  body: Record<string, unknown>;
  imageUrl?: string | null;
  imageAlt?: string | null;
  displayOrder: number;
}

const FALLBACK_SECTIONS: Record<'EN' | 'BN', CmsSection[]> = {
  EN: [
    {
      id: 'fb-hero-en',
      slug: 'home-hero',
      sectionType: 'HERO',
      language: 'EN',
      title: 'Clear rent collection and transparent tenant records for Bangladesh homes',
      body: {
        subtitle:
          'Manage permanent HomeIDs, fixed all-inclusive service charges, BDT invoices, bKash & Nagad checkouts, and Promise-to-Pay plans in one platform.',
        primaryCtaLabel: 'Sign in to Portal',
        primaryCtaHref: '/login',
      },
      imageUrl: '/src/assets/images/dhaka_residential_facade_1795890375459.jpg',
      imageAlt: 'Modern brick and concrete apartment building in Gulshan, Dhaka',
      displayOrder: 1,
    },
    {
      id: 'fb-faq-en',
      slug: 'faq-service-charge',
      sectionType: 'FAQ',
      language: 'EN',
      title: 'How does the fixed all-inclusive service charge work?',
      body: {
        answer:
          'Each tenancy carries one fixed monthly service charge covering gas, water, electricity, and Wi-Fi alongside base rent, ensuring predictable monthly invoices and transparent move-out settlements.',
      },
      displayOrder: 2,
    },
    {
      id: 'fb-contact-en',
      slug: 'contact-info',
      sectionType: 'CONTACT',
      language: 'EN',
      title: 'Dhaka Support Desk',
      body: {
        email: 'support@bashabari.bd',
        phone: '+880 1700-000001',
        address: 'Road 71, Gulshan 2, Dhaka 1212, Bangladesh',
        hours: 'Sunday – Thursday, 9:00 AM – 6:00 PM BST (Asia/Dhaka)',
      },
      displayOrder: 10,
    },
  ],
  BN: [
    {
      id: 'fb-hero-bn',
      slug: 'home-hero',
      sectionType: 'HERO',
      language: 'BN',
      title: 'বাংলাদেশের বাসাবাড়ির জন্য স্বচ্ছ ভাড়া ও সার্ভিস চার্জ ব্যবস্থাপনা',
      body: {
        subtitle:
          'স্থায়ী HomeID, নির্ধারিত মাসিক সার্ভিস চার্জ, বিডিটি ইনভয়েস, বিকাশ ও নগদ পেমেন্ট এবং প্রতিশ্রুত কিস্তি (Promise-to-Pay) সহজে পরিচালনা করুন।',
        primaryCtaLabel: 'পোর্টালে প্রবেশ করুন',
        primaryCtaHref: '/login',
      },
      imageUrl: '/src/assets/images/dhaka_residential_facade_1795890375459.jpg',
      imageAlt: 'ঢাকার গুলশানে আধুনিক আবাসিক ভবন',
      displayOrder: 1,
    },
    {
      id: 'fb-faq-bn',
      slug: 'faq-service-charge',
      sectionType: 'FAQ',
      language: 'BN',
      title: 'নির্ধারিত মাসিক সার্ভিস চার্জ কীভাবে কাজ করে?',
      body: {
        answer:
          'প্রতিটি ভাড়াটিয়ার জন্য গ্যাস, পানি, বিদ্যুৎ ও ওয়াই-ফাই অন্তর্ভুক্ত একটি নির্দিষ্ট মাসিক সার্ভিস চার্জ আলাদা লাইনে দেখানো হয়, যাতে কোনো বাড়তি হিসাবের জটিলতা না থাকে।',
      },
      displayOrder: 2,
    },
  ],
};

const LEDGER_SCENES = [
  {
    id: 'invoice',
    tab: 'Monthly Invoice',
    homeId: 'BD-DHK-GUL-101',
    tenant: 'Nusrat Jahan',
    status: 'Issued · Due Day 10',
    lines: [
      { label: 'Monthly Base Rent', amount: 'BDT 12,000' },
      { label: 'Fixed Service Charge (Gas, Water, Elec, Wi-Fi)', amount: 'BDT 3,000' },
    ],
    total: 'BDT 15,000',
    note: 'Generated automatically in Asia/Dhaka on Day 01 with zero duplicate billing.',
  },
  {
    id: 'partial',
    tab: 'bKash + PTP',
    homeId: 'BD-DHK-GUL-101',
    tenant: 'Nusrat Jahan',
    status: 'Partially Paid · Installment Approved',
    lines: [
      { label: 'Confirmed bKash Installment #1', amount: '- BDT 5,000' },
      { label: 'Approved Promise-to-Pay Installment #2', amount: 'BDT 10,000' },
    ],
    total: 'BDT 10,000 Remaining',
    note: 'Single receipt PDF issued for BDT 5,000; reminder cadence honors Day 20 commitment.',
  },
  {
    id: 'turnover',
    tab: 'Clean Turnover',
    homeId: 'BD-DHK-GUL-202',
    tenant: 'Samira Karim',
    status: 'Settled · Active bKash Auto-Pay',
    lines: [
      { label: 'Prior Tenancy (Closed Move-Out)', amount: 'Isolated' },
      { label: 'Confirmed Monthly Payment', amount: 'BDT 22,500' },
    ],
    total: 'BDT 0 Remaining',
    note: 'Outgoing tenant history never leaks to incoming OTP-verified residents.',
  },
] as const;

const CADENCE_STEPS = [
  {
    day: 'Day 01',
    tag: 'Asia/Dhaka Cycle',
    title: 'Monthly Invoice Issued',
    summary: 'One idempotent invoice per tenancy separating Rent, fixed all-inclusive Service Charge, and opening arrears.',
    detail:
      'Invoices lock in integer minor units (paisa) at midnight Asia/Dhaka. If a tenant moves out cleanly before Day 01, future monthly billing stops automatically.',
  },
  {
    day: 'Day 05',
    tag: 'Pre-Due Notice',
    title: 'Smart Early Reminder',
    summary: 'Dispatched via SMS, WhatsApp, or Email in English or বাংলা only if balance remains unpaid.',
    detail:
      'Clearing payment immediately cancels queued pre-due reminders so settled tenants never receive redundant alerts.',
  },
  {
    day: 'Day 10',
    tag: 'Due Date',
    title: 'bKash, Nagad, or Promise-to-Pay',
    summary: 'Tenants complete checkout, upload bank/cash proof, or propose a split installment schedule.',
    detail:
      'Online callbacks deduplicate by provider transaction ID. Unconfirmed tenant proofs never reduce the balance until homeowner confirmation.',
  },
  {
    day: 'Day 12+',
    tag: 'Targeted Follow-Up',
    title: 'Verified Action Links & Auto-Pay Recovery',
    summary: 'Short-lived reminder links let tenants verify their phone, pay overdue balances, or recover exhausted Auto-Pay.',
    detail:
      'Approved Promise-to-Pay dates pause escalating reminders while tracking partial installments accurately.',
  },
] as const;

const PRESET_UNITS = [
  { label: 'Gulshan 2BHK', rent: 12000, service: 3000, paid: 5000 },
  { label: 'Dhanmondi Family', rent: 28000, service: 4500, paid: 16250 },
  { label: 'Uttara Studio', rent: 9500, service: 2000, paid: 11500 },
] as const;

export function PublicHomeClient() {
  const [lang, setLang] = useState<'EN' | 'BN'>('EN');
  const [sections, setSections] = useState<CmsSection[]>(FALLBACK_SECTIONS.EN);
  const [fromCmsDb, setFromCmsDb] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroSceneIdx, setHeroSceneIdx] = useState(0);
  const [roleView, setRoleView] = useState<'HOMEOWNER' | 'TENANT'>('HOMEOWNER');
  const [cadenceIdx, setCadenceIdx] = useState(1);
  const [openFaqKey, setOpenFaqKey] = useState<string>('0');

  // Interactive BDT rent & Promise-to-Pay calculator state
  const [simRentBdt, setSimRentBdt] = useState(12000);
  const [simServiceBdt, setSimServiceBdt] = useState(3000);
  const [simPaidBdt, setSimPaidBdt] = useState(5000);

  useEffect(() => {
    let active = true;
    webApi
      .get<{ language: 'EN' | 'BN'; sections: CmsSection[] }>(`/public/cms?lang=${lang}`)
      .then((res) => {
        if (!active) return;
        if (res.sections && res.sections.length > 0) {
          setSections(res.sections);
          setFromCmsDb(true);
        } else {
          setSections(FALLBACK_SECTIONS[lang]);
          setFromCmsDb(false);
        }
      })
      .catch(() => {
        if (!active) return;
        setSections(FALLBACK_SECTIONS[lang]);
        setFromCmsDb(false);
      });
    return () => {
      active = false;
    };
  }, [lang]);

  const hero = sections.find((s) => s.sectionType === 'HERO') || FALLBACK_SECTIONS[lang][0];
  const faqs = sections.filter((s) => s.sectionType === 'FAQ');
  const announcements = sections.filter((s) => s.sectionType === 'ANNOUNCEMENT');
  const contact = sections.find((s) => s.sectionType === 'CONTACT');
  const heroBody = (hero?.body || {}) as { subtitle?: string; primaryCtaLabel?: string; primaryCtaHref?: string };

  const activeScene = LEDGER_SCENES[heroSceneIdx];
  const activeStep = CADENCE_STEPS[cadenceIdx];

  const simMetrics = useMemo(() => {
    const total = simRentBdt + simServiceBdt;
    const confirmed = Math.min(simPaidBdt, total);
    const remaining = Math.max(0, total - confirmed);
    const ratio = total > 0 ? confirmed / total : 0;
    const status = remaining === 0 ? 'PAID' : confirmed > 0 ? 'PARTIALLY PAID' : 'UNPAID';
    return { total, confirmed, remaining, ratio, status };
  }, [simRentBdt, simServiceBdt, simPaidBdt]);

  const allFaqs = [
    ...faqs.map((f) => ({
      id: f.id,
      question: f.title,
      answer: String((f.body as { answer?: string })?.answer || ''),
    })),
    {
      id: 'portals-faq',
      question: lang === 'BN' ? 'কোন কোন পোর্টাল অন্তর্ভুক্ত রয়েছে?' : 'Which portals are included in Bashabari?',
      answer:
        lang === 'BN'
          ? 'বাড়িওয়ালা ও ভাড়াটিয়ার জন্য আলাদা ওয়েব ও Expo মোবাইল অ্যাপ এবং অ্যাডমিনদের জন্য আলাদা CMS ও অপারেশন কনসোল রয়েছে।'
          : 'Dedicated responsive web and Expo mobile experiences for Homeowners and Tenants, plus a strictly separated Administration & Bilingual CMS console.',
    },
    {
      id: 'proof-faq',
      question:
        lang === 'BN'
          ? 'ক্যাশ বা ব্যাংক ট্রান্সফারের প্রমাণ দিলে কি ব্যালেন্স সাথে সাথে কমে?'
          : 'Does uploading cash or bank transfer proof reduce the invoice balance immediately?',
      answer:
        lang === 'BN'
          ? 'না। ভাড়াটিয়ার জমা দেওয়া অফলাইন প্রমাণ Pending Confirmation অবস্থায় থাকে—বাড়িওয়ালা যাচাই করে অনুমোদন করলেই কেবল ব্যালেন্স সমন্বয় ও রসিদ ইস্যু হয়।'
          : 'No. Offline cash or NPSB/BEFTN proofs stay in Pending Confirmation until the homeowner verifies and confirms receipt—protecting ledger accuracy.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <DbSetupBanner />

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <Link href="/" className="whitespace-nowrap shrink-0 text-xl font-bold tracking-tight text-slate-900">
            Bashabari
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex" aria-label="Primary">
            <a href="#capabilities" className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900">
              Capabilities
            </a>
            <a href="#simulator" className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900">
              Simulator
            </a>
            <a href="#workflow" className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900">
              Workflow
            </a>
            <a href="#faqs" className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900">
              FAQs
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/login"
              className="inline-flex min-h-[40px] items-center whitespace-nowrap shrink-0 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-teal-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-teal-700"
            >
              Sign in
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile slide-down drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              aria-label="Mobile Navigation"
              className="overflow-hidden border-t border-slate-200 bg-white px-4 md:hidden"
            >
              <div className="flex flex-col gap-1 py-3 text-sm font-medium text-slate-700">
                {[
                  { href: '#capabilities', label: 'Capabilities' },
                  { href: '#simulator', label: 'Rent & PTP Simulator' },
                  { href: '#workflow', label: 'Monthly Workflow' },
                  { href: '#faqs', label: 'FAQs' },
                  { href: '#contact', label: 'Contact Support' },
                ].map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] items-center rounded-lg px-3 transition-colors hover:bg-slate-50"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main>
        {/* Architectural Hero Split */}
        <section className="relative overflow-hidden border-b border-slate-200 bg-white">
          {/* Subtle architectural blueprint hairline pattern */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                'radial-gradient(circle at 82% 20%, rgba(15, 118, 110, 0.08), transparent 45%), linear-gradient(to right, rgba(15, 23, 42, 0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.03) 1px, transparent 1px)',
              backgroundSize: 'auto, 48px 48px, 48px 48px',
            }}
          />

          <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-16">
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-500">
                    Dhaka &amp; Bangladesh Residential Ledger · BDT · Asia/Dhaka
                  </span>

                  <div
                    className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5"
                    role="group"
                    aria-label="Language"
                  >
                    {(['EN', 'BN'] as const).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setLang(code)}
                        className={`relative whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                          lang === code ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {lang === code && (
                          <motion.span
                            layoutId="hero-lang-pill"
                            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                            className="absolute inset-0 rounded-md bg-white shadow-sm"
                          />
                        )}
                        <span className="relative z-10">{code === 'EN' ? 'English' : 'বাংলা'}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <AnimatePresence initial={false} mode="wait">
                  <motion.div
                    key={lang}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                  >
                    <h1 className="max-w-2xl text-[clamp(2rem,4vw,3.25rem)] font-bold leading-[1.12] tracking-tight text-slate-900 [text-wrap:balance]">
                      {hero?.title}
                    </h1>
                    <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-[17px]">
                      {heroBody.subtitle}
                    </p>
                  </motion.div>
                </AnimatePresence>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                  <Link
                    href={heroBody.primaryCtaHref || '/login'}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-teal-800 active:scale-[0.98]"
                  >
                    <span>{heroBody.primaryCtaLabel || 'Sign in to Portal'}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <a
                    href="#simulator"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
                  >
                    <SlidersHorizontal className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <span>Try BDT rent calculator</span>
                  </a>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-100 pt-5 text-xs text-slate-500">
                <span>bKash &amp; Nagad adapters</span>
                <span aria-hidden="true">·</span>
                <span>Permanent HomeID per unit</span>
                <span aria-hidden="true">·</span>
                <span>{fromCmsDb ? 'Live CMS from MySQL' : 'Bilingual EN / বাংলা CMS'}</span>
              </div>
            </div>

            {/* Interactive Photo + Live Ledger Explorer */}
            <div className="flex flex-col gap-4 lg:col-span-6">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:aspect-auto lg:min-h-[260px] lg:flex-1">
                <img
                  src={hero?.imageUrl || '/src/assets/images/dhaka_residential_facade_1795890375459.jpg'}
                  alt={hero?.imageAlt || 'Residential apartment building in Dhaka'}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent"
                />
                <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-2 text-white">
                  <div>
                    <p className="font-mono text-xs text-teal-200">Gulshan 2 · Dhanmondi · Uttara</p>
                    <p className="text-sm font-semibold">Residential Ledger Preview</p>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-white/90">Asia/Dhaka (UTC+6)</span>
                </div>
              </div>

              {/* Interactive Ledger State Switcher */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1" role="tablist" aria-label="Sample ledger scenarios">
                    {LEDGER_SCENES.map((scene, idx) => (
                      <button
                        key={scene.id}
                        type="button"
                        role="tab"
                        aria-selected={heroSceneIdx === idx}
                        onClick={() => setHeroSceneIdx(idx)}
                        className={`relative whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          heroSceneIdx === idx ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {heroSceneIdx === idx && (
                          <motion.span
                            layoutId="hero-scene-pill"
                            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                            className="absolute inset-0 rounded-md bg-white shadow-sm"
                          />
                        )}
                        <span className="relative z-10">{scene.tab}</span>
                      </button>
                    ))}
                  </div>
                  <span className="font-mono text-xs text-slate-500">{activeScene.homeId}</span>
                </div>

                <AnimatePresence initial={false} mode="wait">
                  <motion.div
                    key={activeScene.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                    className="mt-3 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-medium text-slate-900">{activeScene.tenant}</span>
                      <span>{activeScene.status}</span>
                    </div>
                    <div className="space-y-1.5 border-y border-slate-100 py-2.5 text-xs">
                      {activeScene.lines.map((line) => (
                        <div key={line.label} className="flex items-center justify-between gap-3">
                          <span className="text-slate-600">{line.label}</span>
                          <span className="font-mono font-medium tabular-nums text-slate-900">{line.amount}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-slate-500">{activeScene.note}</span>
                      <span className="font-mono text-sm font-bold tabular-nums text-teal-800">{activeScene.total}</span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </section>

        {/* Announcements (if published in CMS) */}
        {announcements.length > 0 && (
          <section className="border-b border-slate-200 bg-slate-50 py-6">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="space-y-3">
                {announcements.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{a.title}</p>
                      <p className="text-sm text-slate-600">{String((a.body as { summary?: string })?.summary || '')}</p>
                    </div>
                    <span className="text-xs text-slate-500">Public Announcement</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Core Capabilities with Role Switcher */}
        <section id="capabilities" className="scroll-mt-20 mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-18">
          <RevealBlock>
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
                  Built for Bangladeshi residential landlords and families
                </h2>
                <p className="mt-3 text-base text-slate-600">
                  Switch perspectives below to see how permanent HomeIDs, fixed service charges, and digital reconciliation work for each portal.
                </p>
              </div>

              <div
                className="inline-flex w-full rounded-lg border border-slate-200 bg-slate-100 p-1 sm:w-auto"
                role="tablist"
                aria-label="Portal perspective"
              >
                {(['HOMEOWNER', 'TENANT'] as const).map((role) => (
                  <button
                    key={role}
                    type="button"
                    role="tab"
                    aria-selected={roleView === role}
                    onClick={() => setRoleView(role)}
                    className={`relative flex-1 whitespace-nowrap rounded-md px-4 py-2 text-xs font-semibold transition-colors sm:flex-initial ${
                      roleView === role ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {roleView === role && (
                      <motion.span
                        layoutId="capability-role-pill"
                        transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                        className="absolute inset-0 rounded-md bg-white shadow-sm"
                      />
                    )}
                    <span className="relative z-10">
                      {role === 'HOMEOWNER' ? 'For Homeowners' : 'For Tenants'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </RevealBlock>

          <AnimatePresence initial={false} mode="wait">
            <motion.div
              key={roleView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-12"
            >
              {roleView === 'HOMEOWNER' ? (
                <>
                  <motion.div
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7"
                  >
                    <p className="text-xs font-medium text-teal-700">01. Permanent HomeID &amp; Tenant Isolation</p>
                    <h3 className="mt-2 text-lg font-semibold text-slate-900">
                      Clean unit turnover without mixing tenant histories
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Assign one globally unique HomeID per apartment. When an outgoing tenant settles their deposit and moves out, future monthly billing stops automatically and the incoming tenant starts fresh via OTP-verified invitation or Excel import.
                    </p>
                    <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 font-mono text-xs tabular-nums text-slate-700 sm:grid-cols-3">
                      <div>
                        <span className="block text-slate-400">HomeID</span>
                        <span>BD-DHK-GUL-101</span>
                      </div>
                      <div>
                        <span className="block text-slate-400">Rent Line</span>
                        <span>BDT 12,000</span>
                      </div>
                      <div>
                        <span className="block text-slate-400">Service Charge</span>
                        <span>BDT 3,000</span>
                      </div>
                    </div>
                  </motion.div>

                  <motion.div
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-5"
                  >
                    <div className="aspect-[16/10] w-full bg-slate-100 sm:aspect-[4/3] lg:h-48 lg:aspect-auto">
                      <img
                        src="/src/assets/images/modern_apartment_living_1795890374369.jpg"
                        alt="Sunlit Dhaka apartment living room"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="p-6">
                      <p className="text-xs font-medium text-teal-700">02. Fixed All-Inclusive Service Charge</p>
                      <h3 className="mt-1.5 text-lg font-semibold text-slate-900">
                        Gas, water, electricity, and Wi-Fi in one predictable line
                      </h3>
                      <p className="mt-2 text-sm text-slate-600">
                        Displayed separately from base rent on every monthly invoice and move-out settlement PDF.
                      </p>
                    </div>
                  </motion.div>

                  <motion.div
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6"
                  >
                    <p className="text-xs font-medium text-teal-700">03. Proof Confirmation &amp; Audit-Safe Ledger</p>
                    <h3 className="mt-2 text-lg font-semibold text-slate-900">
                      Confirm bank &amp; cash payments with one tap
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Tenant-uploaded cash or NPSB/BEFTN proofs stay Pending Confirmation until you approve receipt. Confirmed payments issue a single PDF receipt and update monthly collection reports immediately.
                    </p>
                  </motion.div>

                  <motion.div
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6"
                  >
                    <p className="text-xs font-medium text-teal-700">04. Promise-to-Pay Decisions &amp; Maintenance</p>
                    <h3 className="mt-2 text-lg font-semibold text-slate-900">
                      Approve split dates and resolve flat issues
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Review installment dates proposed by tenants, record responses on categorized maintenance tickets, and export move-out settlements or monthly CSV summaries.
                    </p>
                  </motion.div>
                </>
              ) : (
                <>
                  <motion.div
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7"
                  >
                    <p className="text-xs font-medium text-teal-700">01. Instant bKash, Nagad &amp; Card Checkout</p>
                    <h3 className="mt-2 text-lg font-semibold text-slate-900">
                      Pay full or partial installments with verified receipts
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Pay directly from the Tenant portal, Expo mobile app, or a phone-verified SMS/WhatsApp reminder link. Duplicate gateway callbacks never double-charge your balance.
                    </p>
                    <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 font-mono text-xs tabular-nums text-slate-700 sm:grid-cols-3">
                      <div>
                        <span className="block text-slate-400">Invoice Total</span>
                        <span>BDT 15,000</span>
                      </div>
                      <div>
                        <span className="block text-slate-400">Confirmed Installment</span>
                        <span className="text-emerald-700">- BDT 5,000</span>
                      </div>
                      <div>
                        <span className="block text-slate-400">Remaining Due</span>
                        <span>BDT 10,000</span>
                      </div>
                    </div>
                  </motion.div>

                  <motion.div
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-5"
                  >
                    <div className="aspect-[16/10] w-full bg-slate-100 sm:aspect-[4/3] lg:h-48 lg:aspect-auto">
                      <img
                        src="/src/assets/images/modern_apartment_living_1795890374369.jpg"
                        alt="Apartment interior for Bashabari tenants"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="p-6">
                      <p className="text-xs font-medium text-teal-700">02. Auto-Pay Failure Recovery</p>
                      <h3 className="mt-1.5 text-lg font-semibold text-slate-900">
                        Never get stuck when Auto-Pay exhausts retries
                      </h3>
                      <p className="mt-2 text-sm text-slate-600">
                        Clear banner prompts let you pay manually via Nagad/bKash or propose a Promise-to-Pay date without duplicating attempts.
                      </p>
                    </div>
                  </motion.div>

                  <motion.div
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6"
                  >
                    <p className="text-xs font-medium text-teal-700">03. Promise-to-Pay &amp; Offline Proofs</p>
                    <h3 className="mt-2 text-lg font-semibold text-slate-900">
                      Transparent installment proposals and transfer tracking
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Propose split dates directly to your homeowner, or submit bank/cash transaction references with date and notes while tracking homeowner confirmation.
                    </p>
                  </motion.div>

                  <motion.div
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6"
                  >
                    <p className="text-xs font-medium text-teal-700">04. Agreements, Deposits &amp; Maintenance</p>
                    <h3 className="mt-2 text-lg font-semibold text-slate-900">
                      Read-only lease versions, receipts &amp; issue reporting
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Download invoice, receipt, agreement, and move-out settlement PDFs anytime, and track plumbing, electrical, AC, or door-lock requests in one place.
                    </p>
                  </motion.div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </section>

        {/* Interactive BDT Rent & Promise-to-Pay Calculator */}
        <section id="simulator" className="scroll-mt-20 border-y border-slate-200 bg-white py-14 lg:py-18">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <RevealBlock>
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div className="max-w-2xl">
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
                    Interactive Monthly Rent &amp; Installment Calculator
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 sm:text-base">
                    Adjust base rent, fixed all-inclusive service charge, and confirmed installment amounts to see live minor-unit BDT ledger math.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {PRESET_UNITS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setSimRentBdt(preset.rent);
                        setSimServiceBdt(preset.service);
                        setSimPaidBdt(preset.paid);
                      }}
                      className="min-h-[38px] whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-teal-700 hover:bg-teal-50/40 hover:text-teal-900"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-8 rounded-xl border border-slate-200 bg-slate-50/60 p-5 sm:p-8 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-6">
                  <div>
                    <div className="flex items-center justify-between text-sm">
                      <label htmlFor="sim-rent" className="font-medium text-slate-800">
                        Monthly Base Rent
                      </label>
                      <span className="font-mono font-semibold tabular-nums text-slate-900">
                        {formatBdt(simRentBdt * 100)}
                      </span>
                    </div>
                    <input
                      id="sim-rent"
                      type="range"
                      min={5000}
                      max={80000}
                      step={500}
                      value={simRentBdt}
                      onChange={(e) => setSimRentBdt(Number(e.target.value))}
                      className="mt-2 h-2 w-full cursor-pointer accent-teal-700"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-sm">
                      <label htmlFor="sim-service" className="font-medium text-slate-800">
                        Fixed Service Charge (Gas, Water, Electricity, Wi-Fi)
                      </label>
                      <span className="font-mono font-semibold tabular-nums text-slate-900">
                        {formatBdt(simServiceBdt * 100)}
                      </span>
                    </div>
                    <input
                      id="sim-service"
                      type="range"
                      min={0}
                      max={15000}
                      step={250}
                      value={simServiceBdt}
                      onChange={(e) => setSimServiceBdt(Number(e.target.value))}
                      className="mt-2 h-2 w-full cursor-pointer accent-teal-700"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-sm">
                      <label htmlFor="sim-paid" className="font-medium text-slate-800">
                        Confirmed Installment Paid (bKash / Nagad)
                      </label>
                      <span className="font-mono font-semibold tabular-nums text-emerald-700">
                        {formatBdt(simMetrics.confirmed * 100)}
                      </span>
                    </div>
                    <input
                      id="sim-paid"
                      type="range"
                      min={0}
                      max={simMetrics.total}
                      step={500}
                      value={Math.min(simPaidBdt, simMetrics.total)}
                      onChange={(e) => setSimPaidBdt(Number(e.target.value))}
                      className="mt-2 h-2 w-full cursor-pointer accent-teal-700"
                    />
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                      <div>
                        <p className="font-mono text-xs text-slate-500">SIMULATED MONTHLY INVOICE</p>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900">
                          Status: <span className={simMetrics.remaining === 0 ? 'text-emerald-700' : 'text-amber-700'}>{simMetrics.status}</span>
                        </p>
                      </div>
                      <span className="font-mono text-xs tabular-nums text-slate-500">
                        {Math.round(simMetrics.ratio * 100)}% collected
                      </span>
                    </div>

                    <div className="mt-4">
                      <AnimatedProgressBar
                        ratio={simMetrics.ratio}
                        label="Simulated invoice collection progress"
                        barClassName={simMetrics.remaining === 0 ? 'bg-emerald-600' : 'bg-teal-700'}
                      />
                    </div>

                    <div className="mt-5 space-y-2.5 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">Line 1 · Monthly Base Rent</span>
                        <span className="font-mono tabular-nums text-slate-900">{formatBdt(simRentBdt * 100)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">Line 2 · Fixed All-Inclusive Service Charge</span>
                        <span className="font-mono tabular-nums text-slate-900">{formatBdt(simServiceBdt * 100)}</span>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 font-medium">
                        <span className="text-slate-800">Invoice Total</span>
                        <span className="font-mono tabular-nums text-slate-900">{formatBdt(simMetrics.total * 100)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">Confirmed Payments</span>
                        <span className="font-mono tabular-nums text-emerald-700">
                          - {formatBdt(simMetrics.confirmed * 100)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <div>
                      <span className="block text-xs text-slate-500">Remaining Due Balance</span>
                      <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                        {formatBdt(simMetrics.remaining * 100)}
                      </span>
                    </div>
                    <Link
                      href="/login"
                      className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
                    >
                      <span>Create Live Invoice</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </RevealBlock>
          </div>
        </section>

        {/* Interactive Monthly Cadence Workflow */}
        <section id="workflow" className="scroll-mt-20 mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-18">
          <RevealBlock>
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Interactive Monthly Billing &amp; Collection Cadence
              </h2>
              <p className="mt-2 text-sm text-slate-600 sm:text-base">
                Select any day in the Asia/Dhaka monthly cycle to inspect automated actions and suppression rules.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {CADENCE_STEPS.map((step, idx) => {
                const selected = cadenceIdx === idx;
                return (
                  <button
                    key={step.day}
                    type="button"
                    onClick={() => setCadenceIdx(idx)}
                    className={`relative flex flex-col items-start rounded-xl border p-4 text-left transition-all sm:p-5 ${
                      selected
                        ? 'border-teal-700 bg-white shadow-sm'
                        : 'border-slate-200 bg-white/70 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <span className="font-mono text-xs text-teal-700">
                      {step.day} · {step.tag}
                    </span>
                    <span className="mt-1.5 text-sm font-semibold text-slate-900 sm:text-base">{step.title}</span>
                    <span className="mt-1.5 hidden text-xs leading-relaxed text-slate-600 sm:block">
                      {step.summary}
                    </span>
                    {selected && (
                      <motion.div
                        layoutId="cadence-underline"
                        transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                        className="mt-3 h-0.5 w-full rounded-full bg-teal-700"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <AnimatePresence initial={false} mode="wait">
              <motion.div
                key={activeStep.day}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                className="mt-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-mono text-xs text-slate-500">
                      {activeStep.day} · {activeStep.tag}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-slate-900 sm:text-lg">{activeStep.title}</h3>
                    <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600">{activeStep.detail}</p>
                  </div>
                  <div className="shrink-0 font-mono text-xs tabular-nums text-slate-500">
                    Step 0{cadenceIdx + 1} / 04
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </RevealBlock>
        </section>

        {/* Interactive FAQ Accordion */}
        <section id="faqs" className="scroll-mt-20 border-t border-slate-200 bg-white py-14 lg:py-18">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <RevealBlock>
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900">Frequently Asked Questions</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Answers on fixed service charges, offline payment proofs, and portal isolation across Bangladesh homes.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      href="/login"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100"
                    >
                      <Building2 className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" /> Homeowner Login
                    </Link>
                    <Link
                      href="/login"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100"
                    >
                      <Home className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" /> Tenant Login
                    </Link>
                  </div>
                </div>

                <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/40 lg:col-span-8">
                  {allFaqs.map((faq, idx) => {
                    const key = String(idx);
                    const isOpen = openFaqKey === key;
                    return (
                      <div key={faq.id} className="bg-white first:rounded-t-xl last:rounded-b-xl">
                        <button
                          type="button"
                          onClick={() => setOpenFaqKey(isOpen ? '' : key)}
                          aria-expanded={isOpen}
                          className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/70"
                        >
                          <span className="text-sm font-semibold text-slate-900 sm:text-base">{faq.question}</span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                              isOpen ? 'rotate-180 text-teal-700' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                              className="overflow-hidden"
                            >
                              <p className="px-5 pb-5 text-sm leading-relaxed text-slate-600">{faq.answer}</p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            </RevealBlock>
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="scroll-mt-20 border-t border-slate-200 bg-slate-50 py-10">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 sm:px-6 md:flex-row md:items-center">
            <div>
              <h2 className="text-base font-semibold text-slate-900 sm:text-lg">{contact?.title || 'Dhaka Support Desk'}</h2>
              <p className="mt-1 text-sm text-slate-600">
                {String((contact?.body as { address?: string })?.address || 'Road 71, Gulshan 2, Dhaka 1212, Bangladesh')}
                {' · '}
                {String((contact?.body as { hours?: string })?.hours || 'Sunday – Thursday, 9:00 AM – 6:00 PM BST')}
              </p>
            </div>
            <div className="text-sm text-slate-700">
              <span>{String((contact?.body as { email?: string })?.email || 'support@bashabari.bd')}</span>
              <span className="mx-2 text-slate-300">·</span>
              <span className="font-mono tabular-nums">
                {String((contact?.body as { phone?: string })?.phone || '+880 1700-000001')}
              </span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6">
          <span>© 2026 Bashabari Residential Systems. All amounts in BDT (Asia/Dhaka).</span>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/login" className="hover:text-slate-800">
              Portal Sign In
            </Link>
            <Link href="/admin/login" className="hover:text-slate-800">
              Platform Administration
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
