/**
 * The Classification Layer — A single, standardized performance language
 * across brokers, markets, and managers.
 *
 * "Every broker gets a visible, labeled state."
 * This is the foundation — without it, everything downstream is subjective.
 */

import type { Broker, JourneyStage, RiskLevel, Segment } from '../types';

/* ─── Standardized classification types ─── */

export type ContributionTier = 'High' | 'Mid' | 'Emerging';
export type JourneyStageLabel = 'Onboarding' | 'Growing' | 'Stable' | 'At Risk';
export type RiskTier = 'Low' | 'Watch' | 'Urgent';
export type PerformanceVsNorm = 'Above' | 'On Track' | 'Below';

export interface BrokerClassification {
  contributionTier: ContributionTier;
  journeyStage: JourneyStageLabel;
  riskTier: RiskTier;
  performanceVsNorm: PerformanceVsNorm;
}

/* ─── Config: labels, colors, descriptions ─── */

export const CONTRIBUTION_TIER_CONFIG: Record<ContributionTier, { label: string; color: string; bg: string }> = {
  High:     { label: 'High',     color: '#0d8a4a', bg: '#e8faf0' },
  Mid:      { label: 'Mid',      color: '#1a6dcc', bg: '#e6f1ff' },
  Emerging: { label: 'Emerging', color: '#c27800', bg: '#fff6e5' },
};

export const JOURNEY_STAGE_LABEL_CONFIG: Record<JourneyStageLabel, { label: string; color: string; bg: string }> = {
  Onboarding: { label: 'Onboarding', color: '#7d3eff', bg: '#f5f0ff' },
  Growing:    { label: 'Growing',    color: '#1a6dcc', bg: '#e6f1ff' },
  Stable:     { label: 'Stable',     color: '#0d8a4a', bg: '#e8faf0' },
  'At Risk':  { label: 'At Risk',    color: '#c9233a', bg: '#fde8eb' },
};

export const RISK_TIER_CONFIG: Record<RiskTier, { label: string; color: string; bg: string }> = {
  Low:    { label: 'Low',    color: '#0d8a4a', bg: '#e8faf0' },
  Watch:  { label: 'Watch',  color: '#c27800', bg: '#fff6e5' },
  Urgent: { label: 'Urgent', color: '#c9233a', bg: '#fde8eb' },
};

export const PERFORMANCE_VS_NORM_CONFIG: Record<PerformanceVsNorm, { label: string; color: string; bg: string }> = {
  Above:    { label: 'Above',    color: '#0d8a4a', bg: '#e8faf0' },
  'On Track': { label: 'On Track', color: '#1a6dcc', bg: '#e6f1ff' },
  Below:    { label: 'Below',    color: '#c9233a', bg: '#fde8eb' },
};

/* ─── Mapping: internal values → classification labels ─── */

const JOURNEY_STAGE_MAP: Record<JourneyStage, JourneyStageLabel> = {
  onboarding: 'Onboarding',
  ramping:    'Growing',
  performing: 'Stable',
  mature:     'Stable',
  declining:  'At Risk',
};

const RISK_TIER_MAP: Record<RiskLevel, RiskTier> = {
  low:      'Low',
  medium:   'Watch',
  high:     'Watch',
  critical: 'Urgent',
};

function getContributionTier(segment: Segment): ContributionTier {
  if (segment === 'A' || segment === 'B') return 'High';
  if (segment === 'C') return 'Mid';
  return 'Emerging';
}

function getPerformanceVsNorm(broker: Broker): PerformanceVsNorm {
  const sales = broker.kpis.avgNewSales.current;
  const bm = broker.kpis.avgNewSales.benchmark;
  if (!bm || bm === 0) return 'On Track';
  const ratio = sales / bm;
  if (ratio >= 1.1) return 'Above';
  if (ratio >= 0.9) return 'On Track';
  return 'Below';
}

/* ─── Public API ─── */

/** Get the standardized classification for a broker. */
export function getBrokerClassification(broker: Broker): BrokerClassification {
  return {
    contributionTier: getContributionTier(broker.segment),
    journeyStage: JOURNEY_STAGE_MAP[broker.journeyStage],
    riskTier: RISK_TIER_MAP[broker.riskSignals.retentionRisk],
    performanceVsNorm: getPerformanceVsNorm(broker),
  };
}

/** Map internal JourneyStage to classification label. */
export function getJourneyStageLabel(stage: JourneyStage): JourneyStageLabel {
  return JOURNEY_STAGE_MAP[stage];
}

/** Map internal RiskLevel to Risk Tier. */
export function getRiskTier(level: RiskLevel): RiskTier {
  return RISK_TIER_MAP[level];
}

/** Reverse maps for filtering (classification label → internal values). */
export const JOURNEY_STAGE_LABEL_TO_INTERNAL: Record<JourneyStageLabel, JourneyStage[]> = {
  Onboarding: ['onboarding'],
  Growing: ['ramping'],
  Stable: ['performing', 'mature'],
  'At Risk': ['declining'],
};

export const RISK_TIER_TO_INTERNAL: Record<RiskTier, RiskLevel[]> = {
  Low: ['low'],
  Watch: ['medium', 'high'],
  Urgent: ['critical'],
};

export const CONTRIBUTION_TIER_TO_SEGMENTS: Record<ContributionTier, Segment[]> = {
  High: ['A', 'B'],
  Mid: ['C'],
  Emerging: ['D', 'F'],
};

/** Check if broker matches classification filters. */
export function brokerMatchesClassification(
  broker: Broker,
  filters: {
    contributionTiers?: ContributionTier[];
    journeyStages?: JourneyStageLabel[];
    riskTiers?: RiskTier[];
    performanceVsNorm?: PerformanceVsNorm[];
  }
): boolean {
  const c = getBrokerClassification(broker);
  if (filters.contributionTiers?.length && !filters.contributionTiers.includes(c.contributionTier)) return false;
  if (filters.journeyStages?.length && !filters.journeyStages.includes(c.journeyStage)) return false;
  if (filters.riskTiers?.length && !filters.riskTiers.includes(c.riskTier)) return false;
  if (filters.performanceVsNorm?.length && !filters.performanceVsNorm.includes(c.performanceVsNorm)) return false;
  return true;
}

/** All classification values for filters and dropdowns. */
export const CLASSIFICATION_OPTIONS = {
  contributionTier: (['High', 'Mid', 'Emerging'] as ContributionTier[]).map(t => ({
    value: t,
    ...CONTRIBUTION_TIER_CONFIG[t],
  })),
  journeyStage: (['Onboarding', 'Growing', 'Stable', 'At Risk'] as JourneyStageLabel[]).map(s => ({
    value: s,
    ...JOURNEY_STAGE_LABEL_CONFIG[s],
  })),
  riskTier: (['Low', 'Watch', 'Urgent'] as RiskTier[]).map(r => ({
    value: r,
    ...RISK_TIER_CONFIG[r],
  })),
  performanceVsNorm: (['Above', 'On Track', 'Below'] as PerformanceVsNorm[]).map(p => ({
    value: p,
    ...PERFORMANCE_VS_NORM_CONFIG[p],
  })),
} as const;
