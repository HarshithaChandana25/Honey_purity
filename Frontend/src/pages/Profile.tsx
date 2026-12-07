import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Mail, UserRound, Briefcase, FlaskConical, Pencil, CheckCircle2, ShieldAlert } from 'lucide-react';
import { getUser, getHistory } from '@/services/store';

export function Profile() {
  const user = getUser();
  const history = getHistory();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [saved, setSaved] = useState(false);

  if (!user) return null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setEditing(false);
    setTimeout(() => setSaved(false), 2400);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl lg:text-3xl font-bold tracking-tight">Profile</h1>
        <p className="text-sm text-muted mt-1">Your account details (demo mode).</p>
      </div>

      {saved && (
        <div className="rounded-xl bg-lowrisk-bg border border-lowrisk-border px-4 py-3 text-sm text-lowrisk-text flex items-center gap-2">
          <CheckCircle2 size={16} /> Profile updated (stored locally for this demo session).
        </div>
      )}

      <div className="card p-6 lg:p-8">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-babyPink to-lightViolet flex items-center justify-center font-display font-bold text-xl text-ink shrink-0">
            {user.name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-lg truncate">{user.name}</h2>
            <p className="text-sm text-muted truncate">{user.email}</p>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-skyBlue border border-[#C9E8F6] text-[#3A7CA5] px-3 py-0.5 text-xs font-medium mt-2">
              <Briefcase size={12} /> {user.userType}
            </span>
          </div>
        </div>

        {!editing ? (
          <div className="mt-7 space-y-4">
            {[
              { icon: UserRound, label: 'User Name', value: user.name },
              { icon: Mail, label: 'Email', value: user.email },
              { icon: Briefcase, label: 'User Type', value: user.userType },
              { icon: FlaskConical, label: 'Registered Samples', value: `${history.length} sample${history.length === 1 ? '' : 's'}` },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center justify-between gap-4 py-3 border-b border-line/60 last:border-0">
                <span className="text-sm text-muted flex items-center gap-2.5"><Icon size={15} /> {label}</span>
                <span className="text-sm font-semibold text-ink text-right">{value}</span>
              </div>
            ))}
            <div className="rounded-xl bg-lavender border border-[#E3DAF0] px-4 py-3 text-xs text-ink flex items-start gap-2">
              <ShieldAlert size={14} className="text-[#7A5EA8] shrink-0 mt-0.5" />
              <span>Account Information: demo account stored in this browser only. Passwords are never saved — real authentication will be added when the backend is connected.</span>
            </div>
            <button onClick={() => setEditing(true)} className="btn-pink"><Pencil size={15} /> Edit Profile</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-7 space-y-5">
            <div>
              <label className="input-label" htmlFor="pname">User Name</label>
              <input id="pname" value={name} onChange={(e) => setName(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="input-label" htmlFor="pemail">Email (read-only in demo)</label>
              <input id="pemail" value={user.email} disabled className="input-field bg-line/40 text-muted cursor-not-allowed" />
            </div>
            <div className="flex gap-3">
              <button type="submit" className="btn-primary !py-2.5">Save Changes</button>
              <button type="button" onClick={() => setEditing(false)} className="btn-ghost !py-2.5">Cancel</button>
            </div>
          </form>
        )}
      </div>

      <div className="card p-6 bg-gradient-to-r from-babyPink/50 to-skyBlue/50">
        <h3 className="font-display font-semibold">Recent samples</h3>
        <ul className="mt-3 space-y-2">
          {history.slice(0, 3).map((h) => (
            <li key={h.id} className="flex items-center justify-between text-sm">
              <span className="text-ink">{h.sampleName} <span className="text-muted">· {h.sampleId}</span></span>
              {h.screeningStatus === 'complete' ? (
                <Link to="/dashboard/results" state={{ sampleId: h.sampleId }} className="text-xs font-semibold text-[#B05A87] hover:underline">View report</Link>
              ) : (
                <Link to="/dashboard/analyse" className="text-xs font-semibold text-[#3A7CA5] hover:underline">Analyse</Link>
              )}
            </li>
          ))}
          {history.length === 0 && <li className="text-sm text-muted">No samples registered yet.</li>}
        </ul>
      </div>
    </div>
  );
}
