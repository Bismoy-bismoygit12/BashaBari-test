'use client';

import { useEffect, useState } from 'react';
import { ApiClientError, CmsSectionType, LanguageCode, ReminderChannel } from '@bashabari/shared';
import { webApi } from '@/lib/api';
import { StatusText } from '@/components/StatusText';

interface CmsRow {
  id: string;
  slug: string;
  sectionType: CmsSectionType;
  language: LanguageCode;
  status: string;
  displayOrder: number;
  visible: boolean;
  publishedVersion: number | null;
  draftTitle: string;
  draftBody: Record<string, unknown>;
  draftImage: string | null;
  draftAlt: string | null;
  draftSeoTitle: string | null;
  draftSeoDesc: string | null;
  publishedTitle: string | null;
  publishedAt: string | null;
  updatedAt: string;
}

interface CmsRevisionRow {
  id: string;
  version: number;
  action: string;
  title: string;
  createdAt: string;
  editor: { fullName: string; email: string } | null;
}

interface NotificationTemplateRow {
  id: string;
  templateKey: string;
  channel: ReminderChannel;
  language: LanguageCode;
  subject: string | null;
  body: string;
  updatedAt: string;
}

const ALLOWED_TOKENS = [
  'tenantName',
  'homeownerName',
  'homeId',
  'propertyName',
  'unitCode',
  'billingPeriod',
  'invoiceNumber',
  'totalAmountBdt',
  'remainingAmountBdt',
  'dueDate',
  'actionUrl',
  'receiptNumber',
];

