import type { LucideIcon } from 'lucide-react';

export function StatCard({ icon: Icon, label, value, accent, hint }: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  accent: 'pink' | 'blue' | 'violet' | 'green';
  hint?: string;
}) {
  const accents: Record<string, string> = {
    pink: 'bg-babyPink text-[#B05A87]',
    blue: 'bg-skyBlue text-[#3A7CA5]',
    violet: 'bg-lightViolet text-[#7A5EA8]',
    green: 'bg-lowrisk-bg text-lowrisk-text',
  };
  return (
    <div className="card p-5 flex items-start gap-4 transition-all duration-200 hover:shadow-lifted hover:-translate-y-0.5">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${accents[accent]}`}>
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-display font-bold mt-0.5">{value}</p>
        {hint && <p className="text-xs text-muted mt-0.5">{hint}</p>}
      </div>
    </div>
  );
}
