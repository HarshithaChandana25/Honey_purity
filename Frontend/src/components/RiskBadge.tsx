import { ShieldAlert, ShieldQuestion, ShieldCheck } from 'lucide-react';
import type { RiskCategory, ScreeningStatus } from '@/types/sample';

const riskStyles: Record<RiskCategory, { label: string; cls: string }> = {
  low: { label: 'Low Physical Risk', cls: 'bg-lowrisk-bg text-lowrisk-text border-lowrisk-border' },
  borderline: { label: 'Borderline / High Uncertainty', cls: 'bg-midrisk-bg text-midrisk-text border-midrisk-border' },
  anomaly: { label: 'Anomaly Flagged', cls: 'bg-highrisk-bg text-highrisk-text border-highrisk-border' },
};

export function RiskBadge({ risk, size = 'md' }: { risk: RiskCategory; size?: 'sm' | 'md' }) {
  const s = riskStyles[risk];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${s.cls} ${size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3.5 py-1.5 text-sm'}`}>
      {risk === 'low' ? <ShieldCheck size={size === 'sm' ? 13 : 15} /> : risk === 'borderline' ? <ShieldQuestion size={size === 'sm' ? 13 : 15} /> : <ShieldAlert size={size === 'sm' ? 13 : 15} />}
      {s.label}
    </span>
  );
}

export function StatusBadge({ status }: { status: ScreeningStatus }) {
  const map: Record<ScreeningStatus, { label: string; cls: string }> = {
    unscreened: { label: 'Not Screened', cls: 'bg-line/60 text-muted border-line' },
    in_progress: { label: 'Screening…', cls: 'bg-lightViolet text-[#7A5EA8] border-[#DCCEEF]' },
    complete: { label: 'Screened', cls: 'bg-paleBlue text-[#3A7CA5] border-[#C9E8F6]' },
  };
  const s = map[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${s.cls}`}>
      {s.label}
    </span>
  );
}

export function DemoBadge({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-lavender border border-[#E3DAF0] text-[#7A5EA8] px-3 py-1 text-xs font-semibold ${className}`}>
      DEMO MODE — SIMULATED DATA, NOT LABORATORY RESULTS
    </span>
  );
}
