import { Bell, CheckCheck, ClipboardCheck, FolderKanban, Hourglass, LayoutDashboard, Megaphone, Settings, Store } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { Wordmark } from '@/components/Wordmark';
import { useAuth } from '@/hooks/useAuth';
import type { Role } from '@/types/models';
import { ROLE_LABEL } from '@/utils/roles';
import { cn } from '@/utils/cn';

const NAV: Array<{ to: string; label: string; icon: typeof LayoutDashboard; roles: Role[] }> = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard, roles: ['DESIGNER', 'REVIEWER', 'MARKETING', 'SALES'] },
  { to: '/projects', label: 'Projects', icon: FolderKanban, roles: ['DESIGNER', 'REVIEWER', 'MARKETING', 'SALES'] },
  { to: '/reviews', label: 'To review', icon: ClipboardCheck, roles: ['REVIEWER'] },
  { to: '/pending', label: 'Still pending', icon: Hourglass, roles: ['DESIGNER'] },
  { to: '/changes', label: 'Approved', icon: CheckCheck, roles: ['DESIGNER', 'REVIEWER', 'MARKETING', 'SALES'] },
  { to: '/marketing', label: 'Marketing', icon: Megaphone, roles: ['MARKETING'] },
  { to: '/sales', label: 'Sales', icon: Store, roles: ['SALES'] },
  { to: '/notifications', label: 'Alerts', icon: Bell, roles: ['DESIGNER', 'REVIEWER', 'MARKETING', 'SALES'] },
  { to: '/settings', label: 'Organisation', icon: Settings, roles: ['DESIGNER', 'REVIEWER', 'MARKETING', 'SALES'] },
];

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, organisation } = useAuth();
  if (!user) return null;
  const items = NAV.filter((item) => item.roles.includes(user.role));

  return (
    <>
      {open ? <button type="button" className="absolute inset-0 z-30 bg-slate-900/30 lg:hidden" aria-label="Close menu" onClick={onClose} /> : null}
      <aside className={cn('absolute inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-white transition-transform lg:static lg:z-auto lg:shrink-0 lg:translate-x-0', open ? 'translate-x-0' : '-translate-x-full')}>
        <div className="px-5 pb-4 pt-6">
          <Wordmark />
        </div>
        <nav className="flex-1 overflow-auto px-3 pb-4" aria-label="Primary">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Main menu</p>
          <div className="space-y-1">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-200',
                      isActive ? 'bg-[#eef4ff] text-[#2f6fed]' : 'text-slate-600 hover:bg-mist hover:text-navy',
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </NavLink>
              );
            })}
          </div>
        </nav>
        <div className="m-3 rounded-2xl bg-[#f4f7fb] px-4 py-3">
          <p className="text-sm font-semibold text-navy">{organisation?.name}</p>
          <p className="text-xs text-slate-500">{user.name} · {ROLE_LABEL[user.role]}</p>
        </div>
      </aside>
    </>
  );
}
