import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Palette, Droplet, Waves, Snowflake, CircleDot, Wind, Sparkles, AlertTriangle,
  Percent, ClipboardList, Download, QrCode, Info, CheckCircle2, Search, CloudOff,
} from 'lucide-react';
import { RiskBadge, DemoBadge } from '@/components/RiskBadge';
import { sampleApi, screeningApi } from '@/services/sampleService';
import { useAuth } from '@/context/AuthContext';
import type { SampleDto, ScreeningDto } from '@/services/api';
import type { RiskCategory, VisualFeature } from '@/types/sample';

const featureIcons: Record<string, typeof Palette> = {
  'Colour Analysis': Palette,
  'Clarity Assessment': Droplet,
  'Texture Analysis': Waves,
  'Visible Crystallisation': Snowflake,
  'Bubble Detection': CircleDot,
  'Flow Behaviour': Wind,
};

const riskLabels: Record<RiskCategory, string> = {
  low: 'Low Physical Risk',
  borderline: 'Borderline / High Uncertainty',
  anomaly: 'Anomaly Flagged',
};

function ScreeningReport({ sampleId, demoMode }: { sampleId: string; demoMode: boolean }) {
  const [sample, setSample] = useState<SampleDto | null>(null);
  const [result, setResult] = useState<ScreeningDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      const [sRes, rRes] = await Promise.all([sampleApi.get(sampleId), screeningApi.get(sampleId)]);
      if (cancelled) return;
      setSample(sRes.ok && sRes.data ? sRes.data : null);
      setResult(rRes.ok && rRes.data ? rRes.data : null);
      if (!sRes.ok) setError(sRes.error ?? 'Could not load this sample.');
      else if (!rRes.ok && rRes.status !== 404) setError(rRes.error ?? 'Could not load the screening result.');
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [sampleId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-10 h-10 rounded-full border-4 border-lightViolet border-t-[#A98FD6] animate-spin" />
      </div>
    );
  }

  if (!sample) {
    return (
      <div className="card p-10 text-center max-w-md mx-auto mt-10">
        <Search size={40} className="mx-auto text-muted" />
        <h2 className="font-display text-xl font-bold mt-4">Sample not found</h2>
        <p className="text-sm text-muted mt-2">{error || `The sample ID "${sampleId}" could not be loaded.`}</p>
        <Link to="/dashboard/history" className="btn-primary mt-6">Sample History</Link>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="card p-10 text-center max-w-md mx-auto mt-10">
        <Sparkles size={40} className="mx-auto text-[#7A5EA8]" />
        <h2 className="font-display text-xl font-bold mt-4">Not screened yet</h2>
        <p className="text-sm text-muted mt-2">"{sample.sample_name}" ({sample.id}) has no screening result. Upload an image and start AI screening first.</p>
        <Link to="/dashboard/analyse" className="btn-primary mt-6">Analyse Sample</Link>
      </div>
    );
  }

  const risk: RiskCategory = result.risk_category ?? 'borderline';
  const features: VisualFeature[] = result.features ?? [];
  const patterns = result.unusual_patterns ?? [];
  const steps = result.recommended_next_steps ?? [];

  const riskAccent: Record<RiskCategory, string> = {
    low: 'from-lowrisk-bg to-white border-lowrisk-border',
    borderline: 'from-midrisk-bg to-white border-midrisk-border',
    anomaly: 'from-highrisk-bg to-white border-highrisk-border',
  };

  const downloadReport = () => {
    const lines = [
      'HONEYLENS SCREENING REPORT',
      '==========================',
      demoMode ? '*** GENERATED IN DEMO MODE — SIMULATED DATA ***' : '',
      `Sample ID: ${sample.id}`,
      `Sample Name: ${sample.sample_name}`,
      `Batch ID: ${sample.batch_id ?? '—'}`,
      `Analysis Date: ${result.analyzed_at ?? '—'}`,
      `Risk Category: ${riskLabels[risk].toUpperCase()}`,
      typeof result.confidence === 'number' ? `Model Confidence: ${(result.confidence * 100).toFixed(0)}%` : '',
      '',
      'Visual Features:',
      ...features.map((f) => `  - ${f.label}: ${f.value}${f.note ? ` (${f.note})` : ''}`),
      '',
      `Summary: ${result.summary ?? '—'}`,
      patterns.length ? `Unusual Patterns: ${patterns.join('; ')}` : 'Unusual Patterns: none flagged',
      '',
      'Recommended Next Steps:',
      ...steps.map((s) => `  - ${s}`),
      '',
      'DISCLAIMER: This is a preliminary screening assessment. Image analysis cannot chemically confirm honey purity or adulteration. Laboratory verification is required for conclusive results.',
    ].filter((l) => l !== '');
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HoneyLens-Report-${sample.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-7 max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold tracking-tight">Honey Screening Report</h1>
          <p className="text-sm text-muted mt-1">Preliminary visual screening assessment</p>
        </div>
        {demoMode ? <DemoBadge /> : null}
      </div>

      {/* Sample header card */}
      <div className="card p-6 flex flex-col sm:flex-row gap-6">
        {sample.image_url ? (
          <img src={sample.image_url.startsWith('data:') ? sample.image_url : sample.image_url} alt={sample.sample_name} className="w-full sm:w-44 h-36 object-cover rounded-xl border border-line" />
        ) : (
          <div className="w-full sm:w-44 h-36 rounded-xl bg-gradient-to-br from-babyPink to-lightViolet flex items-center justify-center text-[#B05A87]">
            <Droplet size={34} />
          </div>
        )}
        <div className="flex-1 grid grid-cols-2 gap-x-6 gap-y-3 text-sm content-start">
          {[
            ['Sample ID', String(sample.id)],
            ['Sample Name', sample.sample_name],
            ['Analysis Date', result.analyzed_at ?? '—'],
            ['Floral Origin', sample.floral_origin ?? '—'],
          ].map(([k, v]) => (
            <div key={k}>
              <p className="text-xs text-muted">{k}</p>
              <p className="font-semibold mt-0.5">{v}</p>
            </div>
          ))}
          <div className="col-span-2 sm:col-span-1">
            <p className="text-xs text-muted mb-1">Screening Status</p>
            <RiskBadge risk={risk} size="sm" />
          </div>
        </div>
      </div>

      {/* Confidence banner */}
      <div className={`rounded-2xl border bg-gradient-to-r p-6 ${riskAccent[risk]}`}>
        <div className="flex items-start gap-4">
          {risk === 'low' ? <CheckCircle2 size={22} className="text-lowrisk-text shrink-0 mt-0.5" /> : <AlertTriangle size={22} className={risk === 'anomaly' ? 'text-highrisk-text shrink-0 mt-0.5' : 'text-midrisk-text shrink-0 mt-0.5'} />}
          <div className="flex-1">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display font-semibold text-lg">{risk === 'low' ? 'No unusual visual patterns flagged' : 'Attention needed'}</h2>
              {typeof result.confidence === 'number' && (
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold bg-white/80 rounded-full px-3 py-1">
                  <Percent size={13} /> Model confidence: {(result.confidence * 100).toFixed(0)}%
                </span>
              )}
            </div>
            <p className="text-sm text-ink/80 leading-relaxed mt-2">
              {result.summary ?? 'The screening service did not return a summary for this assessment.'}
            </p>
            {typeof result.confidence === 'number' && (
              <>
                <div className="mt-3 h-2 rounded-full bg-white/70 overflow-hidden">
                  <div className="h-full rounded-full bg-ink/20" style={{ width: `${Math.min(100, result.confidence * 100)}%` }} />
                </div>
                <p className="text-xs text-ink/60 mt-2">Lower confidence means greater uncertainty — treat this result as a prompt for verification, not a verdict.</p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Extracted features */}
      {features.length > 0 && (
        <div>
          <h2 className="font-display font-semibold text-lg mb-4">Extracted Visual Features</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {features.map((f, i) => {
              const Icon = featureIcons[f.label] ?? Sparkles;
              return (
                <div key={`${f.label}-${i}`} className="card p-5 flex items-start gap-4">
                  <span className="w-10 h-10 rounded-xl bg-lightViolet text-[#7A5EA8] flex items-center justify-center shrink-0"><Icon size={18} /></span>
                  <div className="min-w-0">
                    <p className="text-xs text-muted">{f.label}</p>
                    <p className="font-semibold text-sm mt-0.5">{f.value}</p>
                    {f.note && <p className="text-xs text-muted mt-1">{f.note}</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Summary + patterns */}
        <div className="card p-6">
          <h3 className="font-display font-semibold flex items-center gap-2"><Sparkles size={17} className="text-[#7A5EA8]" /> AI Analysis Summary</h3>
          <p className="text-sm text-muted leading-relaxed mt-3">{result.summary ?? 'No summary returned by the screening service.'}</p>
          <h4 className="text-sm font-semibold mt-5 mb-2">Identified Unusual Patterns</h4>
          {patterns.length > 0 ? (
            <ul className="space-y-1.5">
              {patterns.map((p) => (
                <li key={p} className="text-sm text-ink flex items-start gap-2"><AlertTriangle size={14} className="text-midrisk-text shrink-0 mt-0.5" /> {p}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No unusual visual patterns were flagged for this sample.</p>
          )}
        </div>

        {/* Next steps */}
        <div className="card p-6 bg-paleBlue/50">
          <h3 className="font-display font-semibold flex items-center gap-2"><ClipboardList size={17} className="text-[#3A7CA5]" /> Recommended Next Steps</h3>
          {steps.length > 0 ? (
            <ol className="mt-4 space-y-3">
              {steps.map((s, i) => (
                <li key={s} className="flex items-start gap-3 text-sm text-ink">
                  <span className="w-6 h-6 rounded-full bg-white border border-line flex items-center justify-center text-xs font-bold shrink-0">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted mt-3">No next steps were returned for this assessment.</p>
          )}
        </div>
      </div>

      {/* Disclaimer + actions */}
      <div className="rounded-2xl bg-lavender border border-[#E3DAF0] p-5 flex items-start gap-3">
        <Info size={18} className="text-[#7A5EA8] shrink-0 mt-0.5" />
        <p className="text-xs text-ink leading-relaxed">
          <strong>Disclaimer:</strong> this report is a preliminary screening assessment{demoMode ? ' produced in demo mode with simulated data' : ''}. Smartphone image analysis cannot chemically confirm honey purity or adulteration. Samples flagged as borderline or anomalous — and any sample destined for sale — require appropriate laboratory verification.
        </p>
      </div>

      <div className="flex flex-wrap gap-4 pb-4">
        <button onClick={downloadReport} className="btn-primary"><Download size={16} /> Download Screening Report</button>
        <Link to={`/dashboard/passport?batch=${sample.batch_id ?? ''}`} className="btn-ghost"><QrCode size={16} /> View Digital Honey Passport</Link>
      </div>
    </div>
  );
}

export function ScreeningResults() {
  const location = useLocation() as { state?: { sampleId?: string } };
  const { demoMode } = useAuth();
  const [samples, setSamples] = useState<SampleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(location.state?.sampleId ?? '');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await sampleApi.list();
      if (cancelled) return;
      if (res.ok && res.data) {
        const screened = res.data.filter((s) => s.screening_status === 'complete');
        setSamples(screened);
        if (!location.state?.sampleId && screened.length > 0) setSelected(String(screened[0].id));
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [location.state?.sampleId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-10 h-10 rounded-full border-4 border-lightViolet border-t-[#A98FD6] animate-spin" />
      </div>
    );
  }

  if (samples.length === 0) {
    return (
      <div className="max-w-md mx-auto card p-10 text-center mt-10">
        <Sparkles size={44} className="mx-auto text-[#7A5EA8]" />
        <h2 className="font-display text-xl font-bold mt-4">No screening results yet</h2>
        <p className="text-sm text-muted mt-2">Upload a honey sample image and run AI screening to see results here.</p>
        <Link to="/dashboard/analyse" className="btn-primary mt-6">Analyse a Sample</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium text-muted">Viewing report for:</label>
        <select value={selected} onChange={(e) => setSelected(e.target.value)} className="input-field !w-auto min-w-[16rem]">
          {samples.map((s) => <option key={String(s.id)} value={String(s.id)}>{s.sample_name} — {s.id}</option>)}
        </select>
        {demoMode && <CloudOff size={15} className="text-[#7A5EA8]" aria-label="Demo mode" />}
      </div>
      {selected && <ScreeningReport sampleId={selected} demoMode={demoMode} />}
    </div>
  );
}
