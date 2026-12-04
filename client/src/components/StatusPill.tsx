import { Badge } from '@/components/ui/badge';
import { cn } from '@/utils/cn';

const tones: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-900',
  APPROVED: 'bg-emerald-50 text-emerald-800',
  REJECTED: 'bg-rose-50 text-rose-800',
  PROCESSING: 'bg-sky-50 text-sky-900',
  COMPLETED: 'bg-emerald-50 text-emerald-800',
  FAILED: 'bg-rose-50 text-rose-800',
  Draft: 'bg-stone-100 text-stone-700',
  Active: 'bg-emerald-50 text-emerald-800',
  'In review': 'bg-amber-50 text-amber-900',
};

const labels: Record<string, string> = {
  PENDING: 'Waiting',
  APPROVED: 'Approved',
  REJECTED: 'Not approved',
  PROCESSING: 'Working',
  COMPLETED: 'Ready',
  FAILED: 'Try again',
  Draft: 'Draft',
  Active: 'Active',
  'In review': 'In review',
};

export function StatusPill({ status }: { status: string }) {
  return <Badge className={cn(tones[status] ?? 'bg-stone-100 text-stone-700')}>{labels[status] ?? status}</Badge>;
}
