import type { SelectHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn('h-11 w-full rounded-2xl border border-line bg-white px-3.5 text-sm text-ink shadow-sm', className)}
      {...props}
    />
  );
}
