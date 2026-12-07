import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, UserRound, Eye, EyeOff, Info, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { HoneyLensLogo } from '@/components/HoneyLensLogo';
import { useAuth } from '@/context/AuthContext';
import { isBackendConfigured } from '@/services/api';
import type { UserType } from '@/types/sample';

interface Errors { name?: string; email?: string; password?: string; confirm?: string; userType?: string; }

const userTypes: UserType[] = ['Beekeeper', 'Producer', 'Vendor', 'Consumer'];

const typeIcons: Record<UserType, string> = {
  Beekeeper: 'bg-babyPink',
  Producer: 'bg-skyBlue',
  Vendor: 'bg-lightViolet',
  Consumer: 'bg-lowrisk-bg',
};

export function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', userType: '' as UserType | '' });
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const set = (k: keyof typeof form, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
    setFieldErrors((f) => ({ ...f, [k]: undefined }));
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (form.name.trim().length < 2) e.name = 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Please enter a valid email address.';
    if (form.password.length < 6) e.password = 'Password must be at least 6 characters.';
    if (form.confirm !== form.password) e.confirm = 'Passwords do not match.';
    if (!form.userType) e.userType = 'Please choose your user type.';
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    setServerError('');
    const e = validate();
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    setSubmitting(true);
    const res = await register({ name: form.name.trim(), email: form.email, password: form.password, userType: form.userType as UserType });
    setSubmitting(false);
    if (res.ok) {
      setDone(true);
      setTimeout(() => navigate('/dashboard'), 1400);
      return;
    }
    if (res.fieldErrors) setFieldErrors(res.fieldErrors);
    setServerError(res.error ?? 'Registration failed. Please try again.');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-paleBlue via-white to-lavender flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-lg">
        <div className="flex justify-center mb-8">
          <Link to="/"><HoneyLensLogo size={42} /></Link>
        </div>

        {done ? (
          <div className="card p-10 text-center">
            <CheckCircle2 size={52} className="mx-auto text-lowrisk-text" />
            <h1 className="font-display text-2xl font-bold mt-5">
              {isBackendConfigured() ? 'Account created' : 'Account created (demo)'}
            </h1>
            <p className="text-sm text-muted mt-2">Taking you to your dashboard…</p>
          </div>
        ) : (
          <div className="card p-8">
            <h1 className="font-display text-2xl font-bold text-center">Create your account</h1>
            <p className="text-sm text-muted text-center mt-2">Start screening honey in minutes</p>

            {!isBackendConfigured() && (
              <div className="mt-5 rounded-xl bg-lavender border border-[#E3DAF0] px-4 py-3 flex items-start gap-2.5">
                <Info size={16} className="text-[#7A5EA8] shrink-0 mt-0.5" />
                <p className="text-xs text-ink leading-relaxed">
                  <strong>Demo mode:</strong> registration is stored locally in this prototype only — no real backend account is created.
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
                <label className="input-label" htmlFor="name">Full name</label>
                <div className="relative">
                  <UserRound size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                  <input id="name" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Priya Sharma" className="input-field !pl-11" />
                </div>
                {(errors.name || fieldErrors.name) && <p className="field-error">{errors.name ?? fieldErrors.name}</p>}
              </div>

              <div>
                <label className="input-label" htmlFor="remail">Email</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                  <input id="remail" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="you@example.com" className="input-field !pl-11" />
                </div>
                {(errors.email || fieldErrors.email) && <p className="field-error">{errors.email ?? fieldErrors.email}</p>}
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label className="input-label" htmlFor="rpassword">Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                    <input id="rpassword" type={showPw ? 'text' : 'password'} value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="••••••••" className="input-field !pl-11 !pr-11" />
                    <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted hover:text-ink" aria-label="Toggle password visibility">
                      {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {(errors.password || fieldErrors.password) && <p className="field-error">{errors.password ?? fieldErrors.password}</p>}
                </div>
                <div>
                  <label className="input-label" htmlFor="confirm">Confirm password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                    <input id="confirm" type={showPw ? 'text' : 'password'} value={form.confirm} onChange={(e) => set('confirm', e.target.value)} placeholder="••••••••" className="input-field !pl-11" />
                  </div>
                  {errors.confirm && <p className="field-error">{errors.confirm}</p>}
                </div>
              </div>

              <div>
                <span className="input-label">User type</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {userTypes.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => set('userType', t)}
                      className={`rounded-xl border px-3 py-3 text-sm font-medium transition-all duration-200 ${typeIcons[t]} ${
                        form.userType === t ? 'border-[#D68FB6] ring-4 ring-babyPink/60 shadow-soft' : 'border-line hover:border-[#E3DAF0] opacity-80 hover:opacity-100'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                {errors.userType && <p className="field-error">{errors.userType}</p>}
              </div>

              <button type="submit" className="btn-primary w-full" disabled={submitting}>
                {submitting ? <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" /> : <ArrowRight size={16} />}
                {submitting ? 'Creating account…' : 'Create Account'}
              </button>
            </form>

            <p className="text-sm text-muted text-center mt-6">
              Already have an account? <Link to="/login" className="text-[#B05A87] font-semibold hover:underline">Sign in</Link>
            </p>
          </div>
        )}
        <p className="text-center text-xs text-muted mt-6"><Link to="/" className="hover:underline">← Back to homepage</Link></p>
      </div>
    </div>
  );
}
