import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { QueryState } from '@/components/QueryState';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import { markNotificationRead } from '@/services/api';
import { formatWhen } from '@/utils/format';
import { getErrorMessage } from '@/utils/errors';
import { cn } from '@/utils/cn';

export function NotificationsPage() {
  const { user } = useAuth();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const notes = useNotifications(unreadOnly);
  const queryClient = useQueryClient();
  const markRead = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
  const destination = user?.role === 'MARKETING' ? '/marketing' : user?.role === 'SALES' ? '/sales' : '/changes';

  return (
    <div>
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="A reviewer approval notifies the designer and the department the change affects."
        action={
          <Button variant={unreadOnly ? 'primary' : 'secondary'} onClick={() => setUnreadOnly((current) => !current)}>
            {unreadOnly ? 'Showing unread' : 'Show unread only'}
          </Button>
        }
      />
      <QueryState isLoading={notes.isLoading} isError={notes.isError} error={notes.error} onRetry={() => void notes.refetch()}>
        {notes.data?.items.length ? (
          <ul className="space-y-3">
            {notes.data.items.map((note) => (
              <li key={note.id} className={cn('rounded-2xl border bg-white p-4 shadow-card', note.isRead ? 'border-line' : 'border-navy/20')}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-navy">{note.title}</p>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{note.message}</p>
                    <p className="mt-2 text-xs text-slate-400">{formatWhen(note.createdAt)}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="secondary" size="sm" asChild>
                      <Link to={destination}>Open desk</Link>
                    </Button>
                    {note.isRead ? null : (
                      <Button size="sm" onClick={() => markRead.mutate(note.id)} disabled={markRead.isPending}>
                        Mark read
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={unreadOnly ? 'No unread notices' : 'No notifications'} body="When a reviewer approves a change, it appears here for the designer and for Marketing or Sales when the change affects that work." />
        )}
      </QueryState>
    </div>
  );
}
