import { useDeferredValue, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChangeCard } from '@/components/ChangeCard';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { QueryState } from '@/components/QueryState';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { fetchApproved, fetchProjects } from '@/services/api';

export function ApprovedChangesPage() {
  const { user } = useAuth();
  const locked = user?.role === 'MARKETING' || user?.role === 'SALES';
  const [projectId, setProjectId] = useState('');
  const [department, setDepartment] = useState('');
  const [search, setSearch] = useState('');
  const deferred = useDeferredValue(search);
  const projects = useQuery({ queryKey: ['projects', ''], queryFn: () => fetchProjects() });
  const changes = useQuery({
    queryKey: ['approved', { projectId, department: locked ? user?.role : department, q: deferred }],
    queryFn: () =>
      fetchApproved({
        projectId: projectId || undefined,
        department: locked ? undefined : department || undefined,
        q: deferred || undefined,
      }),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Register"
        title="Approved changes"
        description={
          locked
            ? 'Each change a reviewer has approved for your work. Current project facts and the action to take are on your desk.'
            : 'Changes a reviewer has approved. Pending and rejected items stay off this list.'
        }
      />
      <div className={`mb-5 grid gap-3 ${locked ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
        <label className="text-sm font-medium text-navy">
          Search
          <Input className="mt-1" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Field, value, or action" />
        </label>
        <label className="text-sm font-medium text-navy">
          Project
          <Select className="mt-1" value={projectId} onChange={(event) => setProjectId(event.target.value)}>
            <option value="">All projects</option>
            {projects.data?.map((project) => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </Select>
        </label>
        {locked ? null : (
          <label className="text-sm font-medium text-navy">
            Department
            <Select className="mt-1" value={department} onChange={(event) => setDepartment(event.target.value)}>
              <option value="">All departments</option>
              <option value="MARKETING">Marketing</option>
              <option value="SALES">Sales</option>
            </Select>
          </label>
        )}
      </div>
      <QueryState isLoading={changes.isLoading} isError={changes.isError} error={changes.error} onRetry={() => void changes.refetch()}>
        {changes.data?.length ? (
          <div className="space-y-4">
            {changes.data.map((change) => (
              <ChangeCard key={change.id} change={change} />
            ))}
          </div>
        ) : (
          <EmptyState title="No approved changes" body="When a reviewer approves a change, it appears in this register." />
        )}
      </QueryState>
    </div>
  );
}
