import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { BookmarkCheck, Building2, CheckCheck, Sparkles } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { QueryState } from '@/components/QueryState';
import { StatCard } from '@/components/StatCard';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { fetchApproved, fetchProjects } from '@/services/api';
import type { ChangeRecord, Department, ProjectSummary } from '@/types/models';
import { formatWhen } from '@/utils/format';
import { outlookFor } from '@/utils/likelyEffect';
import { readTracked, writeTracked } from '@/utils/tracking';

const COPY: Record<Department, { eyebrow: string; title: string; description: string; actionLabel: string; empty: string }> = {
  MARKETING: {
    eyebrow: 'Marketing',
    title: 'Marketing desk',
    description: 'Approved facts for brochures, images, and the public story. The effect line is an inference from the change, not a measured result.',
    actionLabel: 'Actions to take',
    empty: 'No approved marketing update is on this development yet.',
  },
  SALES: {
    eyebrow: 'Sales',
    title: 'Sales desk',
    description: 'Approved facts for dates, sizes, and buyer conversations. The effect line is an inference from the change, not a measured result.',
    actionLabel: 'Actions to take',
    empty: 'No approved sales update is on this development yet.',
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
  const projectList = projects.data ?? [];
  const byProject = useMemo(() => {
    const map = new Map<string, ChangeRecord[]>();
    for (const change of approved) {
      const list = map.get(change.projectId) ?? [];
      list.push(change);
      map.set(change.projectId, list);
    }
    return map;
  }, [approved]);
  const factsByProject = useMemo(
    () => projectList.map((project) => ({ project, facts: latestFacts(byProject.get(project.id) ?? []) })),
    [projectList, byProject],
  );
  const updatedDevelopments = factsByProject.filter((item) => item.facts.length > 0).length;
  const currentFacts = factsByProject.reduce((total, item) => total + item.facts.length, 0);
  const trackedCount = approved.filter((change) => tracked.includes(change.id)).length;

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
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Approved updates" value={approved.length} icon={<CheckCheck className="h-4 w-4" />} hint="Reviewer decisions for this desk" />
            <StatCard label="Developments updated" value={updatedDevelopments} icon={<Building2 className="h-4 w-4" />} hint={`${projectList.length} in this organisation`} />
            <StatCard label="Current facts" value={currentFacts} icon={<Sparkles className="h-4 w-4" />} hint="Latest approved value for each item" />
            <StatCard label="Tracked" value={trackedCount} icon={<BookmarkCheck className="h-4 w-4" />} hint="Saved on this browser" />
          </section>

          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-navy">What the development says now</h2>
              <p className="mt-1 text-sm text-slate-500">Only the latest approved value is shown for each item.</p>
            </div>
            {factsByProject.map(({ project, facts }) => (
              <ProjectFacts key={project.id} project={project} facts={facts} empty={copy.empty} department={department} />
            ))}
            {projectList.length ? null : <EmptyState title="No developments" body="Projects for this organisation will appear here." />}
          </section>

          <section className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold text-navy">{copy.actionLabel}</h2>
              <p className="mt-1 text-sm text-slate-500">Track an item once the materials or the buyer story have been updated.</p>
            </div>
            {approved.length ? (
              <Card className="divide-y divide-line p-0 sm:p-0">
                {approved.map((change) => (
                  <div key={change.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-navy">
                        {change.project?.name ?? 'Project'}
                        <span className="font-medium text-slate-400"> · {change.fieldName}</span>
                      </p>
                      <p className="mt-1 text-sm leading-6 text-slate-600">{suggestedAction(change, department)}</p>
                    </div>
                    <Button size="sm" variant={tracked.includes(change.id) ? 'secondary' : 'primary'} onClick={() => toggleTracked(change.id)}>
                      {tracked.includes(change.id) ? 'Tracked' : 'Track'}
                    </Button>
                  </div>
                ))}
              </Card>
            ) : (
              <EmptyState title="No actions yet" body="A suggested action appears here after a reviewer approves a relevant change." />
            )}
          </section>
        </div>
      </QueryState>
    </div>
  );
}

function ProjectFacts({ project, facts, empty, department }: { project: ProjectSummary; facts: ChangeRecord[]; empty: string; department: Department }) {
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">{project.projectCode}</p>
          <h3 className="mt-1 text-xl font-semibold tracking-tight text-navy">
            <Link to={`/projects/${project.id}`} className="hover:text-[#2f6fed]">{project.name}</Link>
          </h3>
        </div>
        <p className="rounded-full bg-[#f4f7fb] px-3 py-1 text-xs font-medium text-slate-500">
          {facts.length ? `${facts.length} current ${facts.length === 1 ? 'fact' : 'facts'}` : 'No updates'}
        </p>
      </div>
      {facts.length ? (
        <div className="mt-4 space-y-3">
          {facts.map((fact) => (
            <div key={fact.id} className="rounded-2xl bg-[#f4f7fb] px-4 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-navy">{fact.fieldName}</p>
                <p className="text-xs text-slate-400">Approved {formatWhen(fact.approval?.decidedAt ?? fact.createdAt)}</p>
              </div>
              <p className="mt-1 text-base font-semibold text-navy">{fact.newValue}</p>
              <p className="text-xs text-slate-500">Was {fact.oldValue}</p>
              <p className="mt-2 text-sm leading-6 text-[#245ad0]">{outlookFor(fact, department)}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-500">{empty}</p>
      )}
    </Card>
  );
}
