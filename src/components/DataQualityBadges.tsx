import { ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react';

export function DataQualityBadge({ flags, compact = false }: { flags: string[]; compact?: boolean }) {
  if (!flags.length) {
    if (compact) return null;
    return <span className="inline-flex items-center gap-1 text-[10px] text-status-success font-medium" title="Data quality: good"><ShieldCheck className="w-3 h-3" />{!compact && 'Clean'}</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 text-[10px] text-status-warning font-medium cursor-help"
      title={`Issues: ${flags.join(', ')}`}>
      <ShieldAlert className="w-3 h-3" />{!compact && `${flags.length}`}
    </span>
  );
}

export function ConfidenceIndicator({ score }: { score: number }) {
  const lvl = score >= 80 ? 'high' : score >= 50 ? 'med' : 'low';
  const m = { high: { I: ShieldCheck, c: 'text-status-success', bg: 'bg-status-success-bg' }, med: { I: ShieldQuestion, c: 'text-status-warning', bg: 'bg-status-warning-bg' }, low: { I: ShieldAlert, c: 'text-status-danger', bg: 'bg-status-danger-bg' } }[lvl];
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${m.c} ${m.bg}`}
      aria-label={`Confidence: ${score}%`}><m.I className="w-3 h-3" />{score}%</span>
  );
}
