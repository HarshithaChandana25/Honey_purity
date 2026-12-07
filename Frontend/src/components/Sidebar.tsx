import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, FlaskConical, ScanSearch, ClipboardList, History, QrCode, UserRound, LogOut, X } from 'lucide-react';
import { HoneyLensLogo } from '@/components/HoneyLensLogo';
import { useAuth } from '@/context/AuthContext';

const items = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/dashboard/register', label: 'Register Sample', icon: FlaskConical },
  { to: '/dashboard/analyse', label: 'Image Analysis', icon: ScanSearch },
  { to: '/dashboard/results', label: 'Screening Results', icon: ClipboardList },
  { to: '/dashboard/history', label: 'Sample History', icon: History },
  { to: '/dashboard/passport', label: 'Digital Honey Passport', icon: QrCode },
  { to: '/dashboard/profile', label: 'Profile', icon: UserRound },
];

export function Sidebar({ mobileOpen, onClose }: { mobileOpen: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    onClose();
    navigate('/login');
  };

  const content = (
    <div className="flex flex-col h-full bg-gradient-to-b from-paleBlue/70 via-white to-lavender/70 border-r border-line">
      <div className="h-16 flex items-center justify-between px-5 border-b border-line/70">
        <HoneyLensLogo size={30} />
        <button className="lg:hidden p-1.5 rounded-lg hover:bg-white" onClick={onClose} aria-label="Close sidebar">
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/dashboard'}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-babyPink text-ink border border-[#F3CBDF] shadow-soft'
                  : 'text-muted hover:text-ink hover:bg-white/80 border border-transparent'
              }`
            }
          >
            <Icon size={17} className={label === 'Digital Honey Passport' ? '' : ''} />
            {label}
          </NavLink>
        ))}
      </nav>

      {user && (
        <div className="px-4 py-3 border-t border-line/70 text-xs text-muted">
          Signed in as <span className="font-semibold text-ink">{user.name}</span>
          <span className="block mt-0.5">{user.email}</span>
        </div>
      )}

      <div className="px-3 pb-4">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-muted hover:text-highrisk-text hover:bg-highrisk-bg border border-transparent transition-all duration-200"
        >
          <LogOut size={17} /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {content}
      </aside>
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-ink/20 backdrop-blur-sm" onClick={onClose} />
          <div className="absolute left-0 top-0 h-full w-72 shadow-lifted">{content}</div>
        </div>
      )}
    </>
  );
}
