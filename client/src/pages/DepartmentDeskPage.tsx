import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { QueryState } from '@/components/QueryState';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { fetchApproved, fetchProjects } from '@/services/api';
import type { ChangeRecord, Department, ProjectSummary } from '@/types/models';
import { formatWhen } from '@/utils/format';
import { readTracked, writeTracked } from '@/utils/tracking';

const COPY: Record<Department, { eyebrow: string; title: string; description: string; actionLabel: string; empty: string }> = {
  MARKETING: {
    eyebrow: 'Marketing',
    title: 'Marketing desk',
    description: 'The current facts on each project, and the marketing action to take. Alerts live on the Alerts page. The full change record is under Approved.',
    actionLabel: 'Suggested marketing action',
    empty: 'No approved marketing update is on this project yet.',
  },
  SALES: {
    eyebrow: 'Sales',
    title: 'Sales desk',
    description: 'The current facts on each project, and the sales action to take. Alerts live on the Alerts page. The full change record is under Approved.',
    actionLabel: 'Suggested sales action',
    empty: 'No approved sales update is on this project yet.',
  },
};

function suggestedAction(change: ChangeRecord, department: Department) {
  const stored = change.suggestedAction.trim();
  if (department === 'MARKETING' && /market/i.test(stored)) return stored;
  if (department === 'SALES' && /sales/i.test(stored)) return stored;
  const team = department === 'MARKETING' ? 'marketing materials' : 'sales collateral';
  return `Update ${team} so ${change.fieldName.toLowerCase()} shows “${change.newValue}” instead of “${change.oldValue}”.`;
}

function latestFacts(changes: ChangeRecord[]) {
  const facts = new Map<string, ChangeRecord>();
  for (const change of changes) {
    const current = facts.get(change.fieldName);
    const nextTime = change.approval?.decidedAt ?? change.createdAt;
    const currentTime = current ? (current.approval?.decidedAt ?? current.createdAt) : '';
    if (!current || nextTime > currentTime) facts.set(change.fieldName, change);
  }
  return [...facts.values()];
}

export function DepartmentDeskPage({ department }: { department: Department }) {
  const copy = COPY[department];
  const { user } = useAuth();
  const changes = useQuery({ queryKey: ['approved', department], queryFn: () => fetchApproved({}) });
  const projects = useQuery({ queryKey: ['projects', ''], queryFn: () => fetchProjects() });
  const [tracked, setTracked] = useState<string[]>(() => (user ? readTracked(user.id) : []));
  const approved = changes.data ?? [];
  const byProject = new Map<string, ChangeRecord[]>();
  for (const change of approved) {
    const list = byProject.get(change.projectId) ?? [];
    list.push(change);
    byProject.set(change.projectId, list);
  }

  function toggleTracked(changeId: string) {
    if (!user) return;
    const next = tracked.includes(changeId) ? tracked.filter((id) => id !== changeId) : [...tracked, changeId];
    writeTracked(user.id, next);
    setTracked(next);
  }

  return (
    <div>
      <PageHeader eyebrow={copy.eyebrow} title={copy.title} description={copy.description} />
      <QueryState
        isLoading={changes.isLoading || projects.isLoading}
        isError={changes.isError || projects.isError}
        error={changes.error ?? projects.error}
        onRetry={() => {
          void changes.refetch();
          void projects.refetch();
        }}
      >
        <div className="space-y-8">
          <section className="space-y-4">
            <h2 className="font-display text-2xl tracking-tight text-navy">What the project says now</h2>
            {(projects.data ?? []).map((project) => (
              <ProjectFacts key={project.id} project={project} facts={latestFacts(byProject.get(project.id) ?? [])} empty={copy.empty} />
            ))}
            {projects.data?.length ? null : <EmptyState title="No projects" body="Projects for this organisation will appear here." />}
          </section>
          <section className="space-y-4">
            <h2 className="font-display text-2xl tracking-tight text-navy">{copy.actionLabel}s</h2>
            {approved.length ? (
              approved.map((change) => (
                <Card key={change.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm text-slate-500">
                        {change.project ? `${change.project.name} · ${change.project.projectCode}` : 'Project'} · {change.fieldName}
                      </p>
                      <p className="mt-2 text-sm leading-6 text-slate-700">{suggestedAction(change, department)}</p>
                    </div>
                    <Button size="sm" variant={tracked.includes(change.id) ? 'secondary' : 'primary'} onClick={() => toggleTracked(change.id)}>
                      {tracked.includes(change.id) ? 'Tracked' : 'Track'}
                    </Button>
                  </div>
                </Card>
              ))
            ) : (
              <EmptyState title="No actions yet" body="A suggested action appears here after a reviewer approves a relevant change." />
            )}
          </section>
        </div>
      </QueryState>
    </div>
  );
}

function ProjectFacts({ project, facts, empty }: { project: ProjectSummary; facts: ChangeRecord[]; empty: string }) {
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{project.projectCode}</p>
          <h3 className="font-display text-2xl tracking-tight text-navy">
            <Link to={`/projects/${project.id}`} className="hover:underline">{project.name}</Link>
          </h3>
          {project.description ? <p className="mt-1 text-sm leading-6 text-slate-600">{project.description}</p> : null}
        </div>
        <p className="text-xs text-slate-500">{project.versionCount} versions</p>
      </div>
      {facts.length ? (
        <dl className="mt-4 divide-y divide-line">
          {facts.map((fact) => (
            <div key={fact.id} className="grid gap-1 py-3 sm:grid-cols-[11rem_1fr] sm:gap-4">
              <dt className="text-sm font-medium text-navy">{fact.fieldName}</dt>
              <dd className="text-sm text-slate-700">
                {fact.newValue}
                <span className="mt-1 block text-xs text-slate-500">Previously {fact.oldValue} · approved {formatWhen(fact.approval?.decidedAt ?? fact.createdAt)}</span>
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-4 text-sm text-slate-500">{empty}</p>
      )}
    </Card>
  );
}
