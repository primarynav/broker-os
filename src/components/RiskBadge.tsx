import { Shield, AlertCircle, ShieldAlert } from 'lucide-react';
import type { RiskLevel } from '../types';
import { getRiskTier, RISK_TIER_CONFIG, type RiskTier } from '../data/classificationLayer';

const ICON: Record<RiskTier, typeof Shield> = {
  Low:   Shield,
  Watch: AlertCircle,
  Urgent: ShieldAlert,
};

/** Displays standardized Risk Tier (Low, Watch, Urgent) from internal RiskLevel. */
export default function RiskBadge({ level, compact = false }: { level: RiskLevel; compact?: boolean }) {
  const tier = getRiskTier(level);
  const c = RISK_TIER_CONFIG[tier];
  const I = ICON[tier];
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-[2px] rounded-md text-[10px] font-semibold border"
      style={{ color: c.color, background: c.bg, borderColor: c.color + '28' }} title={c.label} aria-label={c.label}>
      <I className="w-3 h-3" />
      {!compact && c.label}
    </span>
  );
}
