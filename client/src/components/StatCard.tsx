import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';

export function StatCard({ label, value, hint, icon }: { label: string; value: number | string; hint?: ReactNode; icon?: ReactNode }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        {icon ? <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eef4ff] text-[#2f6fed]">{icon}</span> : null}
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-navy">{value}</p>
      {hint ? <div className="mt-2 text-xs font-medium text-slate-500">{hint}</div> : null}
    </Card>
  );
}
