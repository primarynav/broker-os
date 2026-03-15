import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
} from 'recharts';
import {
  ArrowRight, Route, BookOpen, Shuffle, Zap,
  CheckCircle2, Clock, AlertTriangle, TrendingUp, TrendingDown,
  Users, Target, Lightbulb, Bell, BarChart3, Award, ShieldCheck,
  Calendar, Mail, Phone, Eye, MapPin, FileText, ArrowUpRight,
} from 'lucide-react';
import { brokers, alerts, leads, SEGMENT_CONFIG, JOURNEY_STAGE_CONFIG } from '../data/mockData';
import { getJourneyStageLabel } from '../data/classificationLayer';
import type { JourneyStage, Segment, Broker, Alert } from '../types';

const SEGS: Segment[] = ['A', 'B', 'C', 'D', 'F'];
const STAGES: JourneyStage[] = ['onboarding', 'ramping', 'performing', 'mature', 'declining'];

/* ─── Operational norms data ─── */

interface StageNorm {
  stage: JourneyStage;
  contactFreq: string;
  touchType: string;
  coachingFocus: string;
  leadPolicy: string;
  escalation: string;
  kpiWatch: string[];
  milestone: string;
}

const NORMS: StageNorm[] = [
  {
    stage: 'onboarding',
    contactFreq: 'Weekly',
    touchType: 'Video / In-person',
    coachingFocus: 'Certification completion, system setup, first-sale pipeline',
    leadPolicy: 'Low volume, curated leads only — warm intros preferred',
    escalation: 'Flag if no sale within 6 weeks of activation',
    kpiWatch: ['Days to first sale', 'Training completion %', 'System login frequency'],
    milestone: 'First sale closed → advance to Ramping',
  },
  {
    stage: 'ramping',
    contactFreq: 'Bi-weekly',
    touchType: 'Phone / Video',
    coachingFocus: 'Lead follow-up cadence, pipeline management, product knowledge',
    leadPolicy: 'Moderate volume — match to capacity, geo-aligned',
    escalation: 'Flag if sales plateau >4 weeks below benchmark',
    kpiWatch: ['Sales velocity', 'Lead conversion rate', 'Pipeline size'],
    milestone: 'Consistent benchmark sales for 8 weeks → Performing',
  },
  {
    stage: 'performing',
    contactFreq: 'Monthly',
    touchType: 'Phone / Email',
    coachingFocus: 'Retention strategy, book quality, cross-sell opportunities',
    leadPolicy: 'Full allocation — performance-weighted distribution',
    escalation: 'Flag if lapse rate exceeds segment threshold',
    kpiWatch: ['Book size growth', 'Lapse rate', 'Client satisfaction'],
    milestone: 'Sustained performance + low lapse → Mature',
  },
  {
    stage: 'mature',
    contactFreq: 'Quarterly',
    touchType: 'Email / Strategic review',
    coachingFocus: 'Mentorship role, succession planning, market expansion',
    leadPolicy: 'Premium leads — high-value, complex cases',
    escalation: 'Flag if any KPI drops >15% from rolling average',
    kpiWatch: ['Retention rate', 'Book composition', 'Grievance rate'],
    milestone: 'Maintain tier — candidate for mentorship program',
  },
  {
    stage: 'declining',
    contactFreq: 'Weekly',
    touchType: 'In-person / Video',
    coachingFocus: 'Root cause analysis, performance improvement plan, reactivation',
    leadPolicy: 'Reduced allocation — reassess after 30-day review',
    escalation: 'Immediate SL review if decline continues >4 weeks',
    kpiWatch: ['Sales trend (WoW)', 'Lapse acceleration', 'Contact responsiveness'],
    milestone: 'Return to benchmark → re-enter Performing',
  },
];

/* ─── Lead allocation principles ─── */

const ALLOC_PRINCIPLES = [
  { icon: Target, title: 'Performance-Weighted', desc: 'Higher-performing brokers receive proportionally more leads, rewarding results and capacity.' },
  { icon: MapPin, title: 'Geo-Aligned', desc: 'Leads matched to broker geography within 50mi radius, optimizing local market knowledge.' },
  { icon: ShieldCheck, title: 'Compliance-Gated', desc: 'Only brokers with active licenses, clean compliance records, and current certifications are eligible.' },
  { icon: Shuffle, title: 'Capacity-Balanced', desc: 'Allocation considers current pipeline load — prevents overload while maximizing utilization.' },
  { icon: Award, title: 'Segment-Tiered', desc: 'Segment A/B brokers get priority access to premium leads; Seg D/F receive curated, lower-complexity leads.' },
  { icon: FileText, title: 'Transparent Rules', desc: 'Every allocation decision includes reason codes — visible to BMs and auditable by SLs.' },
];

