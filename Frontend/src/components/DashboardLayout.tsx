import { useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Sidebar } from '@/components/Sidebar';
import { useAuth } from '@/context/AuthContext';

export function DashboardLayout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) navigate('/login', { replace: true });
  }, [loading, user, navigate]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBFAFC]">
        <div className="w-10 h-10 rounded-full border-4 border-lightViolet border-t-[#A98FD6] animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#FBFAFC]">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-40 h-14 bg-white/90 backdrop-blur border-b border-line flex items-center px-4 gap-3">
          <button className="p-2 rounded-lg hover:bg-paleBlue" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <span className="font-display font-bold text-ink">HoneyLens</span>
        </header>
        <main className="flex-1 px-5 lg:px-10 py-6 lg:py-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
