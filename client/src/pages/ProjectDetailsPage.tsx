import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { QueryState } from '@/components/QueryState';
import { StatusPill } from '@/components/StatusPill';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { ChangeCard } from '@/components/ChangeCard';
import { compareVersions, deleteProject, fetchApproved, fetchComparisons, fetchDocument, fetchProject, fetchVersions } from '@/services/api';
import { formatWhen } from '@/utils/format';
import { getErrorMessage } from '@/utils/errors';
import { canReadDrafts } from '@/utils/roles';

export function ProjectDetailsPage() {
  const { projectId = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [chosen, setChosen] = useState<{ oldId?: string; newId?: string }>({});
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const project = useQuery({ queryKey: ['project', projectId], queryFn: () => fetchProject(projectId), enabled: Boolean(projectId) });
  const versions = useQuery({ queryKey: ['versions', projectId], queryFn: () => fetchVersions(projectId), enabled: Boolean(projectId) });
  const readable = user ? canReadDrafts(user.role) : false;
  const approved = useQuery({
    queryKey: ['approved', projectId, user?.role],
    queryFn: () => fetchApproved({ projectId }),
    enabled: Boolean(projectId) && !readable,
  });
  const comparisons = useQuery({
    queryKey: ['comparisons', projectId],
    queryFn: () => fetchComparisons(projectId),
    enabled: Boolean(projectId) && readable,
  });
  const opened = useQuery({
    queryKey: ['document', projectId, openId],
    queryFn: () => fetchDocument(projectId, openId ?? ''),
    enabled: Boolean(projectId && openId && readable),
  });
  const versionList = versions.data ?? [];
  const oldId = chosen.oldId ?? versionList[0]?.id ?? '';
  const newId = chosen.newId ?? versionList[versionList.length - 1]?.id ?? '';
  const oldVersion = versionList.find((version) => version.id === oldId);
  const newVersion = versionList.find((version) => version.id === newId);
  const canCompare = Boolean(user?.role === 'DESIGNER' && oldVersion && newVersion && oldVersion.versionNumber < newVersion.versionNumber);
  const compare = useMutation({
    mutationFn: () => compareVersions(projectId, oldId, newId),
    onSuccess: async (comparison) => {
      await queryClient.invalidateQueries({ queryKey: ['comparisons', projectId] });
      toast.success(comparison.status === 'FAILED' ? 'The comparison needs another attempt' : 'Comparison ready');
      navigate(`/projects/${projectId}/comparisons/${comparison.id}`);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
  const remove = useMutation({
    mutationFn: () => deleteProject(projectId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Project deleted');
      navigate('/projects');
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return (
    <QueryState isLoading={project.isLoading || versions.isLoading} isError={project.isError || versions.isError} error={project.error ?? versions.error} onRetry={() => { void project.refetch(); void versions.refetch(); }}>
      {project.data ? (
        <div>
          <PageHeader
            eyebrow={project.data.projectCode}
            title={project.data.name}
            description={project.data.description || 'No description yet.'}
            action={
              readable || user?.role === 'DESIGNER' ? (
                <div className="flex flex-wrap gap-2">
                  {readable ? <Button asChild><Link to={`/projects/${projectId}/upload`}>Upload a version</Link></Button> : null}
                  {user?.role === 'DESIGNER' ? <Button variant="danger" onClick={() => setConfirmDelete(true)}>Delete project</Button> : null}
                </div>
              ) : null
            }
          />
          <div className="mb-6 flex flex-wrap gap-3 text-sm text-slate-600">
            <StatusPill status={project.data.status} />
            <span>{project.data.versionCount} versions</span>
            <span>Created by {project.data.createdBy.name}</span>
          </div>
          <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
            <Card>
              <h2 className="font-display text-2xl text-navy">{readable ? 'Version history' : 'Updated project information'}</h2>
              {readable ? null : (
                <QueryState isLoading={approved.isLoading} isError={approved.isError} error={approved.error} onRetry={() => void approved.refetch()}>
                  <div className="mt-4 space-y-4">
                    {approved.data?.length ? (
                      approved.data.map((change) => <ChangeCard key={change.id} change={change} />)
                    ) : (
                      <p className="text-sm text-slate-500">No approved update for this project yet.</p>
                    )}
                  </div>
                </QueryState>
              )}
              {versionList.length ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[36rem] text-left text-sm">
                    <thead className="text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="py-2 font-semibold">Version</th>
                        <th className="py-2 font-semibold">File</th>
                        <th className="py-2 font-semibold">Uploaded by</th>
                        <th className="py-2 font-semibold">When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {versionList.map((version) => (
                        <tr key={version.id} className="border-t border-line">
                          <td className="py-3 font-medium text-navy">v{version.versionNumber}</td>
                          <td className="py-3">
                            {readable ? (
                              <button
                                type="button"
                                className="font-medium text-navy underline-offset-2 hover:underline"
                                onClick={() => setOpenId(version.id)}
                              >
                                {version.originalFileName}
                              </button>
                            ) : (
                              version.originalFileName
                            )}
                          </td>
                          <td className="py-3">{version.uploadedBy.name}</td>
                          <td className="py-3">{formatWhen(version.uploadedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="mt-4">
                  <EmptyState title="No briefs yet" body="The first upload becomes version 1. Later uploads are kept beside it." />
                </div>
              )}
              {readable && openId ? (
                <div className="mt-5 rounded-2xl border border-line bg-mist p-4">
                  <p className="text-sm font-semibold text-navy">
                    {opened.data ? `Version ${opened.data.versionNumber} · ${opened.data.originalFileName}` : 'Brief'}
                  </p>
                  <QueryState isLoading={opened.isLoading} isError={opened.isError} error={opened.error} onRetry={() => void opened.refetch()}>
                    <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-6 text-ink">{opened.data?.originalContent}</pre>
                  </QueryState>
                </div>
              ) : null}
            </Card>
            <div className="space-y-6">
              {user?.role === 'DESIGNER' ? (
                <Card>
                  <h2 className="font-display text-2xl text-navy">Compare versions</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">Choose the brief that was current, then the revision. Detected changes stay pending until a reviewer decides.</p>
                  <div className="mt-4 space-y-3">
                    <label className="block text-sm font-medium text-navy" htmlFor="old-version">Older version</label>
                    <Select id="old-version" value={oldId} onChange={(event) => setChosen((current) => ({ ...current, oldId: event.target.value }))}>
                      {versionList.map((version) => (
                        <option key={version.id} value={version.id}>Version {version.versionNumber} · {version.originalFileName}</option>
                      ))}
                    </Select>
                    <label className="block text-sm font-medium text-navy" htmlFor="new-version">Newer version</label>
                    <Select id="new-version" value={newId} onChange={(event) => setChosen((current) => ({ ...current, newId: event.target.value }))}>
                      {versionList.map((version) => (
                        <option key={version.id} value={version.id}>Version {version.versionNumber} · {version.originalFileName}</option>
                      ))}
                    </Select>
                    <Button className="w-full" disabled={!canCompare || compare.isPending} onClick={() => compare.mutate()}>
                      {compare.isPending ? 'Comparing…' : 'Run comparison'}
                    </Button>
                    {compare.isPending ? <p className="text-sm text-slate-500">Reading both versions. This can take up to a minute when the model is configured.</p> : null}
                  </div>
                </Card>
              ) : readable ? (
                <Card>
                  <h2 className="font-display text-2xl text-navy">Access</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">Open a file name to read that brief. Upload another version when the project changes. Older versions stay.</p>
                </Card>
              ) : (
                <Card>
                  <h2 className="font-display text-2xl text-navy">Your desk</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">Draft briefs stay with design and review. Suggested actions and tracking live on your desk.</p>
                  <Button className="mt-4" variant="secondary" asChild>
                    <Link to={user?.role === 'SALES' ? '/sales' : '/marketing'}>Open the desk</Link>
                  </Button>
                </Card>
              )}
              {readable ? (
                <Card>
                  <h2 className="font-display text-2xl text-navy">Comparison history</h2>
                  <QueryState isLoading={comparisons.isLoading} isError={comparisons.isError} error={comparisons.error} onRetry={() => void comparisons.refetch()}>
                    <ul className="mt-4 space-y-3">
                      {comparisons.data?.length ? (
                        comparisons.data.map((comparison) => (
                          <li key={comparison.id}>
                            <Link to={`/projects/${projectId}/comparisons/${comparison.id}`} className="block rounded-xl border border-line px-3 py-3 hover:bg-mist">
                              <span className="flex items-center justify-between gap-2">
                                <span className="text-sm font-medium text-navy">v{comparison.oldVersionNumber} to v{comparison.newVersionNumber}</span>
                                <StatusPill status={comparison.status} />
                              </span>
                              <span className="mt-1 block text-xs text-slate-500">{comparison.changeCount} changes · {formatWhen(comparison.createdAt)}</span>
                            </Link>
                          </li>
                        ))
                      ) : (
                        <li className="text-sm text-slate-500">No comparisons yet.</li>
                      )}
                    </ul>
                  </QueryState>
                </Card>
              ) : null}
            </div>
          </div>
          <ConfirmDialog
            open={confirmDelete}
            title="Delete this project"
            description={`${project.data.name} and its briefs, comparisons, and approval history will be removed. This cannot be undone.`}
            confirmLabel="Delete project"
            busyLabel="Deleting…"
            tone="danger"
            busy={remove.isPending}
            onOpenChange={setConfirmDelete}
            onConfirm={() => remove.mutate()}
          />
        </div>
      ) : null}
    </QueryState>
  );
}
