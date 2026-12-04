import type { Role } from '@/types/models';

export function homeFor(role: Role) {
  if (role === 'MARKETING') return '/marketing';
  if (role === 'SALES') return '/sales';
  if (role === 'REVIEWER') return '/reviews';
  return '/dashboard';
}

export const ROLE_LABEL: Record<Role, string> = {
  DESIGNER: 'Designer',
  REVIEWER: 'Reviewer',
  MARKETING: 'Marketing',
  SALES: 'Sales',
};

export function canReadDrafts(role: Role) {
  return role === 'DESIGNER' || role === 'REVIEWER';
}
