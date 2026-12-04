import { Bell, CheckCheck, ClipboardCheck, FolderKanban, Hourglass, LayoutDashboard, Megaphone, Settings, Store } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { Wordmark } from '@/components/Wordmark';
import { useAuth } from '@/hooks/useAuth';
import type { Role } from '@/types/models';
import { ROLE_LABEL } from '@/utils/roles';
import { cn } from '@/utils/cn';

const NAV: Array<{ to: string; label: string; hint: string; icon: typeof LayoutDashboard; roles: Role[] }> = [
  { to: '/dashboard', label: 'Home', hint: 'Today’s overview', icon: LayoutDashboard, roles: ['DESIGNER', 'REVIEWER', 'MARKETING', 'SALES'] },
  { to: '/projects', label: 'Projects', hint: 'Briefs and versions', icon: FolderKanban, roles: ['DESIGNER', 'REVIEWER', 'MARKETING', 'SALES'] },
  { to: '/reviews', label: 'To review', hint: 'Approve or reject', icon: ClipboardCheck, roles: ['REVIEWER'] },
  { to: '/pending', label: 'Still pending', hint: 'Waiting for a reviewer', icon: Hourglass, roles: ['DESIGNER'] },
  { to: '/changes', label: 'Approved', hint: 'Each approved change', icon: CheckCheck, roles: ['DESIGNER', 'REVIEWER', 'MARKETING', 'SALES'] },
  { to: '/marketing', label: 'Marketing', hint: 'Facts and actions', icon: Megaphone, roles: ['MARKETING'] },
  { to: '/sales', label: 'Sales', hint: 'Facts and actions', icon: Store, roles: ['SALES'] },
  { to: '/notifications', label: 'Alerts', hint: 'After an approval', icon: Bell, roles: ['DESIGNER', 'REVIEWER', 'MARKETING', 'SALES'] },
  { to: '/settings', label: 'Organisation', hint: 'Name and colours', icon: Settings, roles: ['DESIGNER', 'REVIEWER', 'MARKETING', 'SALES'] },
];

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, organisation } = useAuth();
  if (!user) return null;
  const items = NAV.filter((item) => item.roles.includes(user.role));

  return (
    <>
      {open ? <button type="button" className="fixed inset-0 z-30 bg-navy/30 lg:hidden" aria-label="Close menu" onClick={onClose} /> : null}
      <aside className={cn('fixed inset-y-0 left-0 z-40 flex w-[17.5rem] flex-col border-r border-line bg-white/90 backdrop-blur transition-transform lg:translate-x-0', open ? 'translate-x-0' : '-translate-x-full')}>
        <div className="px-5 py-6">
          <Wordmark />
          <p className="mt-5 text-sm font-medium text-navy">{organisation?.name}</p>
        </div>
        <nav className="flex-1 space-y-1 overflow-auto px-3 pb-4" aria-label="Primary">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors duration-200',
                    isActive ? 'bg-mist text-navy shadow-[inset_3px_0_0_var(--org-color)]' : 'text-slate-600 hover:bg-mist/70 hover:text-navy',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-semibold">{item.label}</span>
                  <span className="block text-xs text-slate-500">{item.hint}</span>
                </span>
              </NavLink>
            );
          })}
        </nav>
        <div className="m-3 rounded-2xl bg-mist px-4 py-3">
          <p className="text-sm font-semibold text-navy">{user.name}</p>
          <p className="text-xs text-slate-500">Signed in as {ROLE_LABEL[user.role]}</p>
        </div>
      </aside>
    </>
  );
}
