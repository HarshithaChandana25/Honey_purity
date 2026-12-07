import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, Info, ArrowRight, AlertCircle, CloudOff } from 'lucide-react';
import { HoneyLensLogo } from '@/components/HoneyLensLogo';
import { useAuth } from '@/context/AuthContext';
import { isBackendConfigured } from '@/services/api';

interface Errors { email?: string; password?: string; }

export function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const validate = (): Errors => {
    const e: Errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Please enter a valid email address.';
    if (password.length < 6) e.password = 'Password must be at least 6 characters.';
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    setServerError('');
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    setSubmitting(true);
    const res = await login(email, password);
    setSubmitting(false);
    if (res.ok) {
      navigate('/dashboard');
      return;
    }
    if (res.fieldErrors) setFieldErrors(res.fieldErrors);
    setServerError(res.error ?? 'Sign in failed. Please try again.');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-softPink via-white to-paleBlue flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-8">
          <Link to="/"><HoneyLensLogo size={42} /></Link>
        </div>
        <div className="card p-8">
          <h1 className="font-display text-2xl font-bold text-center">Welcome back</h1>
          <p className="text-sm text-muted text-center mt-2">Sign in to your HoneyLens workspace</p>

          {!isBackendConfigured() ? (
            <div className="mt-5 rounded-xl bg-lavender border border-[#E3DAF0] px-4 py-3 flex items-start gap-2.5">
              <Info size={16} className="text-[#7A5EA8] shrink-0 mt-0.5" />
              <p className="text-xs text-ink leading-relaxed">
                <strong>Demo mode:</strong> no backend is connected, so sign-in is simulated locally. Any valid email and 6+ character password works — no real account is created.
              </p>
            </div>
          ) : (
            <div className="mt-5 rounded-xl bg-paleBlue border border-[#C9E8F6] px-4 py-3 flex items-start gap-2.5">
              <CloudOff size={16} className="text-[#3A7CA5] shrink-0 mt-0.5" />
              <p className="text-xs text-ink leading-relaxed">
                Connected to the HoneyLens backend. Sign in with your registered account credentials.
              </p>
            </div>
          )}

          {serverError && (
            <div className="mt-5 rounded-xl bg-highrisk-bg border border-highrisk-border px-4 py-3 flex items-start gap-2.5 text-sm text-highrisk-text">
              <AlertCircle size={16} className="shrink-0 mt-0.5" /> {serverError}
            </div>
          )}

          <form onSubmit={submit} className="mt-6 space-y-5" noValidate>
            <div>
              <label className="input-label" htmlFor="email">Email address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                <input id="email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setFieldErrors((f) => ({ ...f, email: undefined })); }} placeholder="you@example.com" className="input-field !pl-11" />
              </div>
              {(errors.email || fieldErrors.email) && <p className="field-error">{errors.email ?? fieldErrors.email}</p>}
            </div>

            <div>
              <label className="input-label" htmlFor="password">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                <input id="password" type={showPw ? 'text' : 'password'} value={password} onChange={(e) => { setPassword(e.target.value); setFieldErrors((f) => ({ ...f, password: undefined })); }} placeholder="••••••••" className="input-field !pl-11 !pr-11" />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted hover:text-ink transition-colors" aria-label={showPw ? 'Hide password' : 'Show password'}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {(errors.password || fieldErrors.password) && <p className="field-error">{errors.password ?? fieldErrors.password}</p>}
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 cursor-pointer select-none text-muted">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="w-4 h-4 rounded border-line accent-[#D68FB6]" />
                Remember me
              </label>
              <button type="button" onClick={(e) => e.preventDefault()} className="text-[#B05A87] hover:underline font-medium">Forgot password?</button>
            </div>

            <button type="submit" className="btn-primary w-full" disabled={submitting}>
              {submitting ? <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" /> : <ArrowRight size={16} />}
              {submitting ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <p className="text-sm text-muted text-center mt-6">
            New to HoneyLens? <Link to="/register" className="text-[#B05A87] font-semibold hover:underline">Create an account</Link>
          </p>
        </div>
        <p className="text-center text-xs text-muted mt-6"><Link to="/" className="hover:underline">← Back to homepage</Link></p>
      </div>
    </div>
  );
}
