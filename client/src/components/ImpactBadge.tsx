import { Badge } from '@/components/ui/badge';
import type { ImpactType } from '@/types/models';
import { cn } from '@/utils/cn';

const styles: Record<ImpactType, string> = {
  EXPLICIT: 'bg-emerald-50 text-emerald-800',
  INFERRED: 'bg-amber-50 text-amber-900',
  UNCERTAIN: 'bg-stone-100 text-stone-700',
};

const labels: Record<ImpactType, string> = {
  EXPLICIT: 'In the brief',
  INFERRED: 'Likely effect',
  UNCERTAIN: 'Needs a check',
};

export function ImpactBadge({ impact }: { impact: ImpactType }) {
  return <Badge className={cn(styles[impact])}>{labels[impact]}</Badge>;
}
