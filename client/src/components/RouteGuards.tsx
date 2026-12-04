import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { hasSession } from '@/services/storage';
import type { Role } from '@/types/models';
import { homeFor } from '@/utils/roles';

export function FullScreenLoader() {
  return (
    <div className="grid min-h-screen place-items-center bg-mist">
      <div className="text-center">
        <p className="font-display text-3xl text-navy">Project Change Desk</p>
        <p className="mt-2 text-sm text-slate-500">Opening your desk</p>
      </div>
    </div>
  );
}

export function RequireAuth() {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <FullScreenLoader />;
  if (!user && hasSession()) {
    return (
      <div className="grid min-h-screen place-items-center bg-mist px-6 text-center">
        <div>
          <p className="font-display text-3xl text-navy">Project Change Desk</p>
          <p className="mt-2 text-sm text-slate-600">Your sign-in is still saved. The desk could not be reached just now.</p>
          <button type="button" className="mt-4 text-sm font-semibold text-navy underline-offset-2 hover:underline" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return null;
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}

export function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return null;
  return <Navigate to={homeFor(user.role)} replace />;
}
