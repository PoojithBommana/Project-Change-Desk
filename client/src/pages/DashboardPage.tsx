import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '@/components/PageHeader';
import { QueryState } from '@/components/QueryState';
import { StatCard } from '@/components/StatCard';
import { StatusPill } from '@/components/StatusPill';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { fetchDashboard } from '@/services/api';
import { formatWhen, greeting } from '@/utils/format';

const ROLE_COPY = {
  DESIGNER: 'Upload a new brief and compare it with the previous one. A reviewer decides what is approved.',
  REVIEWER: 'Approve or reject each change. Marketing and Sales see it only after you approve.',
  MARKETING: 'Approved updates that change brochures, images, and the public story.',
  SALES: 'Approved updates that change dates, sizes, and what you can tell a buyer.',
};

export function DashboardPage() {
  const { user, organisation } = useAuth();
  const dashboard = useQuery({ queryKey: ['dashboard'], queryFn: fetchDashboard });
  if (!user) return null;

  return (
    <div>
      <PageHeader eyebrow={organisation?.name} title={greeting(user.name)} description={ROLE_COPY[user.role]} />
      <QueryState isLoading={dashboard.isLoading} isError={dashboard.isError} error={dashboard.error} onRetry={() => void dashboard.refetch()}>
        {dashboard.data ? (
          <div className="space-y-6">
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Projects" value={dashboard.data.projectCount} />
              <StatCard label="Brief versions" value={dashboard.data.documentVersionCount} />
              {dashboard.data.pendingReviewCount === null ? null : (
                <StatCard label="Waiting for review" value={dashboard.data.pendingReviewCount} hint={user.role === 'REVIEWER' ? <Link to="/reviews">Open the list</Link> : user.role === 'DESIGNER' ? <Link to="/pending">Still pending</Link> : 'Waiting for a reviewer'} />
              )}
              <StatCard label="Approved changes" value={dashboard.data.approvedChangeCount} hint={<Link to={user.role === 'MARKETING' ? '/marketing' : user.role === 'SALES' ? '/sales' : '/changes'}>See them</Link>} />
            </section>
            <section className="grid gap-6 lg:grid-cols-5">
              <Card className="lg:col-span-3">
                <h2 className="font-display text-2xl text-navy">Projects</h2>
                <div className="mt-4 space-y-3">
                  {dashboard.data.projects.length ? (
                    dashboard.data.projects.map((project) => (
                      <Link key={project.id} to={`/projects/${project.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 hover:bg-mist">
                        <span>
                          <span className="block font-medium text-navy">{project.name}</span>
                          <span className="text-sm text-slate-500">{project.projectCode} · {project.versionCount} versions</span>
                        </span>
                        <StatusPill status={project.status} />
                      </Link>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">No projects in this organisation yet.</p>
                  )}
                </div>
              </Card>
              <Card className="lg:col-span-2">
                <h2 className="font-display text-2xl text-navy">Recent activity</h2>
                <ul className="mt-4 space-y-3">
                  {dashboard.data.recentActivity.length ? (
                    dashboard.data.recentActivity.map((item) => (
                      <li key={`${item.kind}-${item.id}`}>
                        <p className="text-sm font-medium text-navy">{item.title}</p>
                        <p className="text-sm text-slate-500">{item.detail}</p>
                        <p className="text-xs text-slate-400">{formatWhen(item.at)}</p>
                      </li>
                    ))
                  ) : (
                    <li className="text-sm text-slate-500">Activity will appear here as briefs are uploaded and reviewed.</li>
                  )}
                </ul>
              </Card>
            </section>
          </div>
        ) : null}
      </QueryState>
    </div>
  );
}
