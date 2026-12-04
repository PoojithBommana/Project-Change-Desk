import { cn } from '@/utils/cn';

export function Wordmark({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className={cn('grid h-10 w-10 place-items-center rounded-2xl', light ? 'bg-white/15 text-white' : 'bg-navy text-white')}>
        <span className="font-display text-lg leading-none">Cd</span>
      </span>
      <span>
        <span className={cn('block font-display text-lg leading-none tracking-tight', light ? 'text-white' : 'text-navy')}>Change Desk</span>
        <span className={cn('mt-1 block text-xs', light ? 'text-white/70' : 'text-slate-500')}>Project briefs</span>
      </span>
    </div>
  );
}
