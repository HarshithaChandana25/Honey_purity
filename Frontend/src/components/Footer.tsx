import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { HoneyLensLogo } from '@/components/HoneyLensLogo';

export function Footer() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="max-w-7xl mx-auto px-5 lg:px-8 py-12 grid gap-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <HoneyLensLogo />
          <p className="text-sm text-muted mt-4 max-w-sm leading-relaxed">
            Smart Insights. Pure Confidence. HoneyLens supports preliminary honey quality screening with AI-assisted image analysis and digital batch traceability.
          </p>
          <p className="text-xs text-muted/80 mt-4 max-w-sm leading-relaxed">
            HoneyLens provides preliminary screening assessments only. Smartphone image analysis cannot chemically confirm honey purity or adulteration — laboratory verification is required for conclusive results.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-semibold mb-3">Explore</h4>
          <ul className="space-y-2 text-sm text-muted">
            <li><Link to="/#about" className="hover:text-ink transition-colors">About</Link></li>
            <li><Link to="/#features" className="hover:text-ink transition-colors">Features</Link></li>
            <li><a href="mailto:hello@honeylens.app" className="hover:text-ink transition-colors inline-flex items-center gap-1.5"><Mail size={14} /> Contact</a></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold mb-3">Project</h4>
          <ul className="space-y-2 text-sm text-muted">
            <li><button className="hover:text-ink transition-colors" onClick={(e) => e.preventDefault()}>Privacy Policy</button></li>
            <li><span>Student innovation challenge prototype</span></li>
            <li><span>Version 1.0 — Demo build</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-4 text-center text-xs text-muted">
        © {new Date().getFullYear()} HoneyLens — Team prototype for innovation challenge demonstration.
      </div>
    </footer>
  );
}
