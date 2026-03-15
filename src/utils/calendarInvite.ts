import type { Broker } from '../types';
import type { AetnaOffice } from '../data/aetnaOffices';
import { getBrokerClassification, getRiskTier } from '../data/classificationLayer';

export interface MeetingParams {
  brokersList: Broker[];
  office: AetnaOffice;
  region: string;
}

export function buildSubject(params: MeetingParams): string {
  const { brokersList, region } = params;
  if (brokersList.length === 1) {
    return `Broker Visit: ${brokersList[0].name} — ${region} Region`;
  }
  return `Broker Meeting: ${region} Region (${brokersList.length} Brokers)`;
}

export function buildLocation(office: AetnaOffice): string {
  return `${office.name}, ${office.address}, ${office.city}, ${office.state} ${office.zip}`;
}

export function buildAgenda(params: MeetingParams): string {
  const { brokersList, office, region } = params;
  const lines: string[] = [];

  lines.push(`BROKER PERFORMANCE REVIEW — ${region.toUpperCase()} REGION`);
  lines.push('');
  lines.push(`Location: ${office.name}`);
  lines.push(`${office.address}, ${office.city}, ${office.state} ${office.zip}`);
  if (office.phone) lines.push(`Office Phone: ${office.phone}`);
  lines.push('');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  lines.push('AGENDA');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  lines.push('');
  lines.push('1. Welcome & Introductions (10 min)');
  lines.push('');
  lines.push('2. Individual Broker Reviews:');

  brokersList.forEach((b, i) => {
    const action = b.recommendedActions[0]?.title || 'Performance Check-in';
    lines.push(`   ${i + 1}. ${b.name} — ${b.city}, ${b.state}`);
    const cl = getBrokerClassification(b);
    lines.push(`      Segment: ${b.segment} | Journey Stage: ${cl.journeyStage}`);
    lines.push(`      Contribution: ${cl.contributionTier} | Performance: ${cl.performanceVsNorm} | Risk Tier: ${getRiskTier(b.riskSignals.retentionRisk)}`);
    lines.push(`      Priority Score: ${b.priorityScore}`);
    lines.push(`      Focus: ${action}`);
    lines.push('');
  });

  lines.push('3. Action Items & Follow-Up (15 min)');
  lines.push('');
  lines.push('4. Wrap-Up & Next Steps (10 min)');
  lines.push('');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  lines.push('PREPARATION NOTES');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  lines.push('');
  lines.push('• Review each broker\'s KPI dashboard in BrokerPulse before the meeting');
  lines.push('• Prepare coaching prompts for brokers with high/critical risk signals');
  lines.push('• Bring lead allocation summaries for the region');

  return lines.join('\n');
}

export function getDefaultDateTime(): { date: string; time: string } {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { date, time: '10:00' };
}

export function getDurationMins(brokerCount: number): number {
  return Math.min(30 + brokerCount * 20, 180);
}
