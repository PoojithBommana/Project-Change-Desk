import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ImpactBadge } from '@/components/ImpactBadge';
import { StatusPill } from '@/components/StatusPill';
import { fetchHistory } from '@/services/api';
import type { ChangeRecord } from '@/types/models';
import { formatConfidence, formatWhen } from '@/utils/format';
import { cn } from '@/utils/cn';
import { QueryState } from '@/components/QueryState';

const borders = {
  EXPLICIT: 'border-l-emerald-600',
  INFERRED: 'border-l-amber-500',
  UNCERTAIN: 'border-l-stone-400',
};

function DecisionHistory({ changeId }: { changeId: string }) {
  const history = useQuery({ queryKey: ['history', changeId], queryFn: () => fetchHistory(changeId) });
  return (
    <QueryState isLoading={history.isLoading} isError={history.isError} error={history.error} onRetry={() => void history.refetch()}>
      {history.data?.length ? (
        <ol className="mt-3 space-y-3">
          {history.data.map((item) => (
            <li key={item.id} className="rounded-xl bg-mist px-3 py-3 text-sm">
              <p className="font-medium text-navy">
                {item.decision === 'APPROVED' ? 'Approved' : 'Rejected'} by {item.reviewer.name}
              </p>
              <p className="text-slate-500">{formatWhen(item.decidedAt)}</p>
              {item.comment ? <p className="mt-1 text-slate-700">{item.comment}</p> : null}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 text-sm text-slate-500">No decision has been recorded.</p>
      )}
    </QueryState>
  );
}

export function ChangeCard({ change, actions }: { change: ChangeRecord; actions?: ReactNode }) {
  const [showHistory, setShowHistory] = useState(false);
  const confidence = formatConfidence(change.confidence);
  return (
    <article id={`change-${change.id}`} className={cn('rounded-3xl border border-l-4 border-line bg-white p-5 shadow-card sm:p-6', borders[change.impactType])}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">
            {change.project ? `${change.project.name} · ${change.project.projectCode}` : 'Change'}
          </p>
          <h3 className="mt-1 font-display text-2xl tracking-tight text-navy">{change.fieldName}</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          <ImpactBadge impact={change.impactType} />
          <StatusPill status={change.status} />
        </div>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl bg-[#f8f1ee] p-4">
          <p className="text-xs font-semibold text-[#8a5348]">Was</p>
          <p className="mt-1 text-sm text-ink">{change.oldValue}</p>
        </div>
        <div className="rounded-2xl bg-[#eef6f1] p-4">
          <p className="text-xs font-semibold text-[#1f6b45]">Now</p>
          <p className="mt-1 text-sm text-ink">{change.newValue}</p>
        </div>
      </div>
      <details className="mt-4 rounded-2xl border border-line bg-mist px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium text-navy">Where this is written</summary>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <p className="text-sm leading-6 text-slate-700">
            <span className="block text-xs font-medium text-slate-500">Old brief</span>
            {change.oldEvidence}
          </p>
          <p className="text-sm leading-6 text-slate-700">
            <span className="block text-xs font-medium text-slate-500">New brief</span>
            {change.newEvidence}
          </p>
        </div>
      </details>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {change.affectedDepartments.map((department) => (
          <span key={department} className="rounded-full border border-line px-2.5 py-1 text-xs font-semibold text-navy">
            {department === 'MARKETING' ? 'Marketing' : 'Sales'}
          </span>
        ))}
        {confidence ? <span className="text-xs text-slate-500">{confidence}</span> : null}
      </div>
      <p className="mt-4 rounded-xl border border-dashed border-line px-3 py-3 text-sm leading-6 text-slate-700">
        <span className="font-semibold text-navy">What to do. </span>
        {change.suggestedAction}
      </p>
      {change.approval ? (
        <p className="mt-3 text-sm text-slate-600">
          {change.approval.decision === 'APPROVED' ? 'Approved' : 'Rejected'} by {change.approval.reviewerName} on {formatWhen(change.approval.decidedAt)}
          {change.approval.comment ? ` — ${change.approval.comment}` : ''}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {actions}
        <button type="button" className="text-sm font-medium text-navy underline-offset-4 hover:underline" onClick={() => setShowHistory((open) => !open)}>
          {showHistory ? 'Hide decision history' : 'Decision history'}
        </button>
      </div>
      {showHistory ? <DecisionHistory changeId={change.id} /> : null}
    </article>
  );
}
