'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { webApi } from '@/lib/api';

interface CmsPageDto {
  slug: string;
  language: string;
  status: string;
  isPreview: boolean;
  title: string;
  body: Record<string, unknown>;
  imageUrl?: string | null;
  imageAlt?: string | null;
}

function DynamicCmsContent() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const [page, setPage] = useState<CmsPageDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const lang = searchParams.get('lang') === 'BN' ? 'BN' : 'EN';
  const preview = searchParams.get('preview') === '1';

  useEffect(() => {
    setLoading(true);
    webApi
      .get<{ page: CmsPageDto }>(`/public/cms/${encodeURIComponent(params.slug)}?lang=${lang}${preview ? '&preview=1' : ''}`)
      .then((res) => {
        setPage(res.page);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Page not available.');
      })
      .finally(() => setLoading(false));
  }, [params.slug, lang, preview]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link href="/" className="text-lg font-bold text-slate-900">
            Bashabari
          </Link>
          <Link href="/login" className="text-sm font-medium text-teal-700 hover:underline">
            Sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-12">
        {loading ? (
          <p className="text-sm text-slate-500">Loading content...</p>
        ) : error || !page ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8">
            <h1 className="text-xl font-semibold text-slate-900">Content Unavailable</h1>
            <p className="mt-2 text-sm text-slate-600">{error || 'This page is not published.'}</p>
            <Link href="/" className="mt-4 inline-block text-sm font-medium text-teal-700 hover:underline">
              Return to homepage
            </Link>
          </div>
        ) : (
          <article className="rounded-xl border border-slate-200 bg-white p-8">
            <p className="text-xs font-medium text-slate-500">
              {page.language} · {page.isPreview ? 'Protected Admin Preview (Draft)' : 'Published'}
            </p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">{page.title}</h1>
            {page.imageUrl && (
              <img
                src={page.imageUrl}
                alt={page.imageAlt || page.title}
                referrerPolicy="no-referrer"
                className="mt-6 h-72 w-full rounded-lg object-cover"
              />
            )}
            <div className="mt-6 space-y-3 text-base leading-relaxed text-slate-700">
              {Object.entries(page.body).map(([key, val]) => (
                <div key={key}>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{key}</p>
                  <p className="mt-1 whitespace-pre-wrap">{typeof val === 'string' ? val : JSON.stringify(val, null, 2)}</p>
                </div>
              ))}
            </div>
          </article>
        )}
      </main>
    </div>
  );
}

export default function DynamicCmsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading...</div>}>
      <DynamicCmsContent />
    </Suspense>
  );
}

