import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { QrCode, ShieldCheck, ShieldAlert, FileText, MapPinned, Package, Flower2, Search, Download, AlertCircle } from 'lucide-react';
import { RiskBadge, DemoBadge } from '@/components/RiskBadge';
import { sampleApi, passportApi } from '@/services/sampleService';
import { useAuth } from '@/context/AuthContext';
import type { SampleDto, PassportDto } from '@/services/api';
import type { RiskCategory } from '@/types/sample';

// Simple deterministic QR-style placeholder (visual only, replaced by
// Member 4's real QR module output, e.g. qr_code_url from the backend).
function QrPlaceholder({ seed }: { seed: string }) {
  const size = 21;
  const cells: boolean[] = [];
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  for (let i = 0; i < size * size; i++) {
    h = (h * 1103515245 + 12345) >>> 0;
    cells.push(((h >> 16) & 1) === 1);
  }
  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full" role="img" aria-label="QR code placeholder for batch record">
      <rect width={size} height={size} fill="#FFFFFF" />
      {cells.map((on, i) => {
        const r = Math.floor(i / size);
        const c = i % size;
        if (isFinder(r, c) || !on) return null;
        return <rect key={i} x={c} y={r} width={1} height={1} fill="#34313F" />;
      })}
      {[[0, 0], [0, size - 7], [size - 7, 0]].map(([r, c], i) => (
        <g key={i}>
          <rect x={c} y={r} width={7} height={7} fill="#34313F" />
          <rect x={c + 1} y={r + 1} width={5} height={5} fill="#FFFFFF" />
          <rect x={c + 2} y={r + 2} width={3} height={3} fill="#34313F" />
        </g>
      ))}
    </svg>
  );
}

