import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ChangeCard } from '@/components/ChangeCard';
import { DocumentPane } from '@/components/DocumentPane';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { QueryState } from '@/components/QueryState';
import { StatusPill } from '@/components/StatusPill';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { fetchComparison, retryComparison } from '@/services/api';
import { getErrorMessage } from '@/utils/errors';

const IMPACT_COPY = [
  { label: 'Explicit', text: 'The brief states the change directly and the department impact is clear.' },
  { label: 'Inferred', text: 'The fact changed. The department consequence is an inference, not a written instruction.' },
  { label: 'Uncertain', text: 'A difference was found, but who should act is not clear from the text.' },
];

export function ComparisonPage() {
  const { projectId = '', comparisonId = '' } = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const comparison = useQuery({
    queryKey: ['comparison', comparisonId],
    queryFn: () => fetchComparison(comparisonId),
    enabled: Boolean(comparisonId),
    refetchInterval: (query) => (query.state.data?.status === 'PROCESSING' ? 2000 : false),
  });
  const retry = useMutation({
    mutationFn: () => retryComparison(comparisonId),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ['comparison', comparisonId] });
      toast.success(result.status === 'COMPLETED' ? 'Comparison completed' : 'Comparison still needs attention');
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
  const view = comparison.data;

  return (
    <QueryState isLoading={comparison.isLoading} isError={comparison.isError} error={comparison.error} onRetry={() => void comparison.refetch()}>
      {view ? (
        <div>
          <PageHeader
            eyebrow={`${view.project.projectCode} · v${view.oldVersion.versionNumber} to v${view.newVersion.versionNumber}`}
            title="Change comparison"
            description="Changes stay pending until a reviewer approves them. Unchanged lines are not listed."
            action={<Button variant="secondary" asChild><Link to={`/projects/${projectId}`}>Back to project</Link></Button>}
          />
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <StatusPill status={view.status} />
            {view.engine === 'DEVELOPMENT_DIFF' ? (
              <p className="text-sm text-slate-600">Development diff. Add OPENAI_API_KEY on the server to use the model instead.</p>
            ) : (
              <p className="text-sm text-slate-600">Prepared by the configured model, then checked against both documents.</p>
            )}
          </div>
          {view.status === 'FAILED' ? (
            <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 p-4" role="alert">
              <p className="text-sm text-rose-900">{view.errorMessage || 'The comparison failed.'}</p>
              {user?.role === 'DESIGNER' ? (
                <Button className="mt-3" onClick={() => retry.mutate()} disabled={retry.isPending}>
                  {retry.isPending ? 'Retrying…' : 'Retry comparison'}
                </Button>
              ) : null}
            </div>
          ) : null}
          {view.status === 'PROCESSING' ? <p className="mb-5 text-sm text-slate-600">The comparison is still running.</p> : null}
          <div className="grid gap-4 lg:grid-cols-2">
            <DocumentPane title={`Version ${view.oldVersion.versionNumber}`} text={view.oldVersion.originalContent ?? ''} evidences={view.changes.map((change) => change.oldEvidence)} />
            <DocumentPane title={`Version ${view.newVersion.versionNumber}`} text={view.newVersion.originalContent ?? ''} evidences={view.changes.map((change) => change.newEvidence)} />
          </div>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {IMPACT_COPY.map((item) => (
              <div key={item.label} className="rounded-2xl border border-line bg-white p-4 text-sm leading-6 text-slate-600">
                <p className="font-semibold text-navy">{item.label}</p>
                {item.text}
              </div>
            ))}
          </div>
          <div className="mt-6 space-y-4">
            {view.changes.length ? (
              view.changes.map((change) => <ChangeCard key={change.id} change={change} />)
            ) : view.status === 'COMPLETED' ? (
              <EmptyState title="No differences found" body="The two versions do not contain a verified change." />
            ) : null}
          </div>
        </div>
      ) : null}
    </QueryState>
  );
}
