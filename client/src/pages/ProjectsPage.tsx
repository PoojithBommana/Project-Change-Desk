import { zodResolver } from '@hookform/resolvers/zod';
import { useDeferredValue, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import { Field } from '@/components/Field';
import { PageHeader } from '@/components/PageHeader';
import { QueryState } from '@/components/QueryState';
import { StatusPill } from '@/components/StatusPill';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { createProject, deleteProject, fetchProjects } from '@/services/api';
import type { ProjectSummary } from '@/types/models';
import { formatWhen } from '@/utils/format';
import { getErrorMessage } from '@/utils/errors';
import { projectSchema, type ProjectValues } from '@/utils/schemas';

export function ProjectsPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const deferred = useDeferredValue(search);
  const [open, setOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ProjectSummary | null>(null);
  const queryClient = useQueryClient();
  const projects = useQuery({ queryKey: ['projects', deferred], queryFn: () => fetchProjects(deferred) });
  const form = useForm<ProjectValues>({ resolver: zodResolver(projectSchema), defaultValues: { name: '', projectCode: '', description: '' } });
  const canCreate = user?.role === 'DESIGNER' || user?.role === 'REVIEWER';
  const canDelete = user?.role === 'DESIGNER';
  const mutation = useMutation({
    mutationFn: createProject,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Project created');
      setOpen(false);
      form.reset();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
  const remove = useMutation({
    mutationFn: deleteProject,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Project deleted');
      setPendingDelete(null);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Portfolio"
        title="Projects"
        description="Every project on this desk belongs to your organisation."
        action={
          canCreate ? (
            <Button onClick={() => setOpen(true)}>New project</Button>
          ) : null
        }
      />
      <div className="mb-5">
        <label htmlFor="project-search" className="sr-only">Search projects</label>
        <Input id="project-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name or code" />
      </div>
      <QueryState isLoading={projects.isLoading} isError={projects.isError} error={projects.error} onRetry={() => void projects.refetch()}>
        {projects.data?.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {projects.data.map((project) => (
              <article key={project.id} className="rounded-[22px] border border-line bg-white shadow-card">
                <Link to={`/projects/${project.id}`} className="block p-5 hover:bg-[#f8fafc]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{project.projectCode}</p>
                      <h2 className="mt-1 text-2xl font-semibold tracking-tight text-navy">{project.name}</h2>
                    </div>
                    <StatusPill status={project.status} />
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600">{project.description || 'No description yet.'}</p>
                  <p className="mt-4 text-sm text-slate-500">
                    {project.versionCount} versions
                    {project.latestUploadAt ? ` · last upload ${formatWhen(project.latestUploadAt)}` : ''}
                  </p>
                </Link>
                {canDelete ? (
                  <div className="border-t border-line px-5 py-3">
                    <button type="button" className="text-sm font-semibold text-[#8d2f2f]" onClick={() => setPendingDelete(project)}>
                      Delete project
                    </button>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="No projects match" body="Projects created for another organisation never appear here." />
        )}
      </QueryState>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="New project" description="The project is created inside your organisation. That cannot be changed later from the browser.">
          <form className="space-y-4" onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
            <Field label="Name" htmlFor="project-name" error={form.formState.errors.name?.message}>
              <Input id="project-name" {...form.register('name')} />
            </Field>
            <Field label="Code" htmlFor="project-code" error={form.formState.errors.projectCode?.message}>
              <Input id="project-code" {...form.register('projectCode')} />
            </Field>
            <Field label="Description" htmlFor="project-description" error={form.formState.errors.description?.message}>
              <Textarea id="project-description" {...form.register('description')} />
            </Field>
            <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Creating…' : 'Create project'}</Button>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this project"
        description={pendingDelete ? `${pendingDelete.name} and its briefs, comparisons, and approval history will be removed. This cannot be undone.` : ''}
        confirmLabel="Delete project"
        busyLabel="Deleting…"
        tone="danger"
        busy={remove.isPending}
        onOpenChange={(next) => {
          if (!next) setPendingDelete(null);
        }}
        onConfirm={() => {
          if (pendingDelete) remove.mutate(pendingDelete.id);
        }}
      />
    </div>
  );
}
