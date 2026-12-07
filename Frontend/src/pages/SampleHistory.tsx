import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowUpDown, ChevronLeft, ChevronRight, Eye, FlaskConical, AlertCircle, CloudOff } from 'lucide-react';
import { RiskBadge, StatusBadge, DemoBadge } from '@/components/RiskBadge';
import { sampleApi } from '@/services/sampleService';
import { useAuth } from '@/context/AuthContext';
import type { SampleDto } from '@/services/api';
import type { RiskCategory } from '@/types/sample';

type SortKey = 'registeredAt' | 'sampleName' | 'floralOrigin';

export function SampleHistory() {
  const { demoMode } = useAuth();
  const [samples, setSamples] = useState<SampleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'screened' | 'unscreened'>('all');
  const [riskFilter, setRiskFilter] = useState<'all' | RiskCategory>('all');
  const [sortKey, setSortKey] = useState<SortKey>('registeredAt');
  const [asc, setAsc] = useState(false);
  const [page, setPage] = useState(1);
  const perPage = 6;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await sampleApi.list();
      if (cancelled) return;
      if (res.ok && res.data) setSamples(res.data);
      else setError(res.error ?? 'Could not load samples.');
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    let rows = samples.filter((s) => {
      const q = query.trim().toLowerCase();
      if (q && ![String(s.id), s.sample_name, s.floral_origin ?? ''].some((v) => v.toLowerCase().includes(q))) return false;
      const isScreened = s.screening_status === 'complete';
      if (statusFilter === 'screened' && !isScreened) return false;
      if (statusFilter === 'unscreened' && isScreened) return false;
      if (riskFilter !== 'all' && s.risk_category !== riskFilter) return false;
      return true;
    });
    rows = [...rows].sort((a, b) => {
      const get = (s: SampleDto, k: SortKey) =>
        k === 'registeredAt' ? String(s.registered_at ?? s.created_at ?? '') : k === 'sampleName' ? s.sample_name : String(s.floral_origin ?? '');
      const va = get(a, sortKey).toLowerCase();
      const vb = get(b, sortKey).toLowerCase();
      return asc ? va.localeCompare(vb) : vb.localeCompare(va);
    });
    return rows;
  }, [samples, query, statusFilter, riskFilter, sortKey, asc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  const th = (label: string, key?: SortKey) => (
    <th className="px-5 py-3 font-medium">
      {key ? (
        <button
          onClick={() => { setSortKey(key); setAsc(sortKey === key ? !asc : true); }}
          className="inline-flex items-center gap-1 hover:text-ink transition-colors"
        >
          {label} <ArrowUpDown size={12} className={sortKey === key ? 'text-[#B05A87]' : 'text-muted/50'} />
        </button>
      ) : label}
    </th>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-10 h-10 rounded-full border-4 border-lightViolet border-t-[#A98FD6] animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold tracking-tight">Sample History</h1>
          <p className="text-sm text-muted mt-1">All registered honey samples{demoMode ? ' in this demo workspace' : ''}.</p>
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
          Demo mode — this table shows local demo samples plus any you register in this browser.
        </div>
      )}

      {/* Controls */}
      <div className="card p-4 flex flex-col md:flex-row gap-3 md:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Search by sample ID, name or floral origin…"
            className="input-field !pl-11"
          />
        </div>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as typeof statusFilter); setPage(1); }} className="input-field md:!w-44">
          <option value="all">All statuses</option>
          <option value="screened">Screened</option>
          <option value="unscreened">Not screened</option>
        </select>
        <select value={riskFilter} onChange={(e) => { setRiskFilter(e.target.value as typeof riskFilter); setPage(1); }} className="input-field md:!w-52">
          <option value="all">All risk categories</option>
          <option value="low">Low Physical Risk</option>
          <option value="borderline">Borderline / High Uncertainty</option>
          <option value="anomaly">Anomaly Flagged</option>
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead>
              <tr className="text-left text-xs text-muted uppercase tracking-wide border-b border-line bg-[#FBFAFC]">
                {th('Sample ID')}
                {th('Sample Name', 'sampleName')}
                {th('Floral Origin', 'floralOrigin')}
                {th('Registered', 'registeredAt')}
                <th className="px-5 py-3 font-medium">Screening Status</th>
                <th className="px-5 py-3 font-medium">Risk Category</th>
                <th className="px-5 py-3 font-medium text-right">Details</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const isScreened = s.screening_status === 'complete';
                return (
                  <tr key={String(s.id)} className="border-b border-line/60 last:border-0 hover:bg-paleBlue/40 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-muted">{s.batch_id ?? s.id}</td>
                    <td className="px-5 py-3.5 font-semibold text-ink">{s.sample_name}</td>
                    <td className="px-5 py-3.5 text-muted">{s.floral_origin ?? '—'}</td>
                    <td className="px-5 py-3.5 text-muted">{s.registered_at ?? s.created_at ?? '—'}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={isScreened ? 'complete' : 'unscreened'} /></td>
                    <td className="px-5 py-3.5">{s.risk_category ? <RiskBadge risk={s.risk_category} size="sm" /> : <span className="text-xs text-muted">—</span>}</td>
                    <td className="px-5 py-3.5 text-right">
                      {isScreened ? (
                        <Link to="/dashboard/results" state={{ sampleId: String(s.id) }} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B05A87] hover:underline">
                          <Eye size={14} /> View Details
                        </Link>
                      ) : (
                        <Link to="/dashboard/analyse" state={{ sampleId: String(s.id) }} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3A7CA5] hover:underline">
                          <FlaskConical size={14} /> Analyse
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr><td colSpan={7} className="px-5 py-12 text-center text-muted">No samples match your filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-line text-sm">
          <p className="text-muted text-xs">
            Showing {filtered.length === 0 ? 0 : (safePage - 1) * perPage + 1}–{Math.min(safePage * perPage, filtered.length)} of {filtered.length}
          </p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(Math.max(1, safePage - 1))} disabled={safePage === 1} className="p-2 rounded-lg border border-line disabled:opacity-40 hover:bg-lavender transition-colors" aria-label="Previous page">
              <ChevronLeft size={15} />
            </button>
            <span className="text-xs text-muted px-2">Page {safePage} of {totalPages}</span>
            <button onClick={() => setPage(Math.min(totalPages, safePage + 1))} disabled={safePage === totalPages} className="p-2 rounded-lg border border-line disabled:opacity-40 hover:bg-lavender transition-colors" aria-label="Next page">
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
