import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';

export function Field({ label, htmlFor, error, children }: { label: string; htmlFor: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? <p className="text-sm text-[#8d2f2f]">{error}</p> : null}
    </div>
  );
}
