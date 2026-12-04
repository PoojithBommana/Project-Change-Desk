import type { TextareaHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn('min-h-28 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink shadow-sm', className)}
      {...props}
    />
  );
}
