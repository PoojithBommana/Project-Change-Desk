import { useDeferredValue, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChangeCard } from '@/components/ChangeCard';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { QueryState } from '@/components/QueryState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { fetchPending, fetchProjects } from '@/services/api';

export function PendingChangesPage() {
  const [projectId, setProjectId] = useState('');
  const [search, setSearch] = useState('');
  const deferred = useDeferredValue(search);
  const projects = useQuery({ queryKey: ['projects', ''], queryFn: () => fetchProjects() });
  const changes = useQuery({
    queryKey: ['pending', 'designer', { projectId, q: deferred }],
    queryFn: () =>
      fetchPending({
        projectId: projectId || undefined,
        status: 'PENDING',
        q: deferred || undefined,
      }),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Waiting"
        title="Still pending"
        description="These are the changes found when two brief versions are compared. They stay here until a reviewer approves them."
      />
      <div className="mb-5 grid gap-3 md:grid-cols-2">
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
      </div>
      <QueryState isLoading={changes.isLoading} isError={changes.isError} error={changes.error} onRetry={() => void changes.refetch()}>
        {changes.data?.length ? (
          <div className="space-y-4">
            {changes.data.map((change) => (
              <ChangeCard
                key={change.id}
                change={change}
                actions={
                  <Button size="sm" variant="secondary" asChild>
                    <Link to={`/projects/${change.projectId}/comparisons/${change.comparisonId}`}>Open comparison</Link>
                  </Button>
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState title="Nothing waiting" body="Compare two brief versions on a project. The differences show up here until a reviewer approves them." />
        )}
      </QueryState>
    </div>
  );
}