export default function AdminCmsPage() {
  const [tab, setTab] = useState<'cms' | 'templates'>('cms');
  const [langFilter, setLangFilter] = useState<'ALL' | 'EN' | 'BN'>('ALL');
  const [items, setItems] = useState<CmsRow[]>([]);
  const [templates, setTemplates] = useState<NotificationTemplateRow[]>([]);
  const [revisions, setRevisions] = useState<CmsRevisionRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    slug: 'home-hero',
    sectionType: CmsSectionType.HERO,
    language: LanguageCode.EN,
    title: '',
    bodyJsonText: '{\n  "eyebrow": "DHAKA · CHATTOGRAM · SYLHET",\n  "subtitle": ""\n}',
    imageUrl: '',
    imageAlt: '',
    seoTitle: '',
    seoDescription: '',
    displayOrder: 1,
    visible: true,
  });

  const [tplForm, setTplForm] = useState({
    templateKey: 'RENT_REMINDER',
    channel: ReminderChannel.SMS,
    language: LanguageCode.EN,
    subject: '',
    body: 'Bashabari: Rent BDT {{remainingAmountBdt}} due {{dueDate}} for {{homeId}}. Pay or propose date: {{actionUrl}}',
  });

  async function loadAll() {
    try {
      const qs = langFilter === 'ALL' ? '' : `?lang=${langFilter}`;
      const [cmsRes, tplRes] = await Promise.all([
        webApi.get<{ items: CmsRow[] }>(`/admin/cms${qs}`),
        webApi.get<{ templates: NotificationTemplateRow[] }>('/admin/templates'),
      ]);
      setItems(cmsRes.items);
      setTemplates(tplRes.templates);
      if (cmsRes.items.length > 0 && !selectedId) {
        selectEntry(cmsRes.items[0]);
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load CMS content.');
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [langFilter]);

  async function selectEntry(row: CmsRow) {
    setSelectedId(row.id);
    setForm({
      slug: row.slug,
      sectionType: row.sectionType,
      language: row.language,
      title: row.draftTitle,
      bodyJsonText: JSON.stringify(row.draftBody || {}, null, 2),
      imageUrl: row.draftImage || '',
      imageAlt: row.draftAlt || '',
      seoTitle: row.draftSeoTitle || '',
      seoDescription: row.draftSeoDesc || '',
      displayOrder: row.displayOrder,
      visible: row.visible,
    });
    try {
      const res = await webApi.get<{ revisions: CmsRevisionRow[] }>(`/admin/cms/${row.id}/revisions`);
      setRevisions(res.revisions);
    } catch {
      setRevisions([]);
    }
  }

  function startNewEntry() {
    setSelectedId(null);
    setRevisions([]);
    setForm({
      slug: 'new-guide-page',
      sectionType: CmsSectionType.PAGE,
      language: LanguageCode.EN,
      title: 'New Guide Page',
      bodyJsonText: '{\n  "intro": "Enter clear bilingual guidance here.",\n  "details": ""\n}',
      imageUrl: '',
      imageAlt: '',
      seoTitle: '',
      seoDescription: '',
      displayOrder: 10,
      visible: true,
    });
  }

  async function handleSaveDraft(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    let parsedBody: Record<string, unknown>;
    try {
      parsedBody = JSON.parse(form.bodyJsonText) as Record<string, unknown>;
    } catch {
      setError('Body JSON must be valid JSON object.');
      return;
    }

    setSaving(true);
    try {
      const res = await webApi.post<{ content: CmsRow }>('/admin/cms', {
        slug: form.slug.trim(),
        sectionType: form.sectionType,
        language: form.language,
        title: form.title.trim(),
        bodyJson: parsedBody,
        imageUrl: form.imageUrl.trim(),
        imageAlt: form.imageAlt.trim(),
        seoTitle: form.seoTitle.trim(),
        seoDescription: form.seoDescription.trim(),
        displayOrder: Number(form.displayOrder) || 0,
        visible: form.visible,
      });
      setNotice('Draft saved without overwriting the live published version.');
      await loadAll();
      selectEntry(res.content);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to save draft.');
    } finally {
      setSaving(false);
    }
  }

  async function handlePublishAction(action: 'publish' | 'unpublish') {
    if (!selectedId) {
      setError('Save the draft first before publishing or unpublishing.');
      return;
    }
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const res = await webApi.post<{ content: CmsRow }>(`/admin/cms/${selectedId}/${action}`, {});
      setNotice(action === 'publish' ? 'Draft published to live site.' : 'Content unpublished from public view.');
      await loadAll();
      selectEntry(res.content);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : `Failed to ${action}.`);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveTemplate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      await webApi.put('/admin/templates', {
        templateKey: tplForm.templateKey.trim(),
        channel: tplForm.channel,
        language: tplForm.language,
        subject: tplForm.subject.trim() || undefined,
        body: tplForm.body,
      });
      setNotice('Notification template saved and audited.');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to save template.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Website CMS &amp; Notification Templates</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage bilingual EN/BN public pages, save drafts privately before publishing, and customize approved reminder templates.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setTab('cms')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              tab === 'cms' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Public Website CMS
          </button>
          <button
            type="button"
            onClick={() => setTab('templates')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              tab === 'templates' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Notification Templates
          </button>
        </div>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {notice && <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">{notice}</div>}

      {tab === 'cms' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {(['ALL', 'EN', 'BN'] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLangFilter(l)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                      langFilter === l ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={startNewEntry}
                className="rounded-md bg-teal-700 px-3 py-1 text-xs font-medium text-white hover:bg-teal-800"
              >
                New Entry
              </button>
            </div>

            <div className="max-h-[560px] space-y-2 overflow-y-auto">
              {items.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => selectEntry(row)}
                  className={`w-full rounded-lg border p-3 text-left transition ${
                    selectedId === row.id ? 'border-teal-700 bg-teal-50/40' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-800">{row.slug}</span>
                    <span className="text-xs font-medium text-slate-500">{row.language}</span>
                  </div>
                  <p className="mt-1 truncate text-xs font-medium text-slate-900">{row.draftTitle}</p>
                  <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                    <span>{row.sectionType}</span>
                    <StatusText status={row.status} />
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-8">
            <form onSubmit={handleSaveDraft} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="text-base font-semibold text-slate-900">
                  {selectedId ? 'Edit Draft Content' : 'Create CMS Draft'}
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`/p/${encodeURIComponent(form.slug)}?preview=1&lang=${form.language}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Open Protected Preview
                  </a>
                  {selectedId && (
                    <>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handlePublishAction('publish')}
                        className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                      >
                        Publish Live
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handlePublishAction('unpublish')}
                        className="rounded-md border border-red-300 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        Unpublish
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Slug</label>
                  <input
                    required
                    value={form.slug}
                    onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Section Type</label>
                  <select
                    value={form.sectionType}
                    onChange={(e) => setForm((f) => ({ ...f, sectionType: e.target.value as CmsSectionType }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  >
                    {Object.values(CmsSectionType).map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Language</label>
                  <select
                    value={form.language}
                    onChange={(e) => setForm((f) => ({ ...f, language: e.target.value as LanguageCode }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value={LanguageCode.EN}>English (EN)</option>
                    <option value={LanguageCode.BN}>Bangla (BN)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Draft Title</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Structured Body JSON</label>
                <textarea
                  rows={6}
                  value={form.bodyJsonText}
                  onChange={(e) => setForm((f) => ({ ...f, bodyJsonText: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Image Path or URL</label>
                  <input
                    value={form.imageUrl}
                    onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                    placeholder="/src/assets/images/..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Image Alt Text</label>
                  <input
                    value={form.imageAlt}
                    onChange={(e) => setForm((f) => ({ ...f, imageAlt: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">SEO Title</label>
                  <input
                    value={form.seoTitle}
                    onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Display Order &amp; Visibility</label>
                  <div className="mt-1 flex items-center gap-3">
                    <input
                      type="number"
                      value={form.displayOrder}
                      onChange={(e) => setForm((f) => ({ ...f, displayOrder: Number(e.target.value) }))}
                      className="w-24 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <label className="flex items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={form.visible}
                        onChange={(e) => setForm((f) => ({ ...f, visible: e.target.checked }))}
                      />
                      Visible on public site
                    </label>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Draft'}
              </button>
            </form>

            {revisions.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="text-sm font-semibold text-slate-900">Revision History</h3>
                <div className="mt-3 divide-y divide-slate-100 text-xs">
                  {revisions.map((rev) => (
                    <div key={rev.id} className="flex items-center justify-between py-2">
                      <div>
                        <span className="font-mono font-semibold text-slate-800">v{rev.version}</span>{' '}
                        <span className="text-slate-600">· {rev.action} · {rev.title}</span>
                      </div>
                      <span className="tabular-nums text-slate-400">
                        {rev.editor?.fullName || 'Admin'} · {new Date(rev.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-5">
            <h2 className="text-sm font-semibold text-slate-900">Existing Templates</h2>
            <div className="max-h-[480px] space-y-2 overflow-y-auto">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() =>
                    setTplForm({
                      templateKey: tpl.templateKey,
                      channel: tpl.channel,
                      language: tpl.language,
                      subject: tpl.subject || '',
                      body: tpl.body,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 p-3 text-left hover:bg-slate-50"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                    <span className="font-mono">{tpl.templateKey}</span>
                    <span>
                      {tpl.channel} · {tpl.language}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{tpl.body}</p>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSaveTemplate} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <h2 className="text-base font-semibold text-slate-900">Edit Notification Template</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">Template Key</label>
                <input
                  required
                  value={tplForm.templateKey}
                  onChange={(e) => setTplForm((f) => ({ ...f, templateKey: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Channel</label>
                <select
                  value={tplForm.channel}
                  onChange={(e) => setTplForm((f) => ({ ...f, channel: e.target.value as ReminderChannel }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value={ReminderChannel.EMAIL}>EMAIL</option>
                  <option value={ReminderChannel.SMS}>SMS</option>
                  <option value={ReminderChannel.WHATSAPP}>WHATSAPP</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Language</label>
                <select
                  value={tplForm.language}
                  onChange={(e) => setTplForm((f) => ({ ...f, language: e.target.value as LanguageCode }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value={LanguageCode.EN}>EN</option>
                  <option value={LanguageCode.BN}>BN</option>
                </select>
              </div>
            </div>

            {tplForm.channel === ReminderChannel.EMAIL && (
              <div>
                <label className="block text-xs font-medium text-slate-700">Email Subject</label>
                <input
                  value={tplForm.subject}
                  onChange={(e) => setTplForm((f) => ({ ...f, subject: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700">Message Body</label>
              <textarea
                rows={4}
                required
                value={tplForm.body}
                onChange={(e) => setTplForm((f) => ({ ...f, body: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <p className="mt-2 text-xs text-slate-500">
                Allowed placeholders: {ALLOWED_TOKENS.map((t) => `{{${t}}}`).join(', ')}
              </p>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Template'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
