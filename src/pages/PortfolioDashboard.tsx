import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, TrendingUp, AlertTriangle, BookOpen, Target, MessageSquare, ArrowRight,
  MapPin, Lightbulb, BarChart3, Award, ShieldAlert, HelpCircle, Clock, AlertCircle,
} from 'lucide-react';
import KPIHeader from '../components/KPIHeader';
import FilterBar, { INITIAL_FILTERS, type FilterState } from '../components/FilterBar';
import AlertsCenter from '../components/AlertsCenter';
import SegmentationScatterplot from '../components/SegmentationScatterplot';
import RiskBadge from '../components/RiskBadge';
import { brokers, bms, SEGMENT_CONFIG } from '../data/mockData';
import { brokerMatchesClassification, getJourneyStageLabel } from '../data/classificationLayer';
import { buildRankedQueue } from '../utils/rankReasoning';
import { useAppState } from '../hooks/useAppState';
import type { Broker, Segment } from '../types';

const SEGS: Segment[] = ['A', 'B', 'C', 'D', 'F'];

type BMSortKey = 'urgency' | 'score' | 'atRisk' | 'avgSales' | 'region';

/* ─── SL Portfolio View: Prioritized BM level ─── */

function SLPortfolioView() {
  const nav = useNavigate();
  const [geoFilter, setGeoFilter] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<BMSortKey>('urgency');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [expandedBm, setExpandedBm] = useState<string | null>(null);

  const bmData = useMemo(() => bms.map(bm => {
    const p = brokers.filter(b => bm.brokerPortfolioIds.includes(b.id));
    const a = (fn: (b: Broker) => number) => p.length ? p.reduce((s, b) => s + fn(b), 0) / p.length : 0;
    const risk = p.filter(b => b.riskSignals.retentionRisk === 'high' || b.riskSignals.retentionRisk === 'critical').length;
    const segMix: Record<string, number> = {};
    const segSales: Record<string, number> = {};
    SEGS.forEach(s => {
      segMix[s] = p.filter(b => b.segment === s).length;
      segSales[s] = p.filter(b => b.segment === s).reduce((sum, b) => sum + b.kpis.avgNewSales.current, 0);
    });
    const totalSales = p.reduce((s, b) => s + b.kpis.avgNewSales.current, 0);
    const topSegBySales = Object.entries(segSales)
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([s]) => s);
    const topSegByRisk = Object.entries(segMix)
      .filter(([, cnt]) => cnt > 0)
      .map(([s]) => {
        const segBrokers = p.filter(b => b.segment === s);
        const atRisk = segBrokers.filter(b => b.riskSignals.retentionRisk === 'high' || b.riskSignals.retentionRisk === 'critical').length;
        return { seg: s, atRisk };
      })
      .filter(x => x.atRisk > 0)
      .sort((a, b) => b.atRisk - a.atRisk)
      .slice(0, 2)
      .map(x => x.seg);

    const riskPct = p.length ? Math.round(risk / p.length * 100) : 0;
    const urgency = Math.round(
      Math.max(0, 100 - bm.performanceScore) * 0.4 +
      riskPct * 0.3 +
      (bm.performanceScore < 65 ? 25 : 0)
    );

    const geoBreakdown: Record<string, number> = {};
    p.forEach(b => b.geos.forEach(g => { geoBreakdown[g] = (geoBreakdown[g] || 0) + 1; }));

    return {
      ...bm,
      portfolio: p,
      avgSales: +(a(b => b.kpis.avgNewSales.current).toFixed(1)),
      avgLapse: +(a(b => b.kpis.lapseRate.current).toFixed(1)),
      avgBook: Math.round(a(b => b.kpis.bookSize.current)),
      atRisk: risk,
      segMix,
      segSales,
      totalSales,
      topSegBySales,
      topSegByRisk,
      riskPct,
      urgency,
      geoBreakdown,
    };
  }), []);

  const filtered = useMemo(() => {
    if (!geoFilter) return bmData;
    return bmData.filter(b => b.region === geoFilter);
  }, [bmData, geoFilter]);

  const sorted = useMemo(() => {
    const key: Record<BMSortKey, (b: typeof bmData[0]) => number | string> = {
      urgency: b => b.urgency,
      score: b => b.performanceScore,
      atRisk: b => b.atRisk,
      avgSales: b => b.avgSales,
      region: b => b.region,
    };
    return [...filtered].sort((a, b) => {
      const va = key[sortKey](a), vb = key[sortKey](b);
      const c = typeof va === 'string' ? (va as string).localeCompare(vb as string) : (va as number) - (vb as number);
      return sortDir === 'desc' ? -c : c;
    });
  }, [filtered, sortKey, sortDir]);

  const regions = useMemo(() => [...new Set(bmData.map(b => b.region))].sort(), []);

  const totalBms = bmData.length;
  const bmsNeedingIntervention = bmData.filter(b => b.performanceScore < 65 || b.atRisk >= 3).length;
  const totalBrokers = bmData.reduce((s, b) => s + b.brokerCount, 0);
  const totalAtRisk = bmData.reduce((s, b) => s + b.atRisk, 0);
  const avgSales = totalBrokers > 0
    ? +(bmData.reduce((s, b) => s + b.brokerCount * b.avgSales, 0) / totalBrokers).toFixed(1)
    : 0;

  const guidance = (b: typeof bmData[0]) => {
    if (b.atRisk >= 3 && b.topSegByRisk.length) {
      return `Focus retention on Seg ${b.topSegByRisk.join('/')} — ${b.atRisk} at-risk brokers need outreach`;
    }
    if (b.avgSales < b.benchmarks.avgNewSales * 0.8) {
      return `Sales below benchmark — review lead allocation and coaching cadence for Seg ${b.topSegBySales.join('/') || 'A/B'}`;
    }
    if (b.performanceScore >= 80) {
      return `Strong performer — consider for best-practice sharing or mentorship`;
    }
    return `Monitor segment mix — ensure Seg A/B brokers get premium leads`;
  };

  const handleSort = (k: BMSortKey) => {
    if (sortKey === k) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(k); setSortDir('desc'); }
  };

  const SortHeader = ({ label, field }: { label: string; field: BMSortKey }) => (
    <button onClick={() => handleSort(field)}
      className={`text-left text-[10px] font-semibold uppercase tracking-wider ${sortKey === field ? 'text-cvs-purple-700' : 'text-ink-placeholder'} hover:text-cvs-purple-600`}>
      {label}{sortKey === field && (sortDir === 'desc' ? ' ↓' : ' ↑')}
    </button>
  );

  return (
    <div className="p-5 space-y-4 max-w-[1440px] mx-auto">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-lg font-bold text-ink-primary">Portfolio Overview</h1>
          <p className="text-[12px] text-ink-tertiary mt-0.5">
            Prioritized Broker Managers — segment activities, portfolio performance across geographies, and guidance to drive impact.
          </p>
          <p className="text-[10px] text-ink-placeholder mt-1">
            Classification Layer: Contribution Tier · Journey Stage · Risk Tier · Performance vs. Norm
          </p>
        </div>
        <span className="text-[10px] text-ink-placeholder">Refreshed today, 8:00 AM</span>
      </div>

      <KPIHeader cards={[
        { label: 'Broker Managers', value: totalBms, icon: <Users className="w-3.5 h-3.5" /> },
        { label: 'Avg Sales (BM portfolios)', value: avgSales.toFixed(1), trend: 3, trendLabel: 'MoM', icon: <TrendingUp className="w-3.5 h-3.5" /> },
        { label: 'BMs Needing Intervention', value: bmsNeedingIntervention, icon: <AlertTriangle className="w-3.5 h-3.5" /> },
        { label: 'Total Brokers', value: totalBrokers, icon: <BookOpen className="w-3.5 h-3.5" /> },
        { label: 'Total At-Risk', value: totalAtRisk, icon: <ShieldAlert className="w-3.5 h-3.5" /> },
        { label: 'Regions', value: regions.length, icon: <MapPin className="w-3.5 h-3.5" /> },
      ]} />

      {/* Geography filter + Segment impact summary */}
      <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[11px] font-semibold text-ink-secondary">Filter by geography:</span>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setGeoFilter(null)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-colors ${!geoFilter ? 'bg-cvs-purple-600 text-white' : 'bg-surface-tertiary text-ink-secondary hover:bg-surface-hover'}`}>
              All
            </button>
            {regions.map(r => (
              <button key={r} onClick={() => setGeoFilter(geoFilter === r ? null : r)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-colors ${geoFilter === r ? 'bg-cvs-purple-600 text-white' : 'bg-surface-tertiary text-ink-secondary hover:bg-surface-hover'}`}>
                {r}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-line-subtle">
          <h4 className="text-[10px] font-bold text-ink-placeholder uppercase tracking-wider mb-2">Which segments drive impact</h4>
          <p className="text-[11px] text-ink-secondary leading-snug">
            Segments A & B drive the majority of sales — prioritize coaching and premium leads for these brokers. Segments D & F have higher lapse rates and at-risk counts — focus retention playbooks and 1:1 outreach there.
          </p>
        </div>
      </div>

      {/* Prioritized BMs table */}
      <div className="bg-surface-primary rounded-xl border border-line-subtle overflow-hidden">
        <div className="px-4 py-3 border-b border-line-subtle flex items-center justify-between">
          <h3 className="text-[13px] font-bold text-ink-primary">Prioritized Broker Managers</h3>
          <span className="text-[10px] text-ink-placeholder">{sorted.length} BMs · sorted by {sortKey}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="bg-cvs-purple-600 text-white">
                <th className="text-left pl-5 pr-3 py-2.5 text-[10px] font-bold w-[180px]">Broker Manager</th>
                <th className="text-center px-2 py-2.5 text-[10px] font-bold"><SortHeader label="Urgency" field="urgency" /></th>
                <th className="text-center px-2 py-2.5 text-[10px] font-bold"><SortHeader label="Score" field="score" /></th>
                <th className="text-center px-2 py-2.5 text-[10px] font-bold"><SortHeader label="At-Risk" field="atRisk" /></th>
                <th className="text-center px-2 py-2.5 text-[10px] font-bold"><SortHeader label="Avg Sales" field="avgSales" /></th>
                <th className="text-left px-2 py-2.5 text-[10px] font-bold"><SortHeader label="Region" field="region" /></th>
                <th className="text-left px-2 py-2.5 text-[10px] font-bold">Segment Mix</th>
                <th className="text-left px-2 py-2.5 text-[10px] font-bold">Segment Impact</th>
                <th className="text-left pl-3 pr-5 py-2.5 text-[10px] font-bold">How to Guide</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((b, i) => {
                const isExpanded = expandedBm === b.id;
                return (
                  <>
                    <tr key={b.id}
                      onClick={() => setExpandedBm(isExpanded ? null : b.id)}
                      className={`cursor-pointer transition-colors border-b border-line-subtle/50
                        ${isExpanded ? 'bg-cvs-purple-50' : i % 2 === 0 ? 'bg-surface-primary hover:bg-cvs-purple-50/50' : 'bg-[#fafafe] hover:bg-cvs-purple-50/50'}`}>
                      <td className="pl-5 pr-3 py-3">
                        <div className="font-semibold text-[12px] text-ink-primary">{b.name}</div>
                        <div className="text-[9px] text-ink-tertiary">{b.territory} · {b.brokerCount} brokers</div>
                      </td>
                      <td className="text-center px-2 py-3">
                        <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border
                          ${b.urgency >= 60 ? 'bg-red-50 text-red-700 border-red-200' : b.urgency >= 35 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                          {b.urgency >= 60 ? 'High' : b.urgency >= 35 ? 'Moderate' : 'On Track'}
                        </span>
                      </td>
                      <td className="text-center px-2 py-3">
                        <span className={`text-[14px] font-bold ${b.performanceScore >= 75 ? 'text-emerald-600' : b.performanceScore >= 60 ? 'text-amber-600' : 'text-red-600'}`}>
                          {b.performanceScore}
                        </span>
                      </td>
                      <td className="text-center px-2 py-3">
                        <span className={`text-[13px] font-semibold ${b.atRisk >= 3 ? 'text-red-600' : b.atRisk >= 2 ? 'text-amber-600' : 'text-ink-primary'}`}>
                          {b.atRisk}
                        </span>
                        <span className="text-[9px] text-ink-tertiary ml-0.5">/ {b.brokerCount}</span>
                      </td>
                      <td className="text-center px-2 py-3">
                        <span className="text-[13px] font-medium text-ink-primary">{b.avgSales}</span>
                        <div className="text-[8px] text-ink-tertiary">bm: {b.benchmarks.avgNewSales}</div>
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-ink-placeholder" />
                          <span className="text-[11px] text-ink-secondary">{b.region}</span>
                        </div>
                        <div className="text-[9px] text-ink-placeholder mt-0.5">
                          {Object.entries(b.geoBreakdown).map(([g, c]) => `${g}: ${c}`).join(', ')}
                        </div>
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex gap-0.5 items-center h-4">
                          {SEGS.map(seg => {
                            const cnt = b.segMix[seg] || 0;
                            if (!cnt) return null;
                            const w = Math.max(cnt / b.brokerCount * 60, 6);
                            return (
                              <div key={seg} title={`Seg ${seg}: ${cnt}`}
                                className="h-3.5 rounded-sm text-[7px] text-white font-bold flex items-center justify-center"
                                style={{ width: w, backgroundColor: SEGMENT_CONFIG[seg].color, minWidth: cnt > 0 ? 12 : 0 }}>
                                {cnt > 0 ? seg : ''}
                              </div>
                            );
                          })}
                        </div>
                      </td>
                      <td className="px-2 py-3">
                        <div className="space-y-0.5">
                          {b.topSegBySales.length > 0 && (
                            <div className="flex items-center gap-1 text-[11px]">
                              <Award className="w-3 h-3 text-emerald-500" />
                              <span className="text-ink-secondary">Seg {b.topSegBySales.join('/')} drive sales</span>
                            </div>
                          )}
                          {b.topSegByRisk.length > 0 && (
                            <div className="flex items-center gap-1 text-[11px]">
                              <AlertTriangle className="w-3 h-3 text-red-500" />
                              <span className="text-ink-secondary">Seg {b.topSegByRisk.join('/')} at-risk</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="pl-3 pr-5 py-3">
                        <div className="flex items-start gap-1.5">
                          <Lightbulb className="w-3 h-3 text-amber-500 shrink-0 mt-0.5" />
                          <span className="text-[10px] text-ink-secondary leading-snug">{guidance(b)}</span>
                        </div>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr key={`${b.id}-detail`} className="bg-cvs-purple-50/70">
                        <td colSpan={9} className="px-5 py-4">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <h4 className="text-[11px] font-bold text-ink-primary mb-2">Segment Activity</h4>
                              <div className="space-y-1.5">
                                {SEGS.map(seg => {
                                  const cnt = b.segMix[seg] || 0;
                                  const sales = b.segSales[seg] || 0;
                                  const pct = b.totalSales > 0 ? Math.round(sales / b.totalSales * 100) : 0;
                                  return (
                                    <div key={seg} className="flex items-center gap-2">
                                      <span className="text-[10px] font-bold w-4" style={{ color: SEGMENT_CONFIG[seg].color }}>{seg}</span>
                                      <div className="flex-1 h-2 bg-gray-100 rounded overflow-hidden">
                                        <div className="h-full rounded" style={{ width: `${Math.max(pct, 2)}%`, background: SEGMENT_CONFIG[seg].color }} />
                                      </div>
                                      <span className="text-[9px] text-ink-tertiary w-16 text-right">{cnt} brokers · {pct}% sales</span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-[11px] font-bold text-ink-primary mb-2">Geography Performance</h4>
                              <div className="space-y-1.5">
                                {Object.entries(b.geoBreakdown).map(([g, c]) => (
                                  <div key={g} className="flex items-center justify-between text-[10px]">
                                    <span className="text-ink-secondary">{g}</span>
                                    <span className="font-semibold text-ink-primary">{c} brokers</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-[11px] font-bold text-ink-primary mb-2">Recommended Actions</h4>
                              <div className="space-y-1.5">
                                {b.atRisk >= 2 && (
                                  <p className="text-[10px] text-ink-secondary flex items-start gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0 mt-1" />
                                    Prioritize retention outreach for {b.atRisk} at-risk brokers
                                  </p>
                                )}
                                {b.avgSales < b.benchmarks.avgNewSales && (
                                  <p className="text-[10px] text-ink-secondary flex items-start gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-1" />
                                    Review lead allocation — ensure Seg A/B get premium leads
                                  </p>
                                )}
                                {b.performanceScore >= 80 && (
                                  <p className="text-[10px] text-ink-secondary flex items-start gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 mt-1" />
                                    Consider for best-practice sharing or mentorship
                                  </p>
                                )}
                              </div>
                              <button onClick={() => nav('/leadership')}
                                className="mt-2 text-[10px] text-cvs-purple-600 hover:text-cvs-purple-800 font-semibold flex items-center gap-1">
                                <BarChart3 className="w-3 h-3" /> View full leadership dashboard
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Segment impact summary */}
      <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
        <h3 className="text-[12px] font-bold text-ink-primary mb-3">How to Guide Broker Managers</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-3 rounded-xl border border-line-subtle bg-emerald-50/50">
            <div className="flex items-center gap-2 mb-1">
              <Award className="w-4 h-4 text-emerald-600" />
              <span className="text-[11px] font-bold text-emerald-800">Segments A & B drive impact</span>
            </div>
            <p className="text-[10px] text-ink-secondary leading-snug">
              Guide BMs to prioritize coaching and premium lead allocation for these brokers. Ensure they have capacity and tools to convert high-value opportunities.
            </p>
          </div>
          <div className="p-3 rounded-xl border border-line-subtle bg-amber-50/50">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span className="text-[11px] font-bold text-amber-800">Segments D & F need retention focus</span>
            </div>
            <p className="text-[10px] text-ink-secondary leading-snug">
              Guide BMs to deploy retention playbooks and 1:1 outreach for at-risk brokers. Consider segment-specific coaching and lead reallocation if needed.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── BM Portfolio View: Ranked queue with explainability ─── */

function urgencyBadge(u: 'critical' | 'high' | 'medium' | 'low') {
  const c = u === 'critical' ? 'bg-red-100 text-red-800 border-red-200' : u === 'high' ? 'bg-amber-100 text-amber-800 border-amber-200' : u === 'medium' ? 'bg-blue-100 text-blue-800 border-blue-200' : 'bg-gray-100 text-gray-700 border-gray-200';
  return <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${c}`}>{u}</span>;
}

function BMPortfolioView() {
  const nav = useNavigate();
  const { selectedBmId } = useAppState();
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);

  const bmBrokers = useMemo(() => brokers.filter(b => b.bmId === selectedBmId), [selectedBmId]);
  const geos = useMemo(() => [...new Set(bmBrokers.flatMap(b => b.geos))].sort(), []);

  const filtered = useMemo(() => bmBrokers.filter(b => {
    if (filters.search && !b.name.toLowerCase().includes(filters.search.toLowerCase())) return false;
    if (filters.segments.length && !filters.segments.includes(b.segment)) return false;
    if (filters.geo && !b.geos.includes(filters.geo)) return false;
    if (!brokerMatchesClassification(b, {
      contributionTiers: filters.contributionTiers.length ? filters.contributionTiers : undefined,
      journeyStages: filters.journeyStages.length ? filters.journeyStages : undefined,
      riskTiers: filters.riskTiers.length ? filters.riskTiers : undefined,
      performanceVsNorm: filters.performanceVsNorm.length ? filters.performanceVsNorm : undefined,
    })) return false;
    return true;
  }), [bmBrokers, filters]);

  const rankedQueue = useMemo(() => buildRankedQueue(filtered), [filtered]);

  const neglected = useMemo(() => rankedQueue.filter(r => r.isNeglected), [rankedQueue]);

  const coverageGaps = useMemo(() => {
    const gaps: string[] = [];
    SEGS.forEach(s => {
      const cnt = filtered.filter(b => b.segment === s).length;
      if (cnt === 0) gaps.push(`No Seg ${s} brokers in book`);
    });
    const atRiskNoContact = filtered.filter(b => {
      const risk = b.riskSignals.retentionRisk === 'high' || b.riskSignals.retentionRisk === 'critical';
      const days = Math.floor((Date.now() - new Date(b.lastContactDate).getTime()) / 86400000);
      return risk && days > 28;
    });
    if (atRiskNoContact.length > 0) gaps.push(`${atRiskNoContact.length} at-risk broker(s) with no contact >28 days`);
    return gaps;
  }, [filtered]);

  const atRisk = filtered.filter(b => b.riskSignals.retentionRisk === 'high' || b.riskSignals.retentionRisk === 'critical').length;
  const avg = (fn: (b: Broker) => number) => filtered.length ? filtered.reduce((s, b) => s + fn(b), 0) / filtered.length : 0;
  const coachDue = neglected.length;

  return (
    <div className="p-5 space-y-4 max-w-[1440px] mx-auto">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-lg font-bold text-ink-primary">Portfolio Overview</h1>
          <p className="text-[12px] text-ink-tertiary mt-0.5">
            Ranked broker queue with visible reasoning — know who to call, why, and what to do. Explainability is non-negotiable.
          </p>
          <p className="text-[10px] text-ink-placeholder mt-1">
            Classification Layer · Neglected brokers · Coverage gaps · Tailored coaching by stage
          </p>
        </div>
        <span className="text-[10px] text-ink-placeholder">Refreshed today, 8:00 AM</span>
      </div>

      <KPIHeader cards={[
        { label: 'Brokers', value: filtered.length, icon: <Users className="w-3.5 h-3.5" /> },
        { label: 'Avg Sales', value: avg(b => b.kpis.avgNewSales.current).toFixed(1), trend: 3, trendLabel: 'MoM', icon: <TrendingUp className="w-3.5 h-3.5" /> },
        { label: 'At Risk', value: atRisk, icon: <AlertTriangle className="w-3.5 h-3.5" /> },
        { label: 'Neglected', value: coachDue, icon: <Clock className="w-3.5 h-3.5" /> },
        { label: 'Lead Pipeline', value: 12, icon: <Target className="w-3.5 h-3.5" /> },
        { label: 'Coverage Gaps', value: coverageGaps.length, icon: <AlertCircle className="w-3.5 h-3.5" /> },
      ]} />

      {/* Neglected brokers + Coverage gaps */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-surface-primary rounded-xl border border-line-subtle overflow-hidden">
          <div className="px-4 py-2.5 border-b border-line-subtle bg-amber-50 flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <h3 className="text-[12px] font-bold text-amber-800">Neglected Brokers</h3>
            <span className="text-[10px] text-amber-600 font-semibold">No contact &gt;28 days</span>
          </div>
          <div className="divide-y divide-line-subtle/60 max-h-[180px] overflow-y-auto">
            {neglected.length ? neglected.slice(0, 6).map(r => (
              <button key={r.broker.id} onClick={() => nav(`/broker/${r.broker.id}`)}
                className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-surface-hover transition-colors">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[12px] font-semibold text-ink-primary truncate">{r.broker.name}</span>
                    <span className="px-1.5 py-0.5 rounded text-[8px] font-bold" style={{ background: SEGMENT_CONFIG[r.broker.segment].bg, color: SEGMENT_CONFIG[r.broker.segment].color }}>{r.broker.segment}</span>
                  </div>
                  <p className="text-[10px] text-ink-tertiary mt-0.5">{r.daysSinceContact} days since contact · {r.topReason}</p>
                </div>
                <ArrowRight className="w-3 h-3 text-line-default shrink-0" />
              </button>
            )) : (
              <div className="p-6 text-center text-[11px] text-ink-placeholder">All brokers contacted within 28 days.</div>
            )}
          </div>
        </div>

        <div className="bg-surface-primary rounded-xl border border-line-subtle overflow-hidden">
          <div className="px-4 py-2.5 border-b border-line-subtle bg-blue-50 flex items-center gap-2">
            <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
            <h3 className="text-[12px] font-bold text-blue-800">Coverage Gaps</h3>
          </div>
          <div className="p-4">
            {coverageGaps.length ? (
              <ul className="space-y-1.5 text-[11px] text-ink-secondary">
                {coverageGaps.map((g, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0 mt-1.5" />
                    {g}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[11px] text-ink-placeholder">No significant coverage gaps detected.</p>
            )}
          </div>
        </div>
      </div>

      <AlertsCenter max={3} />
      <FilterBar filters={filters} onChange={setFilters} geoOptions={geos} />

      {/* Ranked broker queue with explainability */}
      <div className="bg-surface-primary rounded-xl border border-line-subtle overflow-hidden">
        <div className="px-4 py-3 border-b border-line-subtle flex items-center justify-between">
          <div>
            <h3 className="text-[13px] font-bold text-ink-primary">Ranked Broker Queue</h3>
            <p className="text-[10px] text-ink-tertiary mt-0.5">Sorted by urgency — each row explains why the broker is ranked. Click to view details.</p>
          </div>
          <button onClick={() => {
            const csv = rankedQueue.map(r => [r.rank, r.broker.name, r.broker.segment, r.urgency, r.topReason, r.suggestedAction, r.daysSinceContact].join(',')).join('\n');
            navigator.clipboard.writeText(`Rank,Name,Segment,Urgency,Why Ranked,Suggested Action,Days Since Contact\n${csv}`);
          }} className="text-[10px] text-cvs-purple-600 hover:text-cvs-purple-800 font-semibold">Export</button>
        </div>
        <div className="overflow-x-auto">
          <div className="divide-y divide-line-subtle/60">
            {!rankedQueue.length && (
              <div className="px-4 py-10 text-center text-ink-placeholder text-[12px]">No brokers match your filters.</div>
            )}
            {rankedQueue.map(r => {
              const b = r.broker;
              const sc = SEGMENT_CONFIG[b.segment];
              return (
                <button key={b.id} onClick={() => nav(`/broker/${b.id}`)}
                  className="w-full px-4 py-4 text-left hover:bg-cvs-purple-50/50 transition-colors border-b border-line-subtle/30 last:border-0">
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="w-7 h-7 rounded-full bg-cvs-purple-100 text-cvs-purple-700 flex items-center justify-center text-[11px] font-bold">
                        {r.rank}
                      </span>
                      {urgencyBadge(r.urgency)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[13px] font-bold text-ink-primary">{b.name}</span>
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold" style={{ background: sc.bg, color: sc.color }}>Seg {b.segment}</span>
                        <span className="text-[10px] text-ink-placeholder">{getJourneyStageLabel(b.journeyStage)}</span>
                        <RiskBadge level={b.riskSignals.retentionRisk} compact />
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px]">
                        <span className="text-ink-tertiary font-semibold">Why ranked:</span>
                        <span className="text-ink-secondary">{r.topReason}</span>
                        {r.reasons.length > 1 && (
                          <span className="text-ink-placeholder">(+{r.reasons.length - 1} more)</span>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-3">
                        <div className="flex items-start gap-1.5">
                          <Lightbulb className="w-3 h-3 text-amber-500 shrink-0 mt-0.5" />
                          <div>
                            <span className="text-[9px] font-semibold text-ink-placeholder uppercase">Next action</span>
                            <p className="text-[10px] text-ink-secondary">{r.suggestedAction}</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-1.5">
                          <MessageSquare className="w-3 h-3 text-cvs-purple-500 shrink-0 mt-0.5" />
                          <div>
                            <span className="text-[9px] font-semibold text-ink-placeholder uppercase">Coaching prompt</span>
                            <p className="text-[10px] text-ink-secondary line-clamp-2">{r.coachingPrompt}</p>
                          </div>
                        </div>
                      </div>
                      {r.reasons.length > 1 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {r.reasons.slice(0, 5).map((reason, i) => (
                            <span key={i} className={`text-[8px] px-1.5 py-0.5 rounded font-medium
                              ${reason.severity === 'critical' ? 'bg-red-50 text-red-700' : reason.severity === 'high' ? 'bg-amber-50 text-amber-700' : 'bg-gray-100 text-gray-600'}`}>
                              {reason.label}{reason.detail ? `: ${reason.detail}` : ''}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="text-[10px] text-ink-placeholder block">{r.daysSinceContact}d since contact</span>
                      <span className="text-[11px] font-semibold text-ink-primary">{b.kpis.avgNewSales.current.toFixed(0)} sales</span>
                      <ArrowRight className="w-4 h-4 text-line-default mt-1 ml-auto" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <SegmentationScatterplot brokers={filtered} />
        </div>
        <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
          <h3 className="text-[12px] font-bold text-ink-primary mb-3">Segment Distribution</h3>
          <div className="space-y-2">
            {SEGS.map(s => {
              const cnt = filtered.filter(b => b.segment === s).length;
              const pct = filtered.length ? Math.round(cnt / filtered.length * 100) : 0;
              const sc = SEGMENT_CONFIG[s];
              return (
                <div key={s} className="flex items-center gap-2.5">
                  <span className="text-[12px] font-bold w-4" style={{ color: sc.color }}>{s}</span>
                  <div className="flex-1 h-[6px] bg-surface-tertiary rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: sc.color }} />
                  </div>
                  <span className="text-[10px] text-ink-placeholder w-14 text-right">{cnt} ({pct}%)</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Main ─── */

export default function PortfolioDashboard() {
  const { role } = useAppState();

  if (role === 'sl') {
    return <SLPortfolioView />;
  }
  return <BMPortfolioView />;
}
