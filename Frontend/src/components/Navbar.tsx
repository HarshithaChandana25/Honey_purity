import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { HoneyLensLogo } from '@/components/HoneyLensLogo';

const links = [
  { to: '/', label: 'Home' },
  { to: '/#features', label: 'Features' },
  { to: '/#how-it-works', label: 'How It Works' },
  { to: '/#about', label: 'About' },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const handleNav = (to: string) => {
    setOpen(false);
    if (to.includes('#')) {
      const [path, hash] = to.split('#');
      navigate(path);
      setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      navigate(to);
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-md border-b border-line">
      <nav className="max-w-7xl mx-auto px-5 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" aria-label="HoneyLens home"><HoneyLensLogo /></Link>

        <div className="hidden md:flex items-center gap-1">
          {links.map((l) => (
            <button
              key={l.label}
              onClick={() => handleNav(l.to)}
              className="px-4 py-2 rounded-full text-sm font-medium text-muted transition-colors duration-200 hover:text-ink hover:bg-paleBlue"
            >
              {l.label}
            </button>
          ))}
        </div>

        <div className="hidden md:flex items-center gap-3">
          <Link to="/login" className="btn-ghost !px-5 !py-2">Login</Link>
          <Link to="/register" className="btn-primary !px-5 !py-2">Get Started</Link>
        </div>

        <button className="md:hidden p-2 rounded-lg hover:bg-paleBlue transition-colors" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {open && (
        <div className="md:hidden border-t border-line bg-white px-5 py-4 flex flex-col gap-2">
          {links.map((l) => (
            <button key={l.label} onClick={() => handleNav(l.to)} className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-ink hover:bg-paleBlue transition-colors">
              {l.label}
            </button>
          ))}
          <div className="flex gap-3 pt-2">
            <Link to="/login" className="btn-ghost flex-1 !py-2.5" onClick={() => setOpen(false)}>Login</Link>
            <Link to="/register" className="btn-primary flex-1 !py-2.5" onClick={() => setOpen(false)}>Get Started</Link>
          </div>
        </div>
      )}
    </header>
  );
}
