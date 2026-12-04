import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCheck, FileText, FolderKanban, Hourglass } from 'lucide-react';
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
              <StatCard label="Active projects" value={dashboard.data.projectCount} icon={<FolderKanban className="h-4 w-4" />} />
              <StatCard label="Brief versions" value={dashboard.data.documentVersionCount} icon={<FileText className="h-4 w-4" />} />
              {dashboard.data.pendingReviewCount === null ? null : (
                <StatCard label="Waiting for review" value={dashboard.data.pendingReviewCount} icon={<Hourglass className="h-4 w-4" />} hint={user.role === 'REVIEWER' ? <Link className="text-[#2f6fed]" to="/reviews">Open the list</Link> : user.role === 'DESIGNER' ? <Link className="text-[#2f6fed]" to="/pending">Still pending</Link> : 'Waiting for a reviewer'} />
              )}
              <StatCard label="Approved changes" value={dashboard.data.approvedChangeCount} icon={<CheckCheck className="h-4 w-4" />} hint={<Link className="text-[#2f6fed]" to={user.role === 'MARKETING' ? '/marketing' : user.role === 'SALES' ? '/sales' : '/changes'}>See them</Link>} />
            </section>
            <section className="grid gap-6 lg:grid-cols-5">
              <Card className="lg:col-span-3">
                <h2 className="text-lg font-semibold text-navy">Projects</h2>
                <div className="mt-4 overflow-x-auto">
                  {dashboard.data.projects.length ? (
                    <table className="w-full min-w-[28rem] text-left text-sm">
                      <thead className="text-xs font-medium text-slate-400">
                        <tr>
                          <th className="pb-3 font-medium">Name</th>
                          <th className="pb-3 font-medium">Code</th>
                          <th className="pb-3 font-medium">Briefs</th>
                          <th className="pb-3 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dashboard.data.projects.map((project) => (
                          <tr key={project.id} className="border-t border-line">
                            <td className="py-3">
                              <Link className="font-medium text-navy hover:text-[#2f6fed]" to={`/projects/${project.id}`}>{project.name}</Link>
                            </td>
                            <td className="py-3 text-slate-500">{project.projectCode}</td>
                            <td className="py-3 text-slate-500">{project.versionCount}</td>
                            <td className="py-3"><StatusPill status={project.status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="text-sm text-slate-500">No projects in this organisation yet.</p>
                  )}
                </div>
              </Card>
              <Card className="lg:col-span-2">
                <h2 className="text-lg font-semibold text-navy">Recent activity</h2>
                <ul className="mt-4 space-y-3">
                  {dashboard.data.recentActivity.length ? (
                    dashboard.data.recentActivity.map((item) => (
                      <li key={`${item.kind}-${item.id}`} className="rounded-2xl bg-[#f4f7fb] px-3 py-3">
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
