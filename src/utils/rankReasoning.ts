/**
 * Rank reasoning — explainable logic for why brokers are prioritized.
 * BMs must understand why a broker is ranked — or they won't act on it.
 */

import type { Broker } from '../types';
import { getBrokerClassification, getRiskTier } from '../data/classificationLayer';

const NEGLECT_THRESHOLD_DAYS = 28;

export interface RankReason {
  code: string;
  label: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  detail?: string;
}

export interface BrokerRankInfo {
  broker: Broker;
  rank: number;
  urgency: 'critical' | 'high' | 'medium' | 'low';
  reasons: RankReason[];
  topReason: string;
  suggestedAction: string;
  coachingPrompt: string;
  daysSinceContact: number;
  isNeglected: boolean;
}

function daysSince(d: string): number {
  return Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
}

/** Get tailored coaching prompt by journey stage. */
export function getCoachingPromptByStage(broker: Broker): string {
  const prompt = broker.coachingPrompts[0];
  if (prompt) return prompt.prompt;

  const stage = getBrokerClassification(broker).journeyStage;
  const stagePrompts: Record<string, string> = {
    Onboarding: 'Check certification progress and first-sale pipeline. Ensure they have capacity for curated leads.',
    Growing: 'Review lead follow-up cadence and pipeline management. Discuss product knowledge gaps.',
    Stable: 'Discuss retention strategy and book quality. Explore cross-sell opportunities.',
    'At Risk': 'Root cause analysis — what\'s driving the decline? Create a performance improvement plan.',
  };
  return stagePrompts[stage] ?? 'Periodic check-in — review KPIs and discuss next steps.';
}

/** Suggested next action based on broker state. */
export function getSuggestedAction(broker: Broker): string {
  const action = broker.recommendedActions[0];
  if (action) return action.title;

  const risk = broker.riskSignals.retentionRisk;
  const days = daysSince(broker.lastContactDate);
  const salesTrend = broker.kpis.avgNewSales.trend.mom;

  if (risk === 'critical' || risk === 'high') return 'Schedule retention outreach — lapse rate elevated';
  if (days > NEGLECT_THRESHOLD_DAYS) return `Overdue contact — ${days} days since last touch`;
  if (salesTrend < -10) return 'Sales lagging — review lead conversion and pipeline';
  if (broker.journeyStage === 'declining') return 'At Risk — create performance improvement plan';
  if (broker.journeyStage === 'ramping' || broker.journeyStage === 'onboarding') return 'Check progression — ensure coaching cadence is on track';

  return 'Periodic check-in';
}

