import { useQuery } from '@tanstack/react-query';
import { fetchNotifications } from '@/services/api';

export function useNotifications(unread: boolean) {
  return useQuery({
    queryKey: ['notifications', { unread }],
    queryFn: () => fetchNotifications(unread),
    refetchInterval: 15_000,
  });
}
