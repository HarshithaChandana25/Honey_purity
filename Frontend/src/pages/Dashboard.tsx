import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import {
  FlaskConical, ScanSearch, ShieldCheck, ShieldAlert, Plus, ArrowRight, Activity, Sparkles, AlertCircle, CloudOff,
} from 'lucide-react';
import { StatCard } from '@/components/StatCard';
import { RiskBadge, StatusBadge, DemoBadge } from '@/components/RiskBadge';
import { statsApi, sampleApi } from '@/services/sampleService';
import { useAuth } from '@/context/AuthContext';
import type { SampleDto } from '@/services/api';
import type { RiskCategory } from '@/types/sample';

interface Stats { total: number; screened: number; low: number; needsVerification: number; }

export function Dashboard() {
  const { user, demoMode } = useAuth();
  const [samples, setSamples] = useState<SampleDto[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const [statsRes, listRes] = await Promise.all([statsApi.get(), sampleApi.list()]);
      if (cancelled) return;
      if (statsRes.ok && statsRes.data) {
        setStats({
          total: statsRes.data.total_samples ?? 0,
          screened: statsRes.data.screened ?? 0,
          low: statsRes.data.low_risk ?? 0,
          needsVerification: statsRes.data.requiring_verification ?? 0,
        });
      }
      if (listRes.ok && listRes.data) {
        setSamples([...listRes.data].sort((a, b) => String(b.registered_at ?? b.created_at ?? '').localeCompare(String(a.registered_at ?? a.created_at ?? ''))));
      } else if (!statsRes.ok && !listRes.ok) {
        setError(listRes.error ?? statsRes.error ?? 'Could not load dashboard data.');
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const derived: Stats = stats ?? {
    total: samples.length,
    screened: samples.filter((s) => s.screening_status === 'complete').length,
    low: samples.filter((s) => s.risk_category === 'low').length,
    needsVerification: samples.filter((s) => s.risk_category === 'borderline' || s.risk_category === 'anomaly').length,
  };

  const riskData = [
    { name: 'Low Physical Risk', value: derived.low, color: '#A9DDBB' },
    { name: 'Borderline / High Uncertainty', value: samples.filter((s) => s.risk_category === 'borderline').length, color: '#F5D98F' },
    { name: 'Anomaly Flagged', value: samples.filter((s) => s.risk_category === 'anomaly').length, color: '#EFA9A3' },
    { name: 'Not Screened', value: derived.total - derived.screened, color: '#E4E0EA' },
  ].filter((d) => d.value > 0);

  const recent = samples.slice(0, 5);
  const activity = samples.filter((s) => s.screening_status === 'complete').slice(0, 4);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-10 h-10 rounded-full border-4 border-lightViolet border-t-[#A98FD6] animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold tracking-tight">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-muted mt-1">Here's your honey screening overview.</p>
        </div>
        {demoMode ? <DemoBadge /> : null}
      </div>

      {error && (
        <div className="rounded-xl bg-highrisk-bg border border-highrisk-border px-4 py-3 text-sm text-highrisk-text flex items-start gap-2">
          <AlertCircle size={16} className="shrink-0 mt-0.5" /> {error}
        </div>
      )}
      {demoMode && !error && (
        <div className="rounded-xl bg-lavender border border-[#E3DAF0] px-4 py-3 text-xs text-ink flex items-start gap-2">
          <CloudOff size={14} className="text-[#7A5EA8] shrink-0 mt-0.5" />
          No backend connected — all figures below come from local demo data and update as you register and screen samples in this browser.
        </div>
      )}

      {/* Stat cards */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard icon={FlaskConical} label="Total Samples Registered" value={derived.total} accent="blue" />
        <StatCard icon={ScanSearch} label="Samples Screened" value={derived.screened} accent="violet" />
        <StatCard icon={ShieldCheck} label="Low Physical Risk" value={derived.low} accent="green" />
        <StatCard icon={ShieldAlert} label="Requiring Verification" value={derived.needsVerification} accent="pink" hint="Borderline or anomaly flagged" />
      </div>

      {/* Quick actions */}
      <div className="grid sm:grid-cols-2 gap-5">
        <Link to="/dashboard/register" className="card p-6 flex items-center justify-between group bg-gradient-to-r from-skyBlue/70 to-white transition-all duration-300 hover:shadow-lifted hover:-translate-y-0.5">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-white flex items-center justify-center text-[#3A7CA5]"><Plus size={20} /></div>
            <div>
              <p className="font-display font-semibold">Register New Sample</p>
              <p className="text-xs text-muted mt-0.5">Add a batch with origin and storage details</p>
            </div>
          </div>
          <ArrowRight size={18} className="text-muted transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
        <Link to="/dashboard/analyse" className="card p-6 flex items-center justify-between group bg-gradient-to-r from-lightViolet/70 to-white transition-all duration-300 hover:shadow-lifted hover:-translate-y-0.5">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-white flex items-center justify-center text-[#7A5EA8]"><ScanSearch size={20} /></div>
            <div>
              <p className="font-display font-semibold">Analyse Honey Sample</p>
              <p className="text-xs text-muted mt-0.5">Upload an image and start AI screening</p>
            </div>
          </div>
          <ArrowRight size={18} className="text-muted transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        {/* Recent samples table */}
        <div className="lg:col-span-3 card overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-line">
            <h2 className="font-display font-semibold">Recent Honey Samples</h2>
            <Link to="/dashboard/history" className="text-xs font-semibold text-[#B05A87] hover:underline">View all</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted uppercase tracking-wide border-b border-line">
                  <th className="px-6 py-3 font-medium">Sample</th>
                  <th className="px-6 py-3 font-medium">Floral Origin</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium">Registered</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((s) => (
                  <tr key={String(s.id)} className="border-b border-line/60 last:border-0 hover:bg-paleBlue/40 transition-colors">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-ink">{s.sample_name}</p>
                      <p className="text-xs text-muted">{s.batch_id ?? s.id}</p>
                    </td>
                    <td className="px-6 py-3.5 text-muted">{s.floral_origin ?? '—'}</td>
                    <td className="px-6 py-3.5"><StatusBadge status={s.screening_status === 'complete' ? 'complete' : 'unscreened'} /></td>
                    <td className="px-6 py-3.5 text-muted">{s.registered_at ?? s.created_at ?? '—'}</td>
                  </tr>
                ))}
                {recent.length === 0 && (
                  <tr><td colSpan={4} className="px-6 py-10 text-center text-muted">No samples yet — register your first one.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Risk distribution */}
        <div className="lg:col-span-2 card p-6">
          <h2 className="font-display font-semibold">Risk Distribution</h2>
          <p className="text-xs text-muted mt-1">Across all registered samples{demoMode ? ' (demo data)' : ''}</p>
          <div className="h-56 mt-4">
            {riskData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={riskData} dataKey="value" innerRadius={52} outerRadius={80} paddingAngle={4} strokeWidth={2} stroke="#FFFFFF">
                    {riskData.map((d) => <Cell key={d.name} fill={d.color} />)}
                  </Pie>
                  <Tooltip formatter={(v, n) => [`${v} sample${v === 1 ? '' : 's'}`, n]} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-muted">No data yet</div>
            )}
          </div>
          <div className="space-y-2 mt-2">
            {riskData.map((d) => (
              <div key={d.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-muted">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} /> {d.name}
                </span>
                <span className="font-semibold text-ink">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent activity */}
      <div className="card p-6">
        <h2 className="font-display font-semibold flex items-center gap-2"><Activity size={18} className="text-[#7A5EA8]" /> Recent Screening Activity</h2>
        {activity.length > 0 ? (
          <ul className="mt-4 space-y-3">
            {activity.map((s) => (
              <li key={String(s.id)} className="flex items-center justify-between gap-4 py-2.5 border-b border-line/50 last:border-0">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-full bg-lavender flex items-center justify-center shrink-0"><Sparkles size={14} className="text-[#7A5EA8]" /></span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{s.sample_name} <span className="text-muted font-normal">was screened</span></p>
                    <p className="text-xs text-muted">{s.batch_id ?? s.id}</p>
                  </div>
                </div>
                {s.risk_category ? <RiskBadge risk={s.risk_category as RiskCategory} size="sm" /> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted mt-4">No screening activity yet. Analyse a sample to see activity here.</p>
        )}
      </div>
    </div>
  );
}
