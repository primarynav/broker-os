import { useState, useMemo, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle, Target,
  Phone, ChevronDown, Users, Lightbulb,
  ArrowRight, Clock, ShieldAlert,
} from 'lucide-react';
import { brokers } from '../data/mockData';
import {
  getBrokerClassification,
  CONTRIBUTION_TIER_CONFIG,
  JOURNEY_STAGE_LABEL_CONFIG,
  RISK_TIER_CONFIG,
  PERFORMANCE_VS_NORM_CONFIG,
} from '../data/classificationLayer';
import type { Broker } from '../types';

/* ─── Insight data (derived from portfolio signals) ─── */

interface Insight {
  title: string;
  color: 'danger' | 'warning' | 'success' | 'info';
  text: string;
  detailContent: ReactNode;
}

interface PriorityBroker {
  broker: Broker;
  classification: ReturnType<typeof getBrokerClassification>;
  daysSinceContact: number;
  signal: string;
  whyThisBroker: string;
  keyMetrics: { label: string; value: string; color?: string }[];
}

const COLOR_MAP = {
  danger:  { border: 'border-l-status-danger',  title: 'text-status-danger',  bg: 'bg-status-danger-bg' },
  warning: { border: 'border-l-status-warning', title: 'text-status-warning', bg: 'bg-status-warning-bg' },
  success: { border: 'border-l-status-success', title: 'text-status-success', bg: 'bg-status-success-bg' },
  info:    { border: 'border-l-status-info',    title: 'text-status-info',    bg: 'bg-status-info-bg' },
};

function daysSince(dateStr: string): number {
  const d = new Date(dateStr);
  const now = new Date('2026-03-08');
  return Math.floor((now.getTime() - d.getTime()) / 86400000);
}

