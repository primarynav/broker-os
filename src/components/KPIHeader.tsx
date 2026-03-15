import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { ReactNode } from 'react';

export interface KPICardData {
  label: string;
  value: string | number;
  trend?: number;
  trendLabel?: string;
  icon?: ReactNode;
}

function Trend({ value, label }: { value: number; label?: string }) {
  const pos = value > 0;
  const flat = value === 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-[11px] font-semibold ${flat ? 'text-ink-placeholder' : pos ? 'text-status-success' : 'text-status-danger'}`}
      aria-label={`${value > 0 ? '+' : ''}${value}% ${label ?? ''}`}>
      {flat ? <Minus className="w-3 h-3" /> : pos ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
      {value > 0 && '+'}{value}%
      {label && <span className="font-normal text-ink-placeholder ml-0.5">{label}</span>}
    </span>
  );
}

export default function KPIHeader({ cards }: { cards: KPICardData[] }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5" role="region" aria-label="Key performance indicators">
      {cards.map(c => (
        <div key={c.label} className="bg-surface-primary rounded-xl border border-line-subtle p-3.5 hover:shadow-sm transition-shadow">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-placeholder">{c.label}</span>
            {c.icon && <span className="text-ink-placeholder">{c.icon}</span>}
          </div>
          <div className="text-[22px] font-extrabold text-ink-primary leading-none">{c.value}</div>
          {c.trend !== undefined && <div className="mt-1.5"><Trend value={c.trend} label={c.trendLabel} /></div>}
        </div>
      ))}
    </div>
  );
}
