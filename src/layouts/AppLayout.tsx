import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../store/authStore';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';

export function AppLayout() {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  return (
    <div className="flex min-h-screen bg-[#F4F7F5]">
      <Sidebar role={user.role} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenuClick={() => setMobileOpen(true)} />
        <main className="min-w-0 flex-1 p-4 md:p-7">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