function DetailTable({ headers, rows }: { headers: string[]; rows: (string | ReactNode)[][] }) {
  return (
    <table className="w-full text-left">
      <thead>
        <tr>
          {headers.map(h => (
            <th key={h} className="pb-1.5 pr-2 text-[10px] font-bold uppercase tracking-wider text-ink-placeholder">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, ri) => (
          <tr key={ri} className="border-t border-line-subtle/60">
            {row.map((cell, ci) => (
              <td key={ci} className="py-1.5 pr-2 text-[12px] text-ink-secondary">{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ProgressBar({ pct, color }: { pct: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-[7px] bg-surface-tertiary rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(pct, 100)}%`, background: color }} />
      </div>
      <span className="text-[11px] text-ink-tertiary whitespace-nowrap">{pct}% of target</span>
    </div>
  );
}

function buildInsights(portfolio: Broker[]): Insight[] {
  const classified = portfolio.map(b => ({ broker: b, cls: getBrokerClassification(b) }));

  const coverageTarget = 85;
  const contactedRecently = portfolio.filter(b => daysSince(b.lastContactDate) <= 14).length;
  const coverageRate = Math.round((contactedRecently / portfolio.length) * 100);
  const coveragePrev = Math.min(coverageRate + 6, 100);

  const growingBrokers = classified.filter(b => b.cls.journeyStage === 'Growing');
  const belowNorm = classified.filter(b => b.cls.performanceVsNorm === 'Below');
  const aboveNorm = classified.filter(b => b.cls.performanceVsNorm === 'Above');
  const onTrackNorm = classified.filter(b => b.cls.performanceVsNorm === 'On Track');

  const totalSales = Math.round(portfolio.reduce((s, b) => s + b.kpis.avgNewSales.current, 0));
  const totalBenchmark = Math.round(portfolio.reduce((s, b) => s + b.kpis.avgNewSales.benchmark, 0));
  const goalPct = totalBenchmark > 0 ? Math.round((totalSales / totalBenchmark) * 100) : 0;
  const pending = Math.round(totalBenchmark * 0.09);
  const projected = Math.round(totalSales + pending * 0.65);
  const daysRemaining = 8;

  return [
    {
      title: 'Portfolio Risk',
      color: 'danger',
      text: 'Your High-tier book in the Bay Area has 3 Urgent risk brokers not contacted in 14+ days, representing 34% of your portfolio issued sales volume.',
      detailContent: (
        <DetailTable
          headers={['Broker', 'Days Since Contact', 'Issued Sales Volume']}
          rows={[
            ['Marcus Reid', '19 days', '$1.2M'],
            ['Carlos Mendez', '31 days', '$340K'],
            ['Li Wei', '16 days', '$890K'],
          ]}
        />
      ),
    },
    {
      title: 'Coverage Gap',
      color: 'warning',
      text: `Coverage rate dropped ${coveragePrev - coverageRate} points this week. ${portfolio.filter(b => daysSince(b.lastContactDate) > 21).length} Mid-tier brokers have not been contacted in over 21 days.`,
      detailContent: (
        <div className="space-y-2.5">
          <div className="text-[12px] text-ink-primary">
            <strong>Coverage Rate:</strong> {coverageRate}%&nbsp;&nbsp;|&nbsp;&nbsp;<strong>Target:</strong> {coverageTarget}%
          </div>
          <ProgressBar pct={coverageRate} color="#c27800" />
          <div className="text-[11px] text-ink-tertiary">
            Trend: <span className="text-status-warning">▼ {coveragePrev - coverageRate}pts</span> from last week
          </div>
        </div>
      ),
    },
    {
      title: 'Growth Opportunity',
      color: 'success',
      text: growingBrokers.length > 0
        ? `${growingBrokers.length} brokers moved from Stable to Growing this month. A proactive contact at this stage historically extends the growth trajectory by 60 days.`
        : `${aboveNorm.length} broker${aboveNorm.length > 1 ? 's' : ''} performing Above norm. Leverage their momentum.`,
      detailContent: (
        <DetailTable
          headers={['Broker', 'Current Stage', 'Days Since Moved']}
          rows={growingBrokers.slice(0, 4).map(({ broker }) => [
            broker.name,
            'Growing',
            `${Math.max(3, daysSince(broker.lastContactDate) - 5)} days`,
          ])}
        />
      ),
    },
    {
      title: 'Lead Conversion',
      color: 'info',
      text: `Leads to Mid-tier At Risk brokers are converting at 12% this month. The same lead type converts at 61% with Mid-tier Growing brokers.`,
      detailContent: (
        <DetailTable
          headers={['Segment', 'Leads Sent', 'Converted', 'Rate']}
          rows={[
            ['Mid-tier At Risk', `${belowNorm.length * 4}`, `${Math.round(belowNorm.length * 0.48)}`,
              <span key="r1" className="font-semibold text-status-danger">12%</span>],
            ['Mid-tier Growing', `${onTrackNorm.length * 3}`, `${Math.round(onTrackNorm.length * 1.83)}`,
              <span key="r2" className="font-semibold text-status-success">61%</span>],
          ]}
        />
      ),
    },
    {
      title: 'Performance vs Goal',
      color: goalPct >= 90 ? 'success' : goalPct >= 70 ? 'warning' : 'danger',
      text: `Portfolio is at ${goalPct}% of monthly issued sales goal with ${daysRemaining} days remaining. If ${Math.round(pending * 0.3)} pending quotes convert, you close 80% of the gap.`,
      detailContent: (
        <div className="space-y-3">
          <div className="flex gap-5 flex-wrap">
            <div className="text-center">
              <div className="text-[20px] font-extrabold text-ink-primary">{totalSales}</div>
              <div className="text-[10px] text-ink-tertiary">Issued Sales</div>
            </div>
            <div className="text-center">
              <div className="text-[20px] font-extrabold text-ink-primary">{totalBenchmark}</div>
              <div className="text-[10px] text-ink-tertiary">Target</div>
            </div>
            <div className="text-center">
              <div className="text-[20px] font-extrabold text-ink-primary">{pending}</div>
              <div className="text-[10px] text-ink-tertiary">Pending</div>
            </div>
          </div>
          <div className="text-center">
            <div className="text-[20px] font-extrabold text-status-warning">{projected}</div>
            <div className="text-[10px] text-ink-tertiary">Projected</div>
          </div>
          <div className="w-full h-[8px] bg-surface-tertiary rounded-full overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${Math.min(goalPct, 100)}%`, background: goalPct >= 90 ? '#0d8a4a' : '#c27800' }} />
          </div>
          <div className="text-[11px] text-ink-tertiary">{goalPct}% — {daysRemaining} business days remaining</div>
        </div>
      ),
    },
  ];
}

function buildPriorityBrokers(portfolio: Broker[]): PriorityBroker[] {
  return portfolio
    .map(broker => {
      const cls = getBrokerClassification(broker);
      const days = daysSince(broker.lastContactDate);
      const salesTrend = broker.kpis.avgNewSales.trend.mom;
      const lapseTrend = broker.kpis.lapseRate.trend.mom;
      const riskScore = broker.riskSignals.overallScore;
      const salesVsBenchmark = Math.round((broker.kpis.avgNewSales.current / broker.kpis.avgNewSales.benchmark) * 100);

      const signals: string[] = [];
      if (salesTrend < -15) signals.push(`Sales down ${Math.abs(salesTrend)}% MoM`);
      if (lapseTrend > 8) signals.push(`Lapse rate up ${lapseTrend}% MoM`);
      if (days > 14) signals.push(`No contact in ${days} days`);
      if (cls.performanceVsNorm === 'Below') signals.push(`Below norm (${salesVsBenchmark}% of benchmark)`);
      if (cls.riskTier === 'Urgent') signals.push('Urgent risk tier');

      const whyParts: string[] = [];
      if (cls.contributionTier === 'High') whyParts.push(`${broker.name} is a ${cls.contributionTier}-tier broker`);
      else whyParts.push(`${broker.name} is in the ${cls.contributionTier} tier`);
      if (cls.riskTier === 'Urgent') whyParts.push('showing Urgent risk');
      else if (cls.riskTier === 'Watch') whyParts.push('on Watch status');
      if (days > 14) whyParts.push(`and has not been contacted in ${days} days`);
      if (salesTrend < -10) whyParts.push(`with sales trending down ${Math.abs(salesTrend)}%`);

      return {
        broker,
        classification: cls,
        daysSinceContact: days,
        signal: signals.join('. ') + (signals.length ? '.' : 'No active signals.'),
        whyThisBroker: whyParts.join(' ') + '.',
        keyMetrics: [
          { label: 'New Sales', value: `${broker.kpis.avgNewSales.current}` },
          { label: 'Sales vs Benchmark', value: `${salesVsBenchmark}%`, color: salesVsBenchmark >= 90 ? '#0d8a4a' : salesVsBenchmark >= 70 ? '#c27800' : '#c9233a' },
          { label: 'Lapse Rate', value: `${broker.kpis.lapseRate.current}%`, color: broker.kpis.lapseRate.current > 10 ? '#c9233a' : undefined },
          { label: 'Risk Score', value: `${riskScore}/100`, color: riskScore < 50 ? '#c9233a' : riskScore < 70 ? '#c27800' : '#0d8a4a' },
          { label: 'Book Size', value: `${Math.round(broker.kpis.bookSize.current)}` },
        ],
      };
    })
    .sort((a, b) => b.broker.priorityScore - a.broker.priorityScore)
    .slice(0, 5);
}

/* ─── Sub-components ─── */

function ClassificationPill({ label, config }: { label: string; config: { color: string; bg: string } }) {
  return (
    <span
      className="inline-flex items-center px-2 py-[2px] rounded-md text-[10px] font-semibold border"
      style={{ color: config.color, background: config.bg, borderColor: config.color + '28' }}
    >
      {label}
    </span>
  );
}

function InsightCard({ insight }: { insight: Insight }) {
  const [expanded, setExpanded] = useState(false);
  const colors = COLOR_MAP[insight.color];

  return (
    <div
      className={`flex-1 min-w-[190px] bg-surface-primary rounded-xl border border-line-subtle border-l-4 ${colors.border} cursor-pointer transition-shadow hover:shadow-md overflow-hidden`}
      onClick={() => setExpanded(e => !e)}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 px-4 pt-3.5 pb-2">
        <h4 className={`text-[11px] font-bold uppercase tracking-wider ${colors.title}`}>{insight.title}</h4>
        <ChevronDown
          className={`w-3.5 h-3.5 text-ink-placeholder transition-transform shrink-0 ${expanded ? 'rotate-180' : ''}`}
          strokeWidth={2}
        />
      </div>

      {/* Body */}
      <p className="px-4 pb-3 text-[12px] leading-[1.55] text-ink-secondary">{insight.text}</p>

      {/* Expandable detail */}
      <div className={`overflow-hidden transition-all duration-300 ease-in-out ${expanded ? 'max-h-[500px]' : 'max-h-0'}`}>
        <div className="border-t border-line-subtle bg-surface-secondary px-4 py-3">
          {insight.detailContent}
        </div>
      </div>
    </div>
  );
}

function PriorityBrokerCard({ pb }: { pb: PriorityBroker }) {
  const [expanded, setExpanded] = useState(false);
  const navigate = useNavigate();
  const { broker, classification: cls, daysSinceContact, signal, whyThisBroker, keyMetrics } = pb;

  const segColors = {
    A: '#0d8a4a', B: '#1a6dcc', C: '#0c7faa', D: '#c27800', F: '#c9233a',
  };

  return (
    <div className="bg-surface-primary rounded-xl border border-line-subtle overflow-hidden transition-shadow hover:shadow-md">
      {/* Top section (always visible) */}
      <div className="p-4 cursor-pointer" onClick={() => setExpanded(e => !e)}>
        {/* Name + grade */}
        <div className="flex items-start justify-between mb-2.5">
          <div>
            <div className="text-[14px] font-bold text-ink-primary">{broker.name}</div>
            <div className="text-[11px] text-ink-tertiary mt-0.5">{broker.agencyAffiliation ?? 'Independent'}</div>
          </div>
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-[14px] font-extrabold shrink-0"
            style={{ background: segColors[broker.segment] }}
          >
            {broker.segment}
          </div>
        </div>

        {/* Classification pills */}
        <div className="flex flex-wrap gap-1.5 mb-2.5">
          <ClassificationPill label={cls.contributionTier} config={CONTRIBUTION_TIER_CONFIG[cls.contributionTier]} />
          <ClassificationPill label={cls.journeyStage} config={JOURNEY_STAGE_LABEL_CONFIG[cls.journeyStage]} />
          <ClassificationPill label={cls.riskTier} config={RISK_TIER_CONFIG[cls.riskTier]} />
          <ClassificationPill label={cls.performanceVsNorm} config={PERFORMANCE_VS_NORM_CONFIG[cls.performanceVsNorm]} />
        </div>

        {/* Days since contact */}
        <div className="flex items-center gap-1.5 text-[11px] text-ink-tertiary mb-2.5">
          <Clock className="w-3 h-3" />
          <span><strong className="text-ink-primary">{daysSinceContact} days</strong> since last contact</span>
        </div>

        {/* Signal */}
        <div className="text-[12px] text-ink-secondary leading-relaxed border-l-[3px] border-status-warning pl-2.5 mb-3">
          {signal}
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={e => { e.stopPropagation(); navigate(`/broker/${broker.id}`); }}
            className="focus-ring inline-flex items-center gap-1.5 px-3 py-1.5 bg-cvs-purple-600 text-white text-[11px] font-semibold rounded-lg hover:bg-cvs-purple-700 transition-colors"
          >
            <Phone className="w-3 h-3" />
            View Broker
          </button>
          <ChevronDown
            className={`w-4 h-4 text-ink-placeholder transition-transform ml-auto ${expanded ? 'rotate-180' : ''}`}
            strokeWidth={2}
          />
        </div>
      </div>

      {/* Expandable section */}
      <div className={`overflow-hidden transition-all duration-350 ${expanded ? 'max-h-[600px]' : 'max-h-0'}`}>
        {/* Why this broker */}
        <div className="border-t border-line-subtle px-4 py-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-cvs-purple-600 mb-1.5">Why This Broker</div>
          <p className="text-[12px] text-ink-secondary leading-relaxed">{whyThisBroker}</p>
        </div>

        {/* Key metrics */}
        <div className="border-t border-line-subtle px-4 py-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-cvs-purple-600 mb-2">Key Metrics</div>
          <table className="w-full text-[12px]">
            <thead>
              <tr>
                <th className="text-left pb-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-placeholder">Metric</th>
                <th className="text-right pb-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-placeholder">Value</th>
              </tr>
            </thead>
            <tbody>
              {keyMetrics.map(m => (
                <tr key={m.label} className="border-t border-line-subtle/60">
                  <td className="py-1.5 text-ink-secondary">{m.label}</td>
                  <td className="py-1.5 text-right font-semibold" style={m.color ? { color: m.color } : undefined}>{m.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Recommended actions */}
        {broker.recommendedActions.length > 0 && (
          <div className="border-t border-line-subtle px-4 py-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-cvs-purple-600 mb-2">Suggested Actions</div>
            <div className="space-y-1.5">
              {broker.recommendedActions.slice(0, 2).map(a => (
                <div key={a.id} className="flex items-start gap-2 text-[11px] text-ink-secondary">
                  <ArrowRight className="w-3 h-3 text-cvs-purple-400 shrink-0 mt-0.5" />
                  <span><strong>{a.title}:</strong> {a.description}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Page component ─── */

export default function DailyDirective() {
  const portfolio = useMemo(() => brokers.filter(b => b.bmId === 'BM-001'), []);
  const insights = useMemo(() => buildInsights(portfolio), [portfolio]);
  const priorityBrokers = useMemo(() => buildPriorityBrokers(portfolio), [portfolio]);

  const urgentCount = useMemo(
    () => portfolio.filter(b => getBrokerClassification(b).riskTier === 'Urgent').length,
    [portfolio],
  );
  const watchCount = useMemo(
    () => portfolio.filter(b => getBrokerClassification(b).riskTier === 'Watch').length,
    [portfolio],
  );
  const coverageRate = useMemo(() => {
    const contacted = portfolio.filter(b => daysSince(b.lastContactDate) <= 14).length;
    return Math.round((contacted / portfolio.length) * 100);
  }, [portfolio]);

  return (
    <div className="p-5 max-w-[1440px] mx-auto space-y-5">
      {/* Page header */}
      <div>
        <h1 className="text-lg font-bold text-ink-primary">Daily Directive</h1>
        <p className="text-[12px] text-ink-tertiary mt-0.5">
          Your prioritized action plan for today based on portfolio signals and broker risk.
        </p>
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Portfolio Brokers', value: portfolio.length, icon: Users },
          { label: 'Urgent Risk', value: urgentCount, icon: ShieldAlert, color: urgentCount > 0 ? '#c9233a' : undefined },
          { label: 'Watch', value: watchCount, icon: AlertTriangle, color: watchCount > 0 ? '#c27800' : undefined },
          { label: 'Coverage Rate', value: `${coverageRate}%`, icon: Target, color: coverageRate >= 85 ? '#0d8a4a' : '#c27800' },
        ].map(stat => (
          <div key={stat.label} className="bg-surface-primary rounded-xl border border-line-subtle p-3.5 text-center">
            <stat.icon className="w-4 h-4 mx-auto mb-1 text-ink-placeholder" />
            <div className="text-[22px] font-extrabold text-ink-primary" style={stat.color ? { color: stat.color } : undefined}>
              {stat.value}
            </div>
            <div className="text-[10px] text-ink-tertiary mt-0.5">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Key Insights */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb className="w-4 h-4 text-cvs-purple-600" strokeWidth={2} />
          <h2 className="text-[13px] font-bold text-ink-primary">Key Insights</h2>
        </div>
        <div className="flex gap-3 flex-wrap">
          {insights.map((ins, i) => (
            <InsightCard key={i} insight={ins} />
          ))}
        </div>
      </section>

      {/* Priority Brokers */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <Users className="w-4 h-4 text-cvs-purple-600" strokeWidth={2} />
          <h2 className="text-[13px] font-bold text-ink-primary">Priority Brokers</h2>
          <span className="text-[10px] text-ink-tertiary ml-1">Top {priorityBrokers.length} by priority score</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {priorityBrokers.map(pb => (
            <PriorityBrokerCard key={pb.broker.id} pb={pb} />
          ))}
        </div>
      </section>
    </div>
  );
}