/** Compute explainable reasons for why this broker is ranked. */
export function getRankReasons(broker: Broker): RankReason[] {
  const reasons: RankReason[] = [];
  const cl = getBrokerClassification(broker);
  const riskTier = getRiskTier(broker.riskSignals.retentionRisk);
  const days = daysSince(broker.lastContactDate);
  const salesBm = broker.kpis.avgNewSales.benchmark;
  const salesRatio = salesBm ? broker.kpis.avgNewSales.current / salesBm : 1;
  const lapseBm = broker.kpis.lapseRate.benchmark;
  const lapseOver = lapseBm && broker.kpis.lapseRate.current > lapseBm;

  if (riskTier === 'Urgent') {
    reasons.push({
      code: 'RETENTION_URGENT',
      label: 'Retention risk: Urgent',
      severity: 'critical',
      detail: `Lapse ${broker.kpis.lapseRate.current.toFixed(1)}% vs bm ${lapseBm}%`,
    });
  } else if (riskTier === 'Watch') {
    reasons.push({
      code: 'RETENTION_WATCH',
      label: 'Retention risk: Watch',
      severity: 'high',
      detail: `Lapse ${broker.kpis.lapseRate.current.toFixed(1)}%`,
    });
  }

  if (days > NEGLECT_THRESHOLD_DAYS) {
    reasons.push({
      code: 'NEGLECTED',
      label: 'No contact',
      severity: days > 60 ? 'critical' : days > 42 ? 'high' : 'medium',
      detail: `${days} days since last touch`,
    });
  }

  if (broker.kpis.avgNewSales.trend.mom < -10) {
    reasons.push({
      code: 'SALES_LAG',
      label: 'Sales Lagging',
      severity: broker.kpis.avgNewSales.trend.mom < -20 ? 'critical' : 'high',
      detail: `${broker.kpis.avgNewSales.trend.mom}% MoM`,
    });
  }

  if (salesRatio < 0.8 && salesBm) {
    reasons.push({
      code: 'BELOW_BENCHMARK',
      label: 'Below sales benchmark',
      severity: salesRatio < 0.6 ? 'high' : 'medium',
      detail: `${Math.round((1 - salesRatio) * 100)}% below target`,
    });
  }

  if (lapseOver && riskTier !== 'Urgent') {
    reasons.push({
      code: 'LAPSE_BENCHMARK',
      label: 'Lapse above benchmark',
      severity: 'medium',
      detail: `${broker.kpis.lapseRate.current.toFixed(1)}% vs ${lapseBm}%`,
    });
  }

  if (broker.journeyStage === 'declining') {
    reasons.push({
      code: 'AT_RISK_STAGE',
      label: 'Journey stage: At Risk',
      severity: 'high',
    });
  }

  if (broker.journeyStage === 'onboarding' || broker.journeyStage === 'ramping') {
    reasons.push({
      code: 'EARLY_STAGE',
      label: `Stage: ${cl.journeyStage}`,
      severity: 'low',
      detail: 'Needs coaching cadence',
    });
  }

  if (broker.priorityScore > 60) {
    reasons.push({
      code: 'PRIORITY_SCORE',
      label: 'High priority score',
      severity: 'medium',
      detail: `Score: ${broker.priorityScore}`,
    });
  }

  return reasons;
}

/** Compute urgency level from reasons. */
function getUrgency(reasons: RankReason[]): 'critical' | 'high' | 'medium' | 'low' {
  if (reasons.some(r => r.severity === 'critical')) return 'critical';
  if (reasons.some(r => r.severity === 'high')) return 'high';
  if (reasons.some(r => r.severity === 'medium')) return 'medium';
  return 'low';
}

/** Get top reason as human-readable summary. */
function getTopReason(reasons: RankReason[]): string {
  const critical = reasons.find(r => r.severity === 'critical');
  if (critical) return critical.detail ? `${critical.label} — ${critical.detail}` : critical.label;
  const high = reasons.find(r => r.severity === 'high');
  if (high) return high.detail ? `${high.label} — ${high.detail}` : high.label;
  const medium = reasons.find(r => r.severity === 'medium');
  if (medium) return medium.detail ? `${medium.label} — ${medium.detail}` : medium.label;
  const low = reasons.find(r => r.severity === 'low');
  if (low) return low.label;
  return 'Routine check-in';
}

/** Build ranked queue with full explainability. */
export function buildRankedQueue(brokers: Broker[]): BrokerRankInfo[] {
  const withReasons = brokers.map(b => {
    const reasons = getRankReasons(b);
    const urgency = getUrgency(reasons);
    const days = daysSince(b.lastContactDate);
    return {
      broker: b,
      reasons,
      urgency,
      topReason: getTopReason(reasons),
      suggestedAction: getSuggestedAction(b),
      coachingPrompt: getCoachingPromptByStage(b),
      daysSinceContact: days,
      isNeglected: days > NEGLECT_THRESHOLD_DAYS,
    };
  });

  const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  withReasons.sort((a, b) => {
    const u = severityOrder[a.urgency] - severityOrder[b.urgency];
    if (u !== 0) return u;
    if (a.isNeglected !== b.isNeglected) return a.isNeglected ? -1 : 1;
    return b.broker.priorityScore - a.broker.priorityScore;
  });

  return withReasons.map((r, i) => ({
    ...r,
    rank: i + 1,
  }));
}
