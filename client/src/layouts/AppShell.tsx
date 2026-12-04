import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '@/layouts/Sidebar';
import { Topbar } from '@/layouts/Topbar';

function PageFrame() {
  const location = useLocation();
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10">
      <div key={location.pathname} className="page-enter">
        <Outlet />
      </div>
    </main>
  );
}

export function AppShell() {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-mist text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="lg:pl-[17.5rem]">
        <Topbar onMenu={() => setOpen(true)} />
        <PageFrame />
      </div>
    </div>
  );
}
