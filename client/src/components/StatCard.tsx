import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';

export function StatCard({ label, value, hint }: { label: string; value: number | string; hint?: ReactNode }) {
  return (
    <Card>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 font-display text-4xl tracking-tight text-navy">{value}</p>
      {hint ? <div className="mt-2 text-sm text-slate-500">{hint}</div> : null}
    </Card>
  );
}
