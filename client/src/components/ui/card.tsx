import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn('rounded-[22px] border border-white bg-white p-5 shadow-card sm:p-6', className)}>{children}</section>;
}
