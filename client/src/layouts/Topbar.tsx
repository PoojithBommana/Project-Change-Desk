import { useQueryClient } from '@tanstack/react-query';
import { Bell, LogOut, Menu } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Menu as ProfileMenu, MenuItem } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import { ROLE_LABEL } from '@/utils/roles';

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user, organisation, logout } = useAuth();
  const notes = useNotifications(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  if (!user) return null;
  const unread = notes.data?.unreadCount ?? 0;

  return (
    <header className="sticky top-0 z-20 border-b border-line/80 bg-[#f6f3ee]/85 backdrop-blur-md">
      <div className="flex h-[4.25rem] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" className="lg:hidden" onClick={onMenu} aria-label="Open menu">
            <Menu className="h-4 w-4" />
          </Button>
          <p className="hidden text-sm text-slate-600 sm:block">{organisation?.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/notifications" className="relative rounded-2xl border border-line bg-white p-2.5 text-navy shadow-sm hover:bg-mist" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
            <Bell className="h-4 w-4" />
            {unread > 0 ? <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--org-color)] px-1 text-[10px] font-bold text-white">{unread}</span> : null}
          </Link>
          <ProfileMenu
            trigger={
              <Button variant="secondary" size="sm">
                <span className="max-w-32 truncate">{user.name}</span>
                <span className="hidden text-slate-500 sm:inline">{ROLE_LABEL[user.role]}</span>
              </Button>
            }
          >
            <MenuItem
              onSelect={() => {
                void logout().then(() => {
                  queryClient.clear();
                  navigate('/login');
                });
              }}
            >
              <span className="inline-flex items-center gap-2">
                <LogOut className="h-4 w-4" />
                Sign out
              </span>
            </MenuItem>
          </ProfileMenu>
        </div>
      </div>
    </header>
  );
}