/* ─── Helpers ─── */

function severityColor(s: Alert['severity']) {
  return s === 'critical' ? 'text-red-700 bg-red-50 border-red-200'
    : s === 'warning' ? 'text-amber-700 bg-amber-50 border-amber-200'
    : 'text-blue-700 bg-blue-50 border-blue-200';
}

function severityDot(s: Alert['severity']) {
  return s === 'critical' ? 'bg-red-500' : s === 'warning' ? 'bg-amber-500' : 'bg-blue-500';
}

/* ─── Page ─── */

export default function JourneyMap() {
  const nav = useNavigate();
  const [activeTab, setActiveTab] = useState<0 | 1 | 2 | 3>(0);
  const [expandedStage, setExpandedStage] = useState<JourneyStage | null>(null);

  /* ── Computed data ── */

  const stageCounts = useMemo(() => STAGES.map(s => ({
    stage: s,
    cfg: JOURNEY_STAGE_CONFIG[s],
    count: brokers.filter(b => b.journeyStage === s).length,
    avgSales: +(brokers.filter(b => b.journeyStage === s).reduce((a, b) => a + b.kpis.avgNewSales.current, 0) /
      Math.max(brokers.filter(b => b.journeyStage === s).length, 1)).toFixed(1),
  })), []);

  const stageRadar = useMemo(() => STAGES.map(s => {
    const sb = brokers.filter(b => b.journeyStage === s);
    const avg = (fn: (b: Broker) => number) => sb.length ? sb.reduce((a, b) => a + fn(b), 0) / sb.length : 0;
    return {
      stage: JOURNEY_STAGE_CONFIG[s].label,
      sales: Math.min(avg(b => b.kpis.avgNewSales.current) / 80 * 100, 100),
      retention: Math.max(100 - avg(b => b.kpis.lapseRate.current) * 5, 0),
      quality: Math.max(100 - avg(b => b.kpis.grievanceRate.current) * 20, 0),
    };
  }), []);

  const scorecardKpis = useMemo(() => {
    const total = brokers.length;
    const avgSales = +(brokers.reduce((a, b) => a + b.kpis.avgNewSales.current, 0) / total).toFixed(1);
    const avgLapse = +(brokers.reduce((a, b) => a + b.kpis.lapseRate.current, 0) / total).toFixed(1);
    const avgBook = Math.round(brokers.reduce((a, b) => a + b.kpis.bookSize.current, 0) / total);
    const atRisk = brokers.filter(b => b.riskSignals.retentionRisk === 'high' || b.riskSignals.retentionRisk === 'critical').length;
    const pendingLeads = leads.filter(l => l.allocationStatus === 'pending').length;
    const convertedLeads = leads.filter(l => l.outcome === 'converted').length;
    const openAlerts = alerts.filter(a => !a.dismissed).length;
    const critAlerts = alerts.filter(a => a.severity === 'critical' && !a.dismissed).length;
    return { total, avgSales, avgLapse, avgBook, atRisk, pendingLeads, convertedLeads, openAlerts, critAlerts };
  }, []);

  const segDistData = useMemo(() => SEGS.map(s => {
    const sb = brokers.filter(b => b.segment === s);
    const totalSales = brokers.reduce((a, b) => a + b.kpis.avgNewSales.current, 0);
    return {
      seg: s, label: SEGMENT_CONFIG[s].label, color: SEGMENT_CONFIG[s].color,
      count: sb.length,
      brokerPct: Math.round(sb.length / brokers.length * 100),
      salesPct: Math.round(sb.reduce((a, b) => a + b.kpis.avgNewSales.current, 0) / totalSales * 100),
    };
  }), []);

  const topRecs = useMemo(() => {
    const recs: { broker: Broker; action: Broker['recommendedActions'][0] }[] = [];
    brokers.forEach(b => {
      b.recommendedActions.filter(a => a.priority === 'high').forEach(a => {
        recs.push({ broker: b, action: a });
      });
    });
    return recs.sort((a, b) => b.broker.priorityScore - a.broker.priorityScore).slice(0, 8);
  }, []);

  const coachingQueue = useMemo(() => {
    return [...brokers]
      .sort((a, b) => b.priorityScore - a.priorityScore)
      .slice(0, 6)
      .map(b => ({
        ...b,
        topPrompt: b.coachingPrompts[0],
        daysSinceContact: Math.round((Date.now() - new Date(b.lastContactDate).getTime()) / 86400000),
      }));
  }, []);

  const leadStats = useMemo(() => {
    const byStatus = { pending: 0, allocated: 0, disputed: 0, overridden: 0 };
    leads.forEach(l => { byStatus[l.allocationStatus]++; });
    const byOutcome = { converted: 0, no_response: 0, returned: 0, pending: 0 };
    leads.forEach(l => { if (l.outcome) byOutcome[l.outcome]++; });
    return { byStatus, byOutcome, total: leads.length };
  }, []);

  /* ── Pillar tabs ── */

  const PILLARS = [
    { icon: Route, label: 'Broker Journey', color: '#6b21d6' },
    { icon: BookOpen, label: 'Operational Norms', color: '#1a6dcc' },
    { icon: BarChart3, label: 'Scorecard & Allocation', color: '#0d8a4a' },
    { icon: Zap, label: 'Recommendations', color: '#c27800' },
  ] as const;

  return (
    <div className="p-5 space-y-5 max-w-[1440px] mx-auto">

      {/* ═══ Header ═══ */}
      <div>
        <h1 className="text-xl font-extrabold text-ink-primary tracking-tight">
          Broker Journey, Operational Norms & Scorecard Launch
        </h1>
        <p className="text-[12px] text-ink-tertiary mt-1 max-w-[720px]">
          Define the ideal broker lifecycle, establish operational standards for new tooling,
          develop lead allocation principles, and launch real-time scoring with intelligent recommendations.
        </p>
      </div>

      {/* ═══ 4-Pillar Nav ═══ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {PILLARS.map((p, i) => {
          const active = activeTab === i;
          const Icon = p.icon;
          return (
            <button key={i} onClick={() => setActiveTab(i as 0 | 1 | 2 | 3)}
              className={`focus-ring relative flex items-center gap-3 rounded-xl p-4 border-2 transition-all text-left
                ${active ? 'shadow-md scale-[1.01]' : 'hover:shadow-sm hover:scale-[1.005]'}`}
              style={{
                borderColor: active ? p.color : 'var(--color-line-subtle)',
                background: active ? p.color + '0c' : 'var(--color-surface-primary)',
              }}>
              <div className="shrink-0 w-9 h-9 rounded-lg flex items-center justify-center"
                style={{ background: active ? p.color : '#e8ecf2' }}>
                <Icon className="w-4.5 h-4.5" style={{ color: active ? '#fff' : '#6e7590' }} />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: p.color }}>Pillar {i + 1}</span>
                <p className="text-[13px] font-bold text-ink-primary leading-tight">{p.label}</p>
              </div>
              {active && <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-1 rounded-t-full" style={{ background: p.color }} />}
            </button>
          );
        })}
      </div>

      {/* ═══ PILLAR 1 — Broker Journey ═══ */}
      {activeTab === 0 && (
        <div className="space-y-4 animate-in fade-in duration-300">
          {/* Journey timeline */}
          <div className="bg-surface-primary rounded-xl border border-line-subtle p-5">
            <h2 className="text-[14px] font-bold text-ink-primary mb-1">Ideal Broker Lifecycle</h2>
            <p className="text-[11px] text-ink-tertiary mb-5">
              The defined journey from onboarding through maturity — with clear milestones, benchmarks, and intervention points at each stage.
            </p>

            {/* Horizontal timeline */}
            <div className="flex items-stretch gap-0">
              {STAGES.map((s, i) => {
                const cfg = JOURNEY_STAGE_CONFIG[s];
                const norm = NORMS[i];
                const cnt = stageCounts[i];
                const isExpanded = expandedStage === s;
                return (
                  <div key={s} className="flex items-stretch flex-1">
                    <button onClick={() => setExpandedStage(isExpanded ? null : s)}
                      className={`focus-ring w-full rounded-xl p-3 border-2 transition-all text-left
                        ${isExpanded ? 'shadow-md' : 'hover:shadow-sm'}`}
                      style={{
                        borderColor: isExpanded ? cfg.color : 'transparent',
                        background: isExpanded ? cfg.color + '12' : 'var(--color-surface-tertiary)',
                      }}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: cfg.color }}>{cfg.label}</span>
                        <span className="text-[9px] text-ink-placeholder">{cnt.count} brokers</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-gray-200 mb-2">
                        <div className="h-full rounded-full transition-all" style={{
                          width: `${Math.max(cnt.count / Math.max(...stageCounts.map(c => c.count)) * 100, 8)}%`,
                          background: cfg.color, opacity: isExpanded ? 1 : 0.6,
                        }} />
                      </div>
                      <p className="text-[10px] text-ink-secondary leading-snug line-clamp-2">{cfg.description}</p>
                      <div className="mt-2 text-[9px] text-ink-placeholder flex items-center gap-1">
                        <Target className="w-3 h-3" />
                        <span className="truncate">{norm.milestone}</span>
                      </div>
                    </button>
                    {i < STAGES.length - 1 && (
                      <div className="flex items-center px-0.5 shrink-0">
                        <ArrowRight className="w-4 h-4 text-line-default" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Expanded stage detail */}
            {expandedStage && (() => {
              const cfg = JOURNEY_STAGE_CONFIG[expandedStage];
              const norm = NORMS.find(n => n.stage === expandedStage)!;
              const sb = brokers.filter(b => b.journeyStage === expandedStage);
              return (
                <div className="mt-4 rounded-xl border p-4 animate-in slide-in-from-top-2 duration-200"
                  style={{ borderColor: cfg.color + '40', background: cfg.color + '08' }}>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-3 h-3 rounded-full" style={{ background: cfg.color }} />
                    <h3 className="text-[13px] font-bold text-ink-primary">{cfg.label} Stage Detail</h3>
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                    <div className="bg-surface-primary rounded-lg p-3 border border-line-subtle">
                      <p className="text-[9px] text-ink-placeholder uppercase tracking-wider">Contact Frequency</p>
                      <p className="text-[13px] font-bold text-ink-primary mt-0.5">{norm.contactFreq}</p>
                      <p className="text-[10px] text-ink-tertiary">{norm.touchType}</p>
                    </div>
                    <div className="bg-surface-primary rounded-lg p-3 border border-line-subtle">
                      <p className="text-[9px] text-ink-placeholder uppercase tracking-wider">Coaching Focus</p>
                      <p className="text-[10px] text-ink-secondary mt-0.5 leading-snug">{norm.coachingFocus}</p>
                    </div>
                    <div className="bg-surface-primary rounded-lg p-3 border border-line-subtle">
                      <p className="text-[9px] text-ink-placeholder uppercase tracking-wider">Lead Policy</p>
                      <p className="text-[10px] text-ink-secondary mt-0.5 leading-snug">{norm.leadPolicy}</p>
                    </div>
                    <div className="bg-surface-primary rounded-lg p-3 border border-line-subtle">
                      <p className="text-[9px] text-ink-placeholder uppercase tracking-wider">Escalation Trigger</p>
                      <p className="text-[10px] text-ink-secondary mt-0.5 leading-snug">{norm.escalation}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <Eye className="w-3.5 h-3.5 text-ink-placeholder" />
                    <span className="text-[10px] font-semibold text-ink-secondary">KPIs to Watch:</span>
                    {norm.kpiWatch.map((k, ki) => (
                      <span key={ki} className="text-[9px] px-2 py-0.5 rounded-full bg-cvs-purple-50 text-cvs-purple-700 font-medium">{k}</span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <CheckCircle2 className="w-3.5 h-3.5" style={{ color: cfg.color }} />
                    <span className="text-[10px] font-semibold text-ink-primary">Advancement milestone:</span>
                    <span className="text-[10px] text-ink-secondary">{norm.milestone}</span>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <span className="text-[10px] font-semibold text-ink-placeholder">Benchmarks:</span>
                    <span className="text-[10px] text-ink-secondary">Min sales: {cfg.benchmarks.minSales}/mo</span>
                    <span className="text-[10px] text-ink-secondary">Max lapse: {cfg.benchmarks.maxLapse}%</span>
                    <span className="text-[10px] text-ink-secondary ml-2">·</span>
                    <span className="text-[10px] text-ink-tertiary ml-2">{sb.length} brokers currently in this stage</span>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Journey performance radar + stage benchmark bar */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
              <h3 className="text-[12px] font-bold text-ink-primary mb-3">Stage Performance vs Benchmarks</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={stageCounts} margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf2" />
                  <XAxis dataKey="cfg.label" tick={{ fontSize: 10, fill: '#6e7590' }}
                    tickFormatter={(_, i) => stageCounts[i]?.cfg.label ?? ''} />
                  <YAxis tick={{ fontSize: 10, fill: '#9ca3b8' }} />
                  <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid #e8ecf2' }} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Bar dataKey="avgSales" name="Avg Sales" fill="#6b21d6" radius={[4, 4, 0, 0]}>
                    {stageCounts.map((s, i) => <Cell key={i} fill={s.cfg.color} />)}
                  </Bar>
                  <Bar dataKey="cfg.benchmarks.minSales" name="Min Benchmark" fill="#e8ecf2" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
              <h3 className="text-[12px] font-bold text-ink-primary mb-3">Stage Quality Radar</h3>
              <ResponsiveContainer width="100%" height={240}>
                <RadarChart data={stageRadar} margin={{ top: 8, right: 28, bottom: 8, left: 28 }}>
                  <PolarGrid stroke="#e8ecf2" />
                  <PolarAngleAxis dataKey="stage" tick={{ fontSize: 9, fill: '#6e7590' }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 8, fill: '#9ca3b8' }} />
                  <Radar name="Sales" dataKey="sales" stroke="#6b21d6" fill="#6b21d6" fillOpacity={0.2} />
                  <Radar name="Retention" dataKey="retention" stroke="#0d8a4a" fill="#0d8a4a" fillOpacity={0.15} />
                  <Radar name="Quality" dataKey="quality" stroke="#c27800" fill="#c27800" fillOpacity={0.1} />
                  <Tooltip contentStyle={{ fontSize: 10, borderRadius: 6 }} />
                  <Legend wrapperStyle={{ fontSize: 9 }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* ═══ PILLAR 2 — Operational Norms ═══ */}
      {activeTab === 1 && (
        <div className="space-y-4 animate-in fade-in duration-300">
          <div className="bg-surface-primary rounded-xl border border-line-subtle overflow-hidden">
            <div className="px-5 py-4 border-b border-line-subtle">
              <h2 className="text-[14px] font-bold text-ink-primary">Operational Norms by Journey Stage</h2>
              <p className="text-[11px] text-ink-tertiary mt-0.5">
                Standardized engagement cadences, coaching topics, and escalation triggers for each stage — the playbook for new broker tooling.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="bg-cvs-purple-600 text-white">
                    <th className="text-left pl-5 pr-3 py-3 text-[10px] font-bold w-[120px]">Stage</th>
                    <th className="text-center px-3 py-3 text-[10px] font-bold">Contact<br/>Frequency</th>
                    <th className="text-center px-3 py-3 text-[10px] font-bold">Touch<br/>Type</th>
                    <th className="text-left px-3 py-3 text-[10px] font-bold">Coaching Focus</th>
                    <th className="text-left px-3 py-3 text-[10px] font-bold">Lead Policy</th>
                    <th className="text-left px-3 py-3 text-[10px] font-bold">Escalation Trigger</th>
                    <th className="text-left px-3 py-3 text-[10px] font-bold">KPIs to Watch</th>
                    <th className="text-left pl-3 pr-5 py-3 text-[10px] font-bold">Advancement<br/>Milestone</th>
                  </tr>
                </thead>
                <tbody>
                  {NORMS.map((n, i) => {
                    const cfg = JOURNEY_STAGE_CONFIG[n.stage];
                    return (
                      <tr key={n.stage} className={i % 2 === 0 ? 'bg-surface-primary' : 'bg-[#f8f6fc]'}>
                        <td className="pl-5 pr-3 py-3">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: cfg.color }} />
                            <span className="text-[12px] font-bold" style={{ color: cfg.color }}>{cfg.label}</span>
                          </div>
                        </td>
                        <td className="text-center px-3 py-3">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-primary">
                            <Clock className="w-3 h-3 text-ink-placeholder" />{n.contactFreq}
                          </span>
                        </td>
                        <td className="text-center px-3 py-3">
                          <span className="text-[10px] text-ink-secondary">{n.touchType}</span>
                        </td>
                        <td className="px-3 py-3 text-[10px] text-ink-secondary leading-snug max-w-[180px]">{n.coachingFocus}</td>
                        <td className="px-3 py-3 text-[10px] text-ink-secondary leading-snug max-w-[180px]">{n.leadPolicy}</td>
                        <td className="px-3 py-3">
                          <span className="text-[10px] text-red-600 leading-snug flex items-start gap-1">
                            <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />{n.escalation}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap gap-1">
                            {n.kpiWatch.map((k, ki) => (
                              <span key={ki} className="text-[8px] px-1.5 py-0.5 rounded-full bg-cvs-purple-50 text-cvs-purple-700 font-medium whitespace-nowrap">{k}</span>
                            ))}
                          </div>
                        </td>
                        <td className="pl-3 pr-5 py-3">
                          <span className="text-[10px] text-emerald-700 font-medium flex items-start gap-1">
                            <CheckCircle2 className="w-3 h-3 shrink-0 mt-0.5" />{n.milestone}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tooling support summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { icon: Calendar, title: 'Automated Contact Cadence', desc: 'System-generated reminders based on stage norms — BMs receive alerts when touchpoints are overdue.', status: 'Active' },
              { icon: Mail, title: 'Template Library', desc: 'Pre-built coaching templates, email outlines, and meeting agendas aligned to each journey stage.', status: 'Active' },
              { icon: Phone, title: 'Escalation Workflows', desc: 'Automated escalation to SL when trigger conditions are met — with full context and recommended actions.', status: 'Q2 Launch' },
            ].map((t, i) => (
              <div key={i} className="bg-surface-primary rounded-xl border border-line-subtle p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                    <t.icon className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-[12px] font-bold text-ink-primary">{t.title}</h3>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full
                      ${t.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                      {t.status}
                    </span>
                  </div>
                </div>
                <p className="text-[10px] text-ink-secondary leading-snug">{t.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══ PILLAR 3 — Scorecard & Allocation ═══ */}
      {activeTab === 2 && (
        <div className="space-y-4 animate-in fade-in duration-300">

          {/* Live scorecard KPIs */}
          <div className="bg-surface-primary rounded-xl border border-line-subtle p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-[14px] font-bold text-ink-primary">Live Scorecard</h2>
                <p className="text-[11px] text-ink-tertiary mt-0.5">Real-time portfolio health metrics — updated continuously</p>
              </div>
              <span className="text-[9px] font-bold px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live
              </span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
              {[
                { label: 'Total Brokers', value: scorecardKpis.total, icon: Users, color: '#6b21d6' },
                { label: 'Avg New Sales', value: scorecardKpis.avgSales, icon: TrendingUp, color: '#0d8a4a' },
                { label: 'Avg Lapse Rate', value: `${scorecardKpis.avgLapse}%`, icon: TrendingDown, color: scorecardKpis.avgLapse > 10 ? '#c9233a' : '#c27800' },
                { label: 'Avg Book Size', value: scorecardKpis.avgBook, icon: BarChart3, color: '#1a6dcc' },
                { label: 'At-Risk Brokers', value: scorecardKpis.atRisk, icon: ShieldCheck, color: scorecardKpis.atRisk > 5 ? '#c9233a' : '#c27800' },
                { label: 'Pending Leads', value: scorecardKpis.pendingLeads, icon: Clock, color: '#7d3eff' },
                { label: 'Converted Leads', value: scorecardKpis.convertedLeads, icon: CheckCircle2, color: '#0d8a4a' },
                { label: 'Open Alerts', value: `${scorecardKpis.openAlerts} (${scorecardKpis.critAlerts} crit)`, icon: Bell, color: scorecardKpis.critAlerts > 0 ? '#c9233a' : '#c27800' },
              ].map((k, i) => (
                <div key={i} className="rounded-xl border border-line-subtle p-3 bg-surface-secondary/30">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <k.icon className="w-3.5 h-3.5" style={{ color: k.color }} />
                    <span className="text-[9px] font-semibold text-ink-placeholder uppercase tracking-wider">{k.label}</span>
                  </div>
                  <p className="text-[18px] font-extrabold text-ink-primary leading-none">{k.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Lead & Event Allocation Principles */}
          <div className="bg-surface-primary rounded-xl border border-line-subtle p-5">
            <h2 className="text-[14px] font-bold text-ink-primary mb-1">Lead & Event Allocation Principles</h2>
            <p className="text-[11px] text-ink-tertiary mb-4">The framework governing how leads and events are distributed across the broker network.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {ALLOC_PRINCIPLES.map((p, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-xl border border-line-subtle bg-surface-secondary/30 hover:bg-surface-secondary/60 transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                    <p.icon className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="text-[12px] font-bold text-ink-primary">{p.title}</h4>
                    <p className="text-[10px] text-ink-secondary leading-snug mt-0.5">{p.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Allocation pipeline + Segment distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
              <h3 className="text-[12px] font-bold text-ink-primary mb-3">Allocation Pipeline</h3>
              <div className="space-y-3">
                {(['pending', 'allocated', 'disputed', 'overridden'] as const).map(status => {
                  const cnt = leadStats.byStatus[status];
                  const pct = leadStats.total ? Math.round(cnt / leadStats.total * 100) : 0;
                  const color = status === 'allocated' ? '#0d8a4a' : status === 'pending' ? '#7d3eff' : status === 'disputed' ? '#c9233a' : '#c27800';
                  return (
                    <div key={status}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-semibold text-ink-primary capitalize">{status}</span>
                        <span className="text-[10px] text-ink-tertiary">{cnt} ({pct}%)</span>
                      </div>
                      <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 pt-3 border-t border-line-subtle">
                <h4 className="text-[10px] font-bold text-ink-placeholder uppercase tracking-wider mb-2">Outcome Tracking</h4>
                <div className="flex gap-3">
                  {(['converted', 'pending', 'no_response', 'returned'] as const).map(o => {
                    const cnt = leadStats.byOutcome[o];
                    const color = o === 'converted' ? 'text-emerald-600' : o === 'pending' ? 'text-blue-600' : o === 'no_response' ? 'text-amber-600' : 'text-red-600';
                    return (
                      <div key={o} className="text-center">
                        <p className={`text-[16px] font-bold ${color}`}>{cnt}</p>
                        <p className="text-[9px] text-ink-placeholder capitalize">{o.replace('_', ' ')}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
              <h3 className="text-[12px] font-bold text-ink-primary mb-3">Segment Distribution — Broker Count vs Sales</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={segDistData} margin={{ top: 4, right: 8, bottom: 4, left: 0 }} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf2" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#9ca3b8' }} unit="%" />
                  <YAxis dataKey="label" type="category" width={70} tick={{ fontSize: 10, fill: '#6e7590' }} />
                  <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Bar dataKey="brokerPct" name="Broker Count %" fill="#b0b8c9" radius={[0, 4, 4, 0]}>
                    {segDistData.map(d => <Cell key={d.seg} fill="#b0b8c9" />)}
                  </Bar>
                  <Bar dataKey="salesPct" name="Issued Sales %" radius={[0, 4, 4, 0]}>
                    {segDistData.map(d => <Cell key={d.seg} fill={d.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* ═══ PILLAR 4 — Recommendations ═══ */}
      {activeTab === 3 && (
        <div className="space-y-4 animate-in fade-in duration-300">

          {/* Active Alerts */}
          <div className="bg-surface-primary rounded-xl border border-line-subtle p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-[14px] font-bold text-ink-primary">Active Alerts</h2>
                <p className="text-[11px] text-ink-tertiary mt-0.5">System-generated alerts requiring attention — sorted by severity</p>
              </div>
              <span className="text-[10px] text-ink-placeholder">{alerts.filter(a => !a.dismissed).length} active</span>
            </div>
            <div className="space-y-2">
              {alerts.filter(a => !a.dismissed).sort((a, b) => {
                const sev = { critical: 0, warning: 1, info: 2 };
                return sev[a.severity] - sev[b.severity];
              }).map(a => (
                <div key={a.id} className={`flex items-start gap-3 p-3 rounded-xl border ${severityColor(a.severity)}`}>
                  <span className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${severityDot(a.severity)}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] font-bold">{a.title}</span>
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-white/60">{a.severity}</span>
                      {a.actionType && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/60 capitalize">{a.actionType}</span>
                      )}
                    </div>
                    <p className="text-[10px] opacity-80 mt-0.5">{a.description}</p>
                    {a.brokerName && (
                      <button onClick={() => nav('/broker/' + a.brokerId)}
                        className="text-[10px] font-semibold mt-1 flex items-center gap-0.5 hover:underline">
                        {a.brokerName} <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Coaching Prioritization */}
            <div className="bg-surface-primary rounded-xl border border-line-subtle p-5">
              <div className="flex items-center gap-2 mb-4">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                <h2 className="text-[14px] font-bold text-ink-primary">Coaching Prioritization</h2>
              </div>
              <p className="text-[11px] text-ink-tertiary mb-3">Brokers ranked by priority score — with suggested coaching topics and contact urgency.</p>
              <div className="space-y-2">
                {coachingQueue.map((b, i) => (
                  <div key={b.id} className="flex items-start gap-3 p-3 rounded-xl border border-line-subtle hover:bg-surface-secondary/50 transition-colors">
                    <div className="w-6 h-6 rounded-full bg-cvs-purple-100 text-cvs-purple-700 flex items-center justify-center shrink-0 text-[10px] font-bold">
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[12px] font-semibold text-ink-primary">{b.name}</span>
                        <span className="text-[9px] text-ink-placeholder">Seg {b.segment} · {getJourneyStageLabel(b.journeyStage)}</span>
                      </div>
                      {b.topPrompt && (
                        <div className="mt-1 flex items-start gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 mt-1 ${
                            b.topPrompt.sentiment === 'concern' ? 'bg-red-400'
                            : b.topPrompt.sentiment === 'action' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                          <div>
                            <p className="text-[10px] font-semibold text-ink-secondary">{b.topPrompt.topic}</p>
                            <p className="text-[9px] text-ink-tertiary leading-snug">{b.topPrompt.prompt}</p>
                          </div>
                        </div>
                      )}
                      <div className="mt-1.5 flex items-center gap-3 text-[9px] text-ink-placeholder">
                        <span>Priority: <span className="font-bold text-ink-primary">{b.priorityScore}</span></span>
                        <span className={b.daysSinceContact > 30 ? 'text-red-600 font-semibold' : ''}>
                          Last contact: {b.daysSinceContact}d ago
                        </span>
                      </div>
                    </div>
                    <button onClick={() => nav('/broker/' + b.id)}
                      className="text-[10px] text-cvs-purple-600 hover:text-cvs-purple-800 font-semibold shrink-0 mt-1 flex items-center gap-0.5">
                      View <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* High-Priority Actions (Lead Allocation Logic) */}
            <div className="bg-surface-primary rounded-xl border border-line-subtle p-5">
              <div className="flex items-center gap-2 mb-4">
                <Zap className="w-4 h-4 text-orange-500" />
                <h2 className="text-[14px] font-bold text-ink-primary">High-Priority Actions</h2>
              </div>
              <p className="text-[11px] text-ink-tertiary mb-3">
                Auto-generated recommendations based on performance signals, risk patterns, and allocation logic.
              </p>
              <div className="space-y-2">
                {topRecs.map((r) => (
                  <div key={r.action.id} className="flex items-start gap-3 p-3 rounded-xl border border-line-subtle hover:bg-surface-secondary/50 transition-colors">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold
                      ${r.action.type === 'coaching' ? 'bg-blue-100 text-blue-700'
                      : r.action.type === 'outreach' ? 'bg-red-100 text-red-700'
                      : r.action.type === 'lead_review' ? 'bg-amber-100 text-amber-700'
                      : r.action.type === 'allocation' ? 'bg-purple-100 text-purple-700'
                      : 'bg-emerald-100 text-emerald-700'}`}>
                      {r.action.type === 'coaching' ? <Lightbulb className="w-3 h-3" />
                      : r.action.type === 'outreach' ? <Phone className="w-3 h-3" />
                      : r.action.type === 'lead_review' ? <FileText className="w-3 h-3" />
                      : <Shuffle className="w-3 h-3" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-ink-primary">{r.action.title}</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-red-50 text-red-700 font-bold border border-red-200 capitalize">{r.action.priority}</span>
                      </div>
                      <p className="text-[9px] text-ink-secondary leading-snug mt-0.5">{r.action.description}</p>
                      <div className="mt-1 flex items-center gap-2 text-[9px] text-ink-placeholder">
                        <span className="font-medium text-ink-secondary">{r.broker.name}</span>
                        <span>Seg {r.broker.segment} · {getJourneyStageLabel(r.broker.journeyStage)}</span>
                      </div>
                      {r.action.reasonCodes.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {r.action.reasonCodes.map((c, ci) => (
                            <span key={ci} className="text-[7px] px-1 py-0.5 rounded bg-gray-100 text-ink-placeholder font-mono">{c}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
