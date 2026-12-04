import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '@/layouts/Sidebar';
import { Topbar } from '@/layouts/Topbar';

function PageFrame() {
  const location = useLocation();
  return (
    <main id="main" className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <div key={location.pathname} className="page-enter">
          <Outlet />
        </div>
      </div>
    </main>
  );
}

export function AppShell() {
  const [open, setOpen] = useState(false);
  return (
    <div className="h-dvh overflow-hidden bg-[#e4ebf3] p-3 sm:p-4 lg:p-[18px]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-6 focus:top-6 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <div className="relative flex h-full overflow-hidden rounded-[28px] bg-[#f6f8fb] shadow-[0_18px_50px_rgba(15,23,42,0.10)] ring-1 ring-white">
        <Sidebar open={open} onClose={() => setOpen(false)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onMenu={() => setOpen(true)} />
          <PageFrame />
        </div>
      </div>
    </div>
  );
}
