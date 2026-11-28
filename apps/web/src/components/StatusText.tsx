import { CheckCircle2, AlertCircle, Clock, MinusCircle } from 'lucide-react';

export function StatusText({ status, label }: { status: string; label?: string }) {
  const s = status.toUpperCase();
  const display = label || status.replace(/_/g, ' ');

  if (['PAID', 'ACTIVE', 'CONFIRMED', 'APPROVED', 'RESOLVED', 'COMPLETED', 'DELIVERED', 'PUBLISHED'].includes(s)) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{display}</span>
      </span>
    );
  }
  if (['OVERDUE', 'FAILED', 'SUSPENDED', 'DECLINED', 'EXHAUSTED', 'REJECTED', 'MISSED'].includes(s)) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{display}</span>
      </span>
    );
  }
  if (['PARTIALLY_PAID', 'PENDING', 'PROPOSED', 'IN_PROGRESS', 'RETRYING', 'PENDING_CONFIRMATION', 'REVISION_REQUESTED', 'DRAFT'].includes(s)) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{display}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
      <MinusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{display}</span>
    </span>
  );
}
