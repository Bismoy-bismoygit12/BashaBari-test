'use client';

import { useEffect, useState } from 'react';
import { ApiClientError } from '@bashabari/shared';
import { webApi } from '@/lib/api';
import { StatusText } from '@/components/StatusText';

interface AuditLogRow {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  reason: string | null;
  metadataJson: Record<string, unknown> | null;
  createdAt: string;
  actor: { fullName: string; email: string | null } | null;
}

interface WorkerJobRow {
  id: string;
  jobType: string;
  occurrenceKey: string;
  status: string;
  attempts: number;
  maxAttempts: number;
  lastError: string | null;
  nextRunAt: string;
  completedAt: string | null;
}

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [jobs, setJobs] = useState<WorkerJobRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const [auditRes, jobRes] = await Promise.all([
        webApi.get<{ logs: AuditLogRow[] }>('/admin/audit-logs'),
        webApi.get<{ jobs: WorkerJobRow[] }>('/admin/worker-jobs'),
      ]);
      setLogs(auditRes.logs);
      setJobs(jobRes.jobs);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load audit logs and worker jobs.');
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function runBatch() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await webApi.post<{ claimed: number; completed: number; failed: number }>('/admin/worker-jobs/run-batch', {});
      setNotice(`Worker batch processed: ${res.claimed} claimed, ${res.completed} completed, ${res.failed} failed.`);
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to run worker batch.');
    } finally {
      setBusy(false);
    }
  }

  async function replayJob(id: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await webApi.post(`/admin/worker-jobs/${id}/replay`, {});
      setNotice('Job re-queued as PENDING for immediate execution.');
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to replay job.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Audit Log &amp; Durable Worker Queue</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track administrative moderation/CMS actions and inspect or replay MySQL-backed background jobs.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={runBatch}
          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          Run Due Worker Batch Now
        </button>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {notice && <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">{notice}</div>}

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Durable Worker Jobs</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-6 py-3 font-medium">Job Type</th>
                <th className="px-4 py-3 font-medium">Occurrence Key</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Attempts</th>
                <th className="px-4 py-3 font-medium">Last Error</th>
                <th className="px-6 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-6 text-slate-500">
                    No worker jobs recorded yet.
                  </td>
                </tr>
              ) : (
                jobs.map((job) => (
                  <tr key={job.id}>
                    <td className="px-6 py-3 font-semibold text-slate-900">{job.jobType}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">{job.occurrenceKey}</td>
                    <td className="px-4 py-3">
                      <StatusText status={job.status} />
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {job.attempts} / {job.maxAttempts}
                    </td>
                    <td className="px-4 py-3 text-red-700">{job.lastError || '—'}</td>
                    <td className="px-6 py-3 text-right">
                      {job.status !== 'COMPLETED' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => replayJob(job.id)}
                          className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Replay
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Administrative Audit Trail</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-6 py-3 font-medium">Timestamp</th>
                <th className="px-4 py-3 font-medium">Actor</th>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Target</th>
                <th className="px-6 py-3 font-medium">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-6 text-slate-500">
                    No audit log entries recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-6 py-3 tabular-nums text-slate-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{log.actor?.fullName || 'System'}</td>
                    <td className="px-4 py-3 font-mono text-slate-800">{log.action}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">
                      {log.targetType}:{log.targetId.slice(0, 10)}
                    </td>
                    <td className="px-6 py-3 text-slate-600">{log.reason || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
