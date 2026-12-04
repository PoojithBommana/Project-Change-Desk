import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ChangeCard } from '@/components/ChangeCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { QueryState } from '@/components/QueryState';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { decideChange, fetchPending, fetchProjects } from '@/services/api';
import { getErrorMessage } from '@/utils/errors';

export function ReviewsPage() {
  const { organisation } = useAuth();
  const queryClient = useQueryClient();
  const [projectId, setProjectId] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('PENDING');
  const [draft, setDraft] = useState<{ id: string; decision: 'approve' | 'reject' } | null>(null);
  const [comment, setComment] = useState('');
  const [commentError, setCommentError] = useState('');
  const projects = useQuery({ queryKey: ['projects', ''], queryFn: () => fetchProjects() });
  const changes = useQuery({
    queryKey: ['pending', { projectId, department, status }],
    queryFn: () => fetchPending({ projectId: projectId || undefined, department: department || undefined, status }),
  });
  const decision = useMutation({
    mutationFn: () => {
      if (!draft) throw new Error('Choose a change');
      return decideChange(draft.id, draft.decision, comment);
    },
    onSuccess: async (change) => {
      await queryClient.invalidateQueries({ queryKey: ['pending'] });
      await queryClient.invalidateQueries({ queryKey: ['approved'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
      await queryClient.invalidateQueries({ queryKey: ['history', change.id] });
      toast.success(change.status === 'APPROVED' ? 'Change approved' : 'Change rejected');
      setDraft(null);
      setComment('');
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  function confirm() {
    if (draft?.decision === 'reject' && organisation?.approvalSettings.requireCommentOnReject && !comment.trim()) {
      setCommentError('A comment is required to reject a change.');
      return;
    }
    setCommentError('');
    decision.mutate();
  }

  return (
    <div>
      <PageHeader eyebrow="Review" title="Pending review" description="Approve or reject each change. An approval notifies the designer and the affected department." />
      <div className="mb-5 grid gap-3 md:grid-cols-3">
        <label className="text-sm font-medium text-navy">
          Project
          <Select className="mt-1" value={projectId} onChange={(event) => setProjectId(event.target.value)}>
            <option value="">All projects</option>
            {projects.data?.map((project) => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </Select>
        </label>
        <label className="text-sm font-medium text-navy">
          Department
          <Select className="mt-1" value={department} onChange={(event) => setDepartment(event.target.value)}>
            <option value="">All departments</option>
            <option value="MARKETING">Marketing</option>
            <option value="SALES">Sales</option>
          </Select>
        </label>
        <label className="text-sm font-medium text-navy">
          Status
          <Select className="mt-1" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="ALL">All</option>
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
                  change.status === 'PENDING' ? (
                    <>
                      <Button size="sm" variant="success" onClick={() => { setDraft({ id: change.id, decision: 'approve' }); setComment(''); setCommentError(''); }}>
                        Approve
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => { setDraft({ id: change.id, decision: 'reject' }); setComment(''); setCommentError(''); }}>
                        Reject
                      </Button>
                    </>
                  ) : null
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState title="Nothing in this filter" body="Pending changes from another organisation are not part of this queue." />
        )}
      </QueryState>
      <ConfirmDialog
        open={Boolean(draft)}
        title={draft?.decision === 'approve' ? 'Approve this change?' : 'Reject this change?'}
        description={draft?.decision === 'approve' ? 'Approved changes become visible to the affected department in this organisation.' : 'Rejected changes stay out of the approved feed.'}
        confirmLabel={draft?.decision === 'approve' ? 'Approve change' : 'Reject change'}
        tone={draft?.decision === 'approve' ? 'success' : 'danger'}
        busy={decision.isPending}
        onConfirm={confirm}
        onOpenChange={(open) => {
          if (!open) setDraft(null);
        }}
      >
        <label className="block text-sm font-medium text-navy" htmlFor="review-comment">Comment</label>
        <Textarea id="review-comment" className="mt-2" value={comment} onChange={(event) => setComment(event.target.value)} placeholder="What should the team know?" />
        {commentError ? <p className="mt-2 text-sm text-[#8d2f2f]">{commentError}</p> : null}
      </ConfirmDialog>
    </div>
  );
}