export function HoneyPassport() {
  const [searchParams] = useSearchParams();
  const { demoMode } = useAuth();
  const [batches, setBatches] = useState<string[]>([]);
  const [batchId, setBatchId] = useState(searchParams.get('batch') ?? '');
  const [batch, setBatch] = useState<PassportDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');
  const [downloaded, setDownloaded] = useState(false);

  // Load available batch IDs (from the sample list) once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await sampleApi.list();
      if (cancelled) return;
      if (res.ok && res.data) {
        const ids = res.data.map((s: SampleDto) => s.batch_id).filter((b): b is string => !!b);
        setBatches(ids);
        setBatchId((cur) => cur || ids[0] || '');
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch the selected passport.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!batchId) {
        setBatch(null);
        setNotFound(false);
        return;
      }
      setLoading(true);
      setNotFound(false);
      setError('');
      const res = await passportApi.get(batchId);
      if (cancelled) return;
      if (res.ok && res.data) setBatch(res.data);
      else if (res.status === 404) setNotFound(true);
      else setError(res.error ?? 'Could not load this passport.');
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [batchId]);

  const labVerified = batch?.lab_verification_status === 'verified';
  const history = (batch?.screening_history ?? []).map((s) => ({
    date: s.date,
    riskCategory: s.risk_category as RiskCategory,
    confidence: s.confidence,
  }));

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold tracking-tight">Digital Honey Passport</h1>
          <p className="text-sm text-muted mt-1">Batch information ready for the QR traceability module (Member 4 integration point).</p>
        </div>
        {demoMode ? <DemoBadge /> : null}
      </div>

      <div className="card p-4">
        <label className="input-label">Select batch</label>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input list="batch-ids" value={batchId} onChange={(e) => setBatchId(e.target.value)} placeholder="Enter or paste a Batch ID…" className="input-field !pl-11" />
            <datalist id="batch-ids">{batches.map((b) => <option key={b} value={b} />)}</datalist>
          </div>
        </div>
        <p className="text-xs text-muted mt-2">Only batches with a completed screening have a passport record in this prototype.</p>
      </div>

      {error && (
        <div className="rounded-xl bg-highrisk-bg border border-highrisk-border px-4 py-3 text-sm text-highrisk-text flex items-start gap-2">
          <AlertCircle size={16} className="shrink-0 mt-0.5" /> {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <div className="w-10 h-10 rounded-full border-4 border-lightViolet border-t-[#A98FD6] animate-spin" />
        </div>
      ) : batch ? (
        <>
          <div className="card p-6 lg:p-8">
            <div className="flex flex-col sm:flex-row items-start justify-between gap-6">
              <div>
                <p className="text-xs font-medium text-muted uppercase tracking-wide">Unique Batch ID</p>
                <p className="font-display text-xl font-bold mt-1">{batch.batch_id ?? batchId}</p>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium mt-3 ${
                  labVerified ? 'bg-lowrisk-bg text-lowrisk-text border-lowrisk-border' : 'bg-line/60 text-muted border-line'
                }`}>
                  {labVerified ? <ShieldCheck size={13} /> : <ShieldAlert size={13} />}
                  {labVerified ? 'Laboratory Verified' : 'Awaiting Laboratory Verification'}
                </span>
              </div>
              <div className="w-36 h-36 rounded-xl border border-line p-2 bg-white shrink-0">
                {batch.qr_code_url ? (
                  <img src={batch.qr_code_url} alt={`QR code for batch ${batch.batch_id ?? batchId}`} className="w-full h-full" />
                ) : (
                  <QrPlaceholder seed={batch.batch_id ?? batchId} />
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-7">
              {[
                { icon: MapPinned, label: 'Producer Details', value: [batch.producer_name, batch.producer_contact].filter(Boolean).join(' · ') || '—' },
                { icon: Flower2, label: 'Floral Origin', value: batch.floral_origin ?? '—' },
                { icon: MapPinned, label: 'Geographical Region', value: [batch.region, batch.district, batch.state].filter(Boolean).join(', ') || '—' },
                { icon: Package, label: 'Harvest Date', value: batch.harvest_date ?? '—' },
                { icon: Package, label: 'Storage Conditions', value: batch.storage_conditions ?? '—' },
                { icon: Package, label: 'Storage Duration', value: batch.storage_duration ?? '—' },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="rounded-xl border border-line bg-gradient-to-br from-paleBlue/50 to-white p-4">
                  <p className="text-xs text-muted flex items-center gap-1.5"><Icon size={13} /> {label}</p>
                  <p className="text-sm font-semibold mt-1.5 leading-snug">{value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Screening history */}
          <div className="card p-6">
            <h2 className="font-display font-semibold">Screening History</h2>
            {history.length > 0 ? (
              <ul className="mt-4 space-y-3">
                {history.map((s, i) => (
                  <li key={i} className="flex flex-wrap items-center justify-between gap-3 py-2.5 border-b border-line/50 last:border-0">
                    <div className="text-sm">
                      <span className="font-semibold text-ink">Preliminary AI screening</span>
                      <span className="text-muted"> — {s.date}{typeof s.confidence === 'number' ? ` · confidence ${(s.confidence * 100).toFixed(0)}%` : ''}</span>
                    </div>
                    <RiskBadge risk={s.riskCategory} size="sm" />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted mt-3">No screening history is attached to this batch yet.</p>
            )}
          </div>

          {/* Lab reports */}
          <div className="card p-6">
            <h2 className="font-display font-semibold">Laboratory Reports</h2>
            {(batch.lab_reports ?? []).length > 0 ? (
              <ul className="mt-4 space-y-3">
                {batch.lab_reports!.map((r) => (
                  <li key={r.title} className="flex items-center justify-between py-2.5 border-b border-line/50 last:border-0 text-sm">
                    <span className="flex items-center gap-2 font-medium text-ink"><FileText size={15} className="text-[#3A7CA5]" /> {r.title}</span>
                    <span className="text-xs text-muted">{r.date}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted mt-3 leading-relaxed">
                No verified laboratory reports are attached to this batch. HoneyLens does not mark a batch as laboratory certified unless an actual verified laboratory record exists.
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-4 pb-4">
            <button
              onClick={() => { setDownloaded(true); setTimeout(() => setDownloaded(false), 2200); }}
              className="btn-primary"
            >
              <Download size={16} /> {downloaded ? 'Passport saved' : 'Download Passport Summary'}
            </button>
            <Link to="/dashboard/history" className="btn-ghost">Back to Sample History</Link>
          </div>
        </>
      ) : (
        <div className="card p-10 text-center">
          <QrCode size={44} className="mx-auto text-muted" />
          <h2 className="font-display text-xl font-bold mt-4">No passport record found</h2>
          <p className="text-sm text-muted mt-2 max-w-sm mx-auto">
            {notFound || batchId
              ? `No batch record exists for "${batchId}"${demoMode ? ' in this demo workspace' : ''}.`
              : 'No batches are available yet.'}{' '}
            Screen a sample first to generate its passport record.
          </p>
          <Link to="/dashboard/analyse" className="btn-primary mt-6">Analyse a Sample</Link>
        </div>
      )}
    </div>
  );
}
