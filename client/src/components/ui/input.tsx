import type { InputHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-11 w-full rounded-2xl border border-line bg-white px-3.5 text-sm text-ink shadow-sm placeholder:text-slate-400',
        className,
      )}
      {...props}
    />
  );
}
