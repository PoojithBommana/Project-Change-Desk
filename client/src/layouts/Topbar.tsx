import { useQueryClient } from '@tanstack/react-query';
import { Bell, LogOut, Menu } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Menu as ProfileMenu, MenuItem } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import { ROLE_LABEL } from '@/utils/roles';

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user, logout } = useAuth();
  const notes = useNotifications(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  if (!user) return null;
  const unread = notes.data?.unreadCount ?? 0;
  const initial = user.name.trim().charAt(0).toUpperCase() || 'U';

  return (
    <header className="shrink-0 border-b border-line/70 bg-[#f6f8fb]">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Button variant="secondary" size="sm" className="lg:hidden" onClick={onMenu} aria-label="Open menu">
          <Menu className="h-4 w-4" />
        </Button>
        <div className="ml-auto flex items-center gap-2">
          <Link to="/notifications" className="relative grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-slate-600 shadow-sm hover:text-[#2f6fed]" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
            <Bell className="h-4 w-4" />
            {unread > 0 ? <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[#2f6fed] px-1 text-[10px] font-bold text-white">{unread}</span> : null}
          </Link>
          <ProfileMenu
            trigger={
              <button type="button" className="inline-flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3 text-sm font-semibold text-navy shadow-sm">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[#eef4ff] text-sm text-[#2f6fed]">{initial}</span>
                <span className="max-w-28 truncate">{user.name.split(' ')[0]}</span>
                <span className="hidden text-xs font-medium text-slate-400 sm:inline">{ROLE_LABEL[user.role]}</span>
              </button>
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
