import { useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
} from 'recharts';
import {
  AlertTriangle, Eye, Users, ChevronDown, ChevronUp,
  Target, TrendingDown, TrendingUp, ArrowRight,
  ShieldAlert, Lightbulb, Crosshair, BarChart3,
} from 'lucide-react';
import { bms, brokers, SEGMENT_CONFIG } from '../data/mockData';
import type { BM, Segment, Broker } from '../types';

const SEGS: Segment[] = ['A', 'B', 'C', 'D', 'F'];

const SEG_AGENCIES: Record<Segment, string[]> = {
  A: ['Premier Partners', 'Summit Agency'],
  B: ['Allied Insurance Group', 'National Brokers Inc.', 'Premier Partners'],
  C: ['National Brokers Inc.', 'Apex Coverage LLC', 'Allied Insurance Group'],
  D: ['Apex Coverage LLC', 'Summit Agency', 'Allied Insurance Group', 'National Brokers Inc.'],
  F: ['Allied Insurance Group', 'Apex Coverage LLC'],
};

type SortKey = 'urgency' | 'score' | 'atRisk' | 'avgSales' | 'avgLapse' | 'avgGrievance';

function urgencyLabel(u: number) {
  if (u >= 75) return { text: 'Critical', color: 'text-red-700', bg: 'bg-red-50 border-red-200' };
  if (u >= 55) return { text: 'High', color: 'text-orange-700', bg: 'bg-orange-50 border-orange-200' };
  if (u >= 35) return { text: 'Moderate', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' };
  return { text: 'On Track', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' };
}

function gapBar(actual: number, benchmark: number, lowerIsBetter = false) {
  const gap = lowerIsBetter ? benchmark - actual : actual - benchmark;
  const pct = benchmark ? Math.round((gap / benchmark) * 100) : 0;
  const isGood = gap >= 0;
  const absPct = Math.min(Math.abs(pct), 100);
  return { gap, pct, isGood, absPct };
}

function topLever(portfolio: Broker[]): string {
  const avgLapse = portfolio.reduce((s, b) => s + b.kpis.lapseRate.current, 0) / portfolio.length;
  const avgSales = portfolio.reduce((s, b) => s + b.kpis.avgNewSales.current, 0) / portfolio.length;
  const highRisk = portfolio.filter(b => b.riskSignals.retentionRisk === 'high' || b.riskSignals.retentionRisk === 'critical').length;
  const stale = portfolio.filter(b => {
    const d = new Date(b.lastContactDate);
    return (Date.now() - d.getTime()) > 30 * 86400000;
  }).length;

  if (highRisk >= 3) return `${highRisk} high-risk brokers need retention outreach`;
  if (avgLapse > 12) return 'Lapse rate elevated — review book quality & servicing gaps';
  if (stale >= 3) return `${stale} brokers overdue for coaching contact`;
  if (avgSales < 25) return 'Sales below target — review lead follow-up & conversion';
  return 'Portfolio performing — focus on growth opportunities';
}

/* ── 4-Quadrant Chart ── */

interface QPoint {
  name: string; fullName: string; x: number; y: number; z: number;
  urgency: number; id: string; territory: string; atRisk: number;
}

const Q_DEFS = [
  { key: 'tl', label: 'Intervene', sub: 'Low performance · High risk', fill: '#fde8eb', border: '#f9a8b5', text: '#991b1b' },
  { key: 'tr', label: 'Monitor', sub: 'High performance · High risk', fill: '#fef3c7', border: '#fcd34d', text: '#92400e' },
  { key: 'bl', label: 'Develop', sub: 'Low performance · Low risk', fill: '#fff6e5', border: '#fbbf24', text: '#78350f' },
  { key: 'br', label: 'Stars', sub: 'High performance · Low risk', fill: '#e8faf0', border: '#6ee7b7', text: '#065f46' },
] as const;

const CHART_PAD = { top: 28, right: 16, bottom: 38, left: 44 };

function QuadrantChart({ data, selectedId, onSelect }: { data: QPoint[]; selectedId: string | null; onSelect: (id: string) => void }) {
  const [hover, setHover] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; d: QPoint } | null>(null);

  const xMin = 40, xMax = 100, xMid = 70;
  const yMin = 0, yMax = 80, yMid = 30;

  const toX = (v: number, w: number) => CHART_PAD.left + ((v - xMin) / (xMax - xMin)) * (w - CHART_PAD.left - CHART_PAD.right);
  const toY = (v: number, h: number) => CHART_PAD.top + ((yMax - v) / (yMax - yMin)) * (h - CHART_PAD.top - CHART_PAD.bottom);

  const w = 500, h = 340;
  const midPx = toX(xMid, w);
  const midPy = toY(yMid, h);
  const left = CHART_PAD.left;
  const top = CHART_PAD.top;
  const right = w - CHART_PAD.right;
  const bottom = h - CHART_PAD.bottom;

  const pointColor = (d: QPoint) =>
    d.urgency >= 75 ? '#be123c' : d.urgency >= 55 ? '#b45309' : d.urgency >= 35 ? '#d97706' : '#059669';
  const pointR = (d: QPoint) => Math.max(8, Math.min(d.z * 1.6, 20));

  return (
    <div className="relative select-none">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ maxHeight: 340 }}>
        {/* Quadrant backgrounds */}
        <rect x={left} y={top} width={midPx - left} height={midPy - top} fill={Q_DEFS[0].fill} rx={4} />
        <rect x={midPx} y={top} width={right - midPx} height={midPy - top} fill={Q_DEFS[1].fill} rx={4} />
        <rect x={left} y={midPy} width={midPx - left} height={bottom - midPy} fill={Q_DEFS[2].fill} rx={4} />
        <rect x={midPx} y={midPy} width={right - midPx} height={bottom - midPy} fill={Q_DEFS[3].fill} rx={4} />

        {/* Quadrant labels */}
        <text x={left + 8} y={top + 16} fontSize={11} fontWeight={700} fill={Q_DEFS[0].text} opacity={0.85}>{Q_DEFS[0].label}</text>
        <text x={left + 8} y={top + 28} fontSize={8} fill={Q_DEFS[0].text} opacity={0.55}>{Q_DEFS[0].sub}</text>
        <text x={right - 8} y={top + 16} fontSize={11} fontWeight={700} fill={Q_DEFS[1].text} opacity={0.85} textAnchor="end">{Q_DEFS[1].label}</text>
        <text x={right - 8} y={top + 28} fontSize={8} fill={Q_DEFS[1].text} opacity={0.55} textAnchor="end">{Q_DEFS[1].sub}</text>
        <text x={left + 8} y={bottom - 8} fontSize={11} fontWeight={700} fill={Q_DEFS[2].text} opacity={0.85}>{Q_DEFS[2].label}</text>
        <text x={left + 8} y={bottom - 20} fontSize={8} fill={Q_DEFS[2].text} opacity={0.55}>{Q_DEFS[2].sub}</text>
        <text x={right - 8} y={bottom - 8} fontSize={11} fontWeight={700} fill={Q_DEFS[3].text} opacity={0.85} textAnchor="end">{Q_DEFS[3].label}</text>
        <text x={right - 8} y={bottom - 20} fontSize={8} fill={Q_DEFS[3].text} opacity={0.55} textAnchor="end">{Q_DEFS[3].sub}</text>

        {/* Divider lines */}
        <line x1={midPx} y1={top} x2={midPx} y2={bottom} stroke="#a78bfa" strokeWidth={1.5} strokeDasharray="6 3" />
        <line x1={left} y1={midPy} x2={right} y2={midPy} stroke="#a78bfa" strokeWidth={1.5} strokeDasharray="6 3" />

        {/* Grid lines (subtle) */}
        {[50, 60, 80, 90].map(v => (
          <line key={`gx-${v}`} x1={toX(v, w)} y1={top} x2={toX(v, w)} y2={bottom} stroke="#e2e0ea" strokeWidth={0.5} />
        ))}
        {[10, 20, 40, 50, 60, 70].map(v => (
          <line key={`gy-${v}`} x1={left} y1={toY(v, h)} x2={right} y2={toY(v, h)} stroke="#e2e0ea" strokeWidth={0.5} />
        ))}

        {/* X axis ticks */}
        {[40, 50, 60, 70, 80, 90, 100].map(v => (
          <text key={`xt-${v}`} x={toX(v, w)} y={bottom + 14} textAnchor="middle" fontSize={9} fill="#9ca3b8">{v}</text>
        ))}
        {/* Y axis ticks */}
        {[0, 10, 20, 30, 40, 50, 60, 70, 80].map(v => (
          <text key={`yt-${v}`} x={left - 6} y={toY(v, h) + 3} textAnchor="end" fontSize={9} fill="#9ca3b8">{v}%</text>
        ))}

        {/* Axis labels */}
        <text x={(left + right) / 2} y={bottom + 32} textAnchor="middle" fontSize={10} fill="#6e7590" fontWeight={600}>
          Performance Score →
        </text>
        <text x={12} y={(top + bottom) / 2} textAnchor="middle" fontSize={10} fill="#6e7590" fontWeight={600}
          transform={`rotate(-90, 12, ${(top + bottom) / 2})`}>
          % At-Risk ↑
        </text>

        {/* Data points + name labels */}
        {data.map(d => {
          const cx = toX(d.x, w);
          const cy = toY(d.y, h);
          const r = pointR(d);
          const isActive = hover === d.id || selectedId === d.id;
          return (
            <g key={d.id} className="cursor-pointer"
              onMouseEnter={(e) => {
                setHover(d.id);
                const rect = (e.target as SVGElement).closest('svg')!.getBoundingClientRect();
                setTooltip({ x: (cx / w) * rect.width, y: (cy / h) * rect.height, d });
              }}
              onMouseLeave={() => { setHover(null); setTooltip(null); }}
              onClick={() => onSelect(d.id)}>
              <circle cx={cx} cy={cy} r={isActive ? r + 3 : r}
                fill={pointColor(d)} fillOpacity={isActive ? 0.95 : 0.8}
                stroke={isActive ? '#6b21d6' : '#fff'} strokeWidth={isActive ? 2.5 : 1.5}
                style={{ transition: 'all 0.15s ease' }} />
              <text x={cx} y={cy + 1} textAnchor="middle" fontSize={8} fontWeight={700} fill="#fff"
                style={{ pointerEvents: 'none' }}>
                {d.name.slice(0, 3)}
              </text>
              <text x={cx} y={cy - r - 4} textAnchor="middle" fontSize={9} fontWeight={600}
                fill={isActive ? '#6b21d6' : '#4a4a6a'} style={{ pointerEvents: 'none' }}>
                {d.name}
              </text>
            </g>
          );
        })}

        {/* Outer border */}
        <rect x={left} y={top} width={right - left} height={bottom - top} fill="none" stroke="#d0d6e1" strokeWidth={1} rx={4} />
      </svg>

      {/* Tooltip overlay */}
      {tooltip && (
        <div className="absolute z-10 pointer-events-none bg-surface-primary border border-line-subtle rounded-lg shadow-xl p-2.5 text-[10px] w-[180px]"
          style={{ left: tooltip.x + 12, top: tooltip.y - 10, transform: 'translateY(-50%)' }}>
          <p className="font-bold text-[12px] text-ink-primary">{tooltip.d.fullName}</p>
          <p className="text-ink-tertiary text-[9px] mb-1">{tooltip.d.territory}</p>
          <div className="space-y-0.5 text-ink-secondary">
            <p>Performance: <span className="font-semibold text-ink-primary">{tooltip.d.x}</span></p>
            <p>At-Risk: <span className="font-semibold text-ink-primary">{tooltip.d.y}%</span> ({tooltip.d.atRisk} brokers)</p>
            <p>Portfolio: <span className="font-semibold text-ink-primary">{tooltip.d.z} brokers</span></p>
          </div>
          <p className={`font-bold mt-1 ${urgencyLabel(tooltip.d.urgency).color}`}>
            {urgencyLabel(tooltip.d.urgency).text} Priority
          </p>
        </div>
      )}
    </div>
  );
}

export default function LeadershipView() {
  const nav = useNavigate();
  const [selBm, setSelBm] = useState<BM | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('urgency');
  const [sortAsc, setSortAsc] = useState(false);
  const [expandedBm, setExpandedBm] = useState<string | null>(null);

  const bmm = useMemo(() => bms.map(bm => {
    const p = brokers.filter(b => bm.brokerPortfolioIds.includes(b.id));
    const a = (fn: (b: Broker) => number) => p.length ? p.reduce((s, b) => s + fn(b), 0) / p.length : 0;
    const risk = p.filter(b => b.riskSignals.retentionRisk === 'high' || b.riskSignals.retentionRisk === 'critical').length;
    const segMix: Record<string, number> = {};
    SEGS.forEach(s => { segMix[s] = p.filter(b => b.segment === s).length; });

    const avgSales = +(a(b => b.kpis.avgNewSales.current).toFixed(1));
    const avgBook = Math.round(a(b => b.kpis.bookSize.current));
    const avgLapse = +(a(b => b.kpis.lapseRate.current).toFixed(1));
    const avgRapids = +(a(b => b.kpis.rapidsRate.current).toFixed(1));
    const avgCtms = +(a(b => b.kpis.ctmRate.current).toFixed(3));
    const avgGrievance = +(a(b => b.kpis.grievanceRate.current).toFixed(1));

    const salesGap = bm.benchmarks.avgNewSales > 0 ? (avgSales - bm.benchmarks.avgNewSales) / bm.benchmarks.avgNewSales * 100 : 0;
    const lapseGap = bm.benchmarks.lapseRate > 0 ? (avgLapse - bm.benchmarks.lapseRate) / bm.benchmarks.lapseRate * 100 : 0;
    const grievanceGap = bm.benchmarks.grievanceRate > 0 ? (avgGrievance - bm.benchmarks.grievanceRate) / bm.benchmarks.grievanceRate * 100 : 0;

    const riskPct = p.length ? Math.round(risk / p.length * 100) : 0;
    const urgency = Math.round(
      Math.max(0, 100 - bm.performanceScore) * 0.35 +
      riskPct * 0.25 +
      Math.max(0, lapseGap) * 0.8 +
      Math.max(0, -salesGap) * 0.4 +
      Math.max(0, grievanceGap) * 0.6
    );

    const declining = p.filter(b => b.journeyStage === 'declining').length;
    const ramping = p.filter(b => b.journeyStage === 'ramping' || b.journeyStage === 'onboarding').length;
    const staleContact = p.filter(b => {
      const d = new Date(b.lastContactDate);
      return (Date.now() - d.getTime()) > 30 * 86400000;
    }).length;

    const opportunities: string[] = [];
    const positiveTrend = p.filter(b => b.kpis.avgNewSales.trend.mom > 5);
    if (positiveTrend.length > 0) opportunities.push(`${positiveTrend.length} broker${positiveTrend.length > 1 ? 's' : ''} with upward sales momentum`);
    const nearPromotion = p.filter(b => {
      if (b.segment === 'A') return false;
      const nextSeg = b.segment === 'F' ? 'D' : b.segment === 'D' ? 'C' : b.segment === 'C' ? 'B' : 'A';
      const target = SEGMENT_CONFIG[nextSeg].benchmarks.avgNewSales;
      return b.kpis.avgNewSales.current >= target * 0.8;
    });
    if (nearPromotion.length > 0) opportunities.push(`${nearPromotion.length} broker${nearPromotion.length > 1 ? 's' : ''} near segment promotion`);
    if (ramping > 0) opportunities.push(`${ramping} ramping/onboarding — accelerate with coaching`);

    const lever = topLever(p);

    return {
      ...bm, brokerCnt: p.length, avgSales, avgBook, avgLapse, avgRapids, avgCtms, avgGrievance,
      atRisk: risk, portfolio: p, segMix, riskPct, urgency, declining, ramping, staleContact,
      salesGap, lapseGap, grievanceGap, opportunities, lever,
      flag: bm.performanceScore < 65 || risk > 3,
    };
  }), []);

  const sorted = useMemo(() => {
    const key: Record<SortKey, (b: typeof bmm[0]) => number> = {
      urgency: b => b.urgency,
      score: b => b.performanceScore,
      atRisk: b => b.atRisk,
      avgSales: b => b.avgSales,
      avgLapse: b => b.avgLapse,
      avgGrievance: b => b.avgGrievance,
    };
    return [...bmm].sort((a, b) => {
      const va = key[sortKey](a), vb = key[sortKey](b);
      return sortAsc ? va - vb : vb - va;
    });
  }, [bmm, sortKey, sortAsc]);

  const handleSort = useCallback((k: SortKey) => {
    if (k === sortKey) setSortAsc(!sortAsc);
    else { setSortKey(k); setSortAsc(false); }
  }, [sortKey, sortAsc]);

  const segStats = useMemo(() => {
    const total = brokers.length;
    const totalSales = brokers.reduce((s, b) => s + b.kpis.avgNewSales.current, 0);
    return SEGS.map(seg => {
      const cfg = SEGMENT_CONFIG[seg];
      const segBrokers = brokers.filter(b => b.segment === seg);
      const cnt = segBrokers.length;
      const brokerPct = Math.round(cnt / total * 100);
      const salesPct = totalSales > 0 ? Math.round(segBrokers.reduce((s, b) => s + b.kpis.avgNewSales.current, 0) / totalSales * 100) : 0;
      const agencyCount: Record<string, number> = {};
      segBrokers.forEach(b => { if (b.agencyAffiliation) agencyCount[b.agencyAffiliation] = (agencyCount[b.agencyAffiliation] || 0) + 1; });
      const topAgencies = Object.entries(agencyCount).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n]) => n);
      const agencies = topAgencies.length > 0 ? topAgencies : SEG_AGENCIES[seg];
      return { seg, color: cfg.color, bg: cfg.bg, bm: cfg.benchmarks, brokerPct, salesPct, agencies };
    });
  }, []);

  const matrixData = useMemo(() => bmm.map(b => ({
    name: b.name.split(' ')[0],
    fullName: b.name,
    x: b.performanceScore,
    y: b.riskPct,
    z: b.brokerCnt,
    urgency: b.urgency,
    id: b.id,
    territory: b.territory,
    atRisk: b.atRisk,
  })), [bmm]);

  const compData = bmm.map(b => ({ name: b.name.split(' ')[0], sales: b.avgSales, score: b.performanceScore, atRisk: b.atRisk }));

  const radar = selBm ? (() => {
    const b = bmm.find(x => x.id === selBm.id)!;
    return [
      { m: 'Sales', v: Math.min(b.avgSales / 80 * 100, 100), bm: 70 },
      { m: 'Retention', v: Math.max(100 - b.avgLapse * 6, 0), bm: 70 },
      { m: 'Book Growth', v: Math.min(b.avgBook / 800 * 100, 100), bm: 65 },
      { m: 'Grievance', v: Math.max(100 - b.avgGrievance * 30, 0), bm: 75 },
      { m: 'Portfolio Health', v: b.performanceScore, bm: 70 },
      { m: 'Risk Mgmt', v: Math.max(100 - b.atRisk * 15, 0), bm: 60 },
    ];
  })() : [];

  const SortHeader = ({ label, field, className = '' }: { label: string; field: SortKey; className?: string }) => (
    <button onClick={() => handleSort(field)}
      className={`inline-flex items-center gap-0.5 text-left hover:text-cvs-purple-300 transition-colors ${className}`}>
      {label}
      {sortKey === field
        ? (sortAsc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)
        : <ChevronDown className="w-3 h-3 opacity-30" />}
    </button>
  );

  return (
    <div className="p-5 space-y-5 max-w-[1440px] mx-auto">
      {/* ── Header ── */}
      <div>
        <h1 className="text-lg font-bold text-ink-primary">Leadership Visibility</h1>
        <p className="text-[12px] text-ink-tertiary mt-0.5">
          Evaluate, prioritize, and guide your broker managers — identify gaps, opportunities, and levers to pull.
        </p>
      </div>

      {/* ── Intervention Alert Banner (enhanced) ── */}
      {bmm.some(b => b.flag) && (
        <div className="bg-status-warning-bg border border-status-warning/20 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-status-warning" />
            <span className="text-[12px] font-bold text-status-warning">Intervention Needed — {bmm.filter(b => b.flag).length} BMs flagged</span>
          </div>
          <div className="space-y-2">
            {bmm.filter(b => b.flag).sort((a, b) => b.urgency - a.urgency).slice(0, 1).map(b => (
              <button key={b.id} onClick={() => { setSelBm(b); setExpandedBm(b.id); }}
                className="focus-ring w-full flex items-start gap-3 p-3 bg-surface-primary border border-status-warning/20 rounded-lg text-left hover:bg-status-warning-bg/30 transition-colors group">
                <div className="shrink-0 mt-0.5">
                  <span className={`inline-block text-[10px] font-bold px-1.5 py-0.5 rounded border ${urgencyLabel(b.urgency).bg} ${urgencyLabel(b.urgency).color}`}>
                    {urgencyLabel(b.urgency).text}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[12px] font-semibold text-ink-primary">{b.name}</span>
                  <span className="text-[11px] text-ink-tertiary ml-2">Score: {b.performanceScore} · {b.atRisk} at-risk · {b.territory}</span>
                  <p className="text-[11px] text-ink-secondary mt-0.5 flex items-center gap-1">
                    <Lightbulb className="w-3 h-3 text-amber-500 shrink-0" />
                    {b.lever}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-ink-placeholder group-hover:text-cvs-purple-600 shrink-0 mt-1 transition-colors" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── BM Priority Scorecard Table ── */}
      <div className="bg-surface-primary rounded-xl border border-line-subtle overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-line-subtle">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-cvs-purple-600" />
            <h3 className="text-[13px] font-bold text-ink-primary">BM Scorecard — Prioritized</h3>
          </div>
          <span className="text-[10px] text-ink-tertiary">{bmm.length} broker managers · sorted by {sortKey.replace('avg', 'avg ')}</span>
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
                <th className="text-center px-2 py-2.5 text-[10px] font-bold"><SortHeader label="Avg Lapse" field="avgLapse" /></th>
                <th className="text-center px-2 py-2.5 text-[10px] font-bold"><SortHeader label="Grievance" field="avgGrievance" /></th>
                <th className="text-center px-2 py-2.5 text-[10px] font-bold whitespace-nowrap">Segment Mix</th>
                <th className="text-left pl-3 pr-5 py-2.5 text-[10px] font-bold">Top Lever</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((b, i) => {
                const u = urgencyLabel(b.urgency);
                const isExpanded = expandedBm === b.id;
                return (
                  <><tr key={b.id}
                    onClick={() => { setSelBm(b); setExpandedBm(isExpanded ? null : b.id); }}
                    className={`cursor-pointer transition-colors border-b border-line-subtle/50
                      ${isExpanded ? 'bg-cvs-purple-50' : i % 2 === 0 ? 'bg-surface-primary hover:bg-cvs-purple-50/50' : 'bg-[#fafafe] hover:bg-cvs-purple-50/50'}`}>
                    <td className="pl-5 pr-3 py-3">
                      <div className="font-semibold text-[12px] text-ink-primary">{b.name}</div>
                      <div className="text-[9px] text-ink-tertiary">{b.territory} · {b.brokerCnt} brokers</div>
                    </td>
                    <td className="text-center px-2 py-3">
                      <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border ${u.bg} ${u.color}`}>{u.text}</span>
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
                      <span className="text-[9px] text-ink-tertiary ml-0.5">/ {b.brokerCnt}</span>
                    </td>
                    <td className="text-center px-2 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <span className="text-[13px] font-medium text-ink-primary">{b.avgSales}</span>
                        {b.salesGap < -10 ? <TrendingDown className="w-3 h-3 text-red-500" /> : b.salesGap > 10 ? <TrendingUp className="w-3 h-3 text-emerald-500" /> : null}
                      </div>
                      <div className="text-[8px] text-ink-tertiary">bm: {b.benchmarks.avgNewSales}</div>
                    </td>
                    <td className="text-center px-2 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <span className="text-[13px] font-medium text-ink-primary">{b.avgLapse}%</span>
                        {b.lapseGap > 15 ? <TrendingUp className="w-3 h-3 text-red-500" /> : b.lapseGap < -10 ? <TrendingDown className="w-3 h-3 text-emerald-500" /> : null}
                      </div>
                      <div className="text-[8px] text-ink-tertiary">bm: {b.benchmarks.lapseRate}%</div>
                    </td>
                    <td className="text-center px-2 py-3">
                      <span className={`text-[13px] font-medium ${b.avgGrievance > 2 ? 'text-red-600' : 'text-ink-primary'}`}>{b.avgGrievance}</span>
                      <div className="text-[8px] text-ink-tertiary">bm: {b.benchmarks.grievanceRate}</div>
                    </td>
                    <td className="px-2 py-3">
                      <div className="flex gap-0.5 items-center h-4">
                        {SEGS.map(seg => {
                          const cnt = b.segMix[seg] || 0;
                          if (!cnt) return null;
                          const w = Math.max(cnt / b.brokerCnt * 60, 6);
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
                    <td className="pl-3 pr-5 py-3 text-[10px] text-ink-secondary leading-snug max-w-[220px]">
                      <div className="flex items-start gap-1">
                        <Lightbulb className="w-3 h-3 text-amber-500 shrink-0 mt-0.5" />
                        <span>{b.lever}</span>
                      </div>
                    </td>
                  </tr>

                  {/* Expanded deep-dive row */}
                  {isExpanded && (
                    <tr key={`${b.id}-detail`} className="bg-cvs-purple-50/70">
                      <td colSpan={9} className="px-5 py-4">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                          {/* Col 1: KPI Gap Analysis */}
                          <div className="space-y-2">
                            <h4 className="text-[11px] font-bold text-ink-primary flex items-center gap-1.5">
                              <ShieldAlert className="w-3.5 h-3.5 text-cvs-purple-600" /> Performance Gaps
                            </h4>
                            {[
                              { label: 'Avg New Sales', actual: b.avgSales, bm: b.benchmarks.avgNewSales, lower: false },
                              { label: 'Book Size', actual: b.avgBook, bm: b.benchmarks.bookSize, lower: false },
                              { label: 'Lapse Rate', actual: b.avgLapse, bm: b.benchmarks.lapseRate, lower: true },
                              { label: 'Rapids Rate', actual: b.avgRapids, bm: b.benchmarks.rapidsRate, lower: true },
                              { label: 'Grievance', actual: b.avgGrievance, bm: b.benchmarks.grievanceRate, lower: true },
                            ].map(kpi => {
                              const g = gapBar(kpi.actual, kpi.bm, kpi.lower);
                              return (
                                <div key={kpi.label} className="flex items-center gap-2">
                                  <span className="text-[10px] text-ink-secondary w-[80px] shrink-0">{kpi.label}</span>
                                  <div className="flex-1 h-3 bg-gray-100 rounded-full relative overflow-hidden">
                                    <div className={`absolute top-0 h-full rounded-full ${g.isGood ? 'bg-emerald-400' : 'bg-red-400'}`}
                                      style={{ width: `${Math.max(g.absPct * 0.6, 4)}%`, left: g.isGood ? '50%' : `${50 - g.absPct * 0.6}%` }} />
                                    <div className="absolute top-0 left-1/2 w-px h-full bg-gray-400" />
                                  </div>
                                  <span className={`text-[9px] font-semibold w-[50px] text-right ${g.isGood ? 'text-emerald-600' : 'text-red-600'}`}>
                                    {g.pct > 0 ? '+' : ''}{g.pct}%
                                  </span>
                                </div>
                              );
                            })}
                            <p className="text-[9px] text-ink-placeholder mt-1">Center line = benchmark. Green = better, red = gap.</p>
                          </div>

                          {/* Col 2: Portfolio Composition */}
                          <div className="space-y-2">
                            <h4 className="text-[11px] font-bold text-ink-primary flex items-center gap-1.5">
                              <BarChart3 className="w-3.5 h-3.5 text-cvs-purple-600" /> Portfolio Composition
                            </h4>
                            {SEGS.map(seg => {
                              const cnt = b.segMix[seg] || 0;
                              const pct = b.brokerCnt ? Math.round(cnt / b.brokerCnt * 100) : 0;
                              return (
                                <div key={seg} className="flex items-center gap-2">
                                  <span className="text-[10px] font-bold w-[26px]" style={{ color: SEGMENT_CONFIG[seg].color }}>Seg {seg}</span>
                                  <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: SEGMENT_CONFIG[seg].color }} />
                                  </div>
                                  <span className="text-[10px] text-ink-secondary w-[40px] text-right">{cnt} ({pct}%)</span>
                                </div>
                              );
                            })}
                            <div className="flex gap-3 mt-2 text-[10px]">
                              <span className="text-ink-secondary"><span className="font-semibold text-red-600">{b.declining}</span> declining</span>
                              <span className="text-ink-secondary"><span className="font-semibold text-amber-600">{b.ramping}</span> ramping</span>
                              <span className="text-ink-secondary"><span className="font-semibold text-blue-600">{b.staleContact}</span> overdue contact</span>
                            </div>
                          </div>

                          {/* Col 3: Opportunities & Levers */}
                          <div className="space-y-3">
                            <div>
                              <h4 className="text-[11px] font-bold text-ink-primary flex items-center gap-1.5 mb-1.5">
                                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" /> Opportunities
                              </h4>
                              {b.opportunities.length > 0 ? b.opportunities.map((o, oi) => (
                                <div key={oi} className="flex items-start gap-1.5 mb-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 mt-1" />
                                  <span className="text-[10px] text-ink-secondary">{o}</span>
                                </div>
                              )) : (
                                <p className="text-[10px] text-ink-placeholder">No standout opportunities detected</p>
                              )}
                            </div>
                            <div>
                              <h4 className="text-[11px] font-bold text-ink-primary flex items-center gap-1.5 mb-1.5">
                                <Lightbulb className="w-3.5 h-3.5 text-amber-500" /> Recommended Actions
                              </h4>
                              {b.atRisk >= 2 && (
                                <div className="flex items-start gap-1.5 mb-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0 mt-1" />
                                  <span className="text-[10px] text-ink-secondary">Prioritize retention outreach for {b.atRisk} at-risk brokers</span>
                                </div>
                              )}
                              {b.staleContact >= 2 && (
                                <div className="flex items-start gap-1.5 mb-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-1" />
                                  <span className="text-[10px] text-ink-secondary">Schedule coaching for {b.staleContact} brokers with overdue contact</span>
                                </div>
                              )}
                              {b.salesGap < -15 && (
                                <div className="flex items-start gap-1.5 mb-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0 mt-1" />
                                  <span className="text-[10px] text-ink-secondary">Review lead allocation and conversion pipeline — sales {Math.abs(Math.round(b.salesGap))}% below benchmark</span>
                                </div>
                              )}
                              {b.declining >= 2 && (
                                <div className="flex items-start gap-1.5 mb-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-orange-400 shrink-0 mt-1" />
                                  <span className="text-[10px] text-ink-secondary">{b.declining} brokers in decline — assess for intervention or reallocation</span>
                                </div>
                              )}
                              {b.performanceScore >= 75 && b.atRisk < 2 && (
                                <div className="flex items-start gap-1.5 mb-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 mt-1" />
                                  <span className="text-[10px] text-ink-secondary">Strong performer — consider for best-practice sharing or mentorship role</span>
                                </div>
                              )}
                            </div>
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

      {/* ── Priority Matrix + BM Radar ── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* 4-Quadrant Priority Matrix */}
        <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
          <div className="flex items-center gap-2 mb-1">
            <Crosshair className="w-4 h-4 text-cvs-purple-600" />
            <h3 className="text-[13px] font-bold text-ink-primary">Priority Matrix</h3>
          </div>
          <p className="text-[10px] text-ink-tertiary mb-2">Performance score vs. portfolio risk — click a point to drill in</p>
          <QuadrantChart
            data={matrixData}
            selectedId={selBm?.id ?? null}
            onSelect={(id) => {
              const bm = bmm.find(b => b.id === id);
              if (bm) { setSelBm(bm); setExpandedBm(bm.id); }
            }}
          />
        </div>

        {/* Radar / placeholder */}
        <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
          {selBm ? (() => {
            const bm = bmm.find(x => x.id === selBm.id)!;
            return (<>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-cvs-purple-600" />
                  <h3 className="text-[13px] font-bold text-ink-primary">{selBm.name}</h3>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${urgencyLabel(bm.urgency).bg} ${urgencyLabel(bm.urgency).color}`}>
                    {urgencyLabel(bm.urgency).text}
                  </span>
                </div>
                <button onClick={() => { setSelBm(null); setExpandedBm(null); }} className="text-[10px] text-cvs-purple-600 hover:text-cvs-purple-800 font-semibold">Close</button>
              </div>
              <p className="text-[10px] text-ink-tertiary mb-3">{selBm.territory} · {bm.brokerCnt} brokers · Score: {selBm.performanceScore}</p>
              <ResponsiveContainer width="100%" height={220}>
                <RadarChart data={radar} margin={{ top: 4, right: 28, bottom: 4, left: 28 }}>
                  <PolarGrid stroke="#e8ecf2" />
                  <PolarAngleAxis dataKey="m" tick={{ fontSize: 9, fill: '#6e7590' }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 8, fill: '#9ca3b8' }} />
                  <Radar name="Performance" dataKey="v" stroke="#6b21d6" fill="#6b21d6" fillOpacity={0.25} />
                  <Radar name="Benchmark" dataKey="bm" stroke="#d0d6e1" fill="#d0d6e1" fillOpacity={0.08} strokeDasharray="4 4" />
                  <Tooltip contentStyle={{ fontSize: 10, borderRadius: 6 }} />
                </RadarChart>
              </ResponsiveContainer>
              <div className="mt-1 flex items-center justify-between text-[10px] text-ink-placeholder">
                <span>{bm.brokerCnt} brokers · {bm.atRisk} at-risk · {bm.staleContact} overdue contact</span>
                <button onClick={() => nav('/dashboard')} className="inline-flex items-center gap-1 text-cvs-purple-600 hover:text-cvs-purple-800 font-semibold"><Eye className="w-3 h-3" />View Portfolio</button>
              </div>
            </>);
          })() : (
            <div className="flex flex-col items-center justify-center h-full text-center py-12">
              <Users className="w-9 h-9 text-line-default mb-2" />
              <h3 className="text-[13px] font-semibold text-ink-secondary">Select a BM</h3>
              <p className="text-[10px] text-ink-placeholder mt-0.5 max-w-[200px]">Click a point on the matrix or a row in the table to see their performance radar.</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Segment Statistics ── */}
      <div className="bg-surface-primary rounded-xl border border-line-subtle overflow-hidden overflow-x-auto">
        <table className="w-full text-[11px] border-collapse" role="table" aria-label="Segment statistics">
          <thead>
            <tr>
              <th className="text-left align-bottom px-5 py-4 bg-surface-primary border-r border-line-subtle" style={{ minWidth: 250 }}>
                <h3 className="text-[15px] font-extrabold text-cvs-purple-700 leading-tight">Segment statistics,</h3>
                <h3 className="text-[15px] font-extrabold text-ink-primary leading-tight">AEP and LI 25</h3>
                <div className="flex items-center gap-3 mt-2.5 text-[9px] text-ink-secondary">
                  <span className="flex items-center gap-1"><span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#d4c4ff]" /> Broker Counts(%)</span>
                  <span className="flex items-center gap-1"><span className="inline-block w-2.5 h-2.5 rounded-sm bg-cvs-purple-600" /> Issued_sales(% New)</span>
                </div>
              </th>
              <th className="text-center px-3 py-3 text-[10px] font-bold text-white leading-tight whitespace-nowrap bg-cvs-purple-600">#<br/>brokers(in<br/>000s)</th>
              <th className="text-center px-3 py-3 text-[10px] font-bold text-white leading-tight whitespace-nowrap bg-cvs-purple-600">Avg MA<br/>New Sales</th>
              <th className="text-center px-3 py-3 text-[10px] font-bold text-white leading-tight whitespace-nowrap bg-cvs-purple-600">Avg. Book<br/>Size</th>
              <th className="text-center px-3 py-3 text-[10px] font-bold text-white leading-tight whitespace-nowrap bg-cvs-purple-600">Avg.<br/>Lapses</th>
              <th className="text-center px-3 py-3 text-[10px] font-bold text-white leading-tight whitespace-nowrap bg-cvs-purple-600">Avg.<br/>Rapids</th>
              <th className="text-center px-3 py-3 text-[10px] font-bold text-white leading-tight whitespace-nowrap bg-cvs-purple-600">Avg.<br/>CTMs</th>
              <th className="text-center px-3 py-3 text-[10px] font-bold text-white leading-tight whitespace-nowrap bg-cvs-purple-600">Avg<br/>Grievance<br/>rate</th>
              <th className="text-left px-3 py-3 text-[10px] font-bold text-white leading-tight whitespace-nowrap bg-cvs-purple-600">Agency<br/>Affiliation</th>
            </tr>
          </thead>
          <tbody>
            {segStats.map((s, i) => {
              const stripe = i % 2 === 0 ? 'bg-surface-primary' : 'bg-[#f3eef8]';
              return (
                <tr key={s.seg} className={stripe}>
                  <td className={`px-5 py-3 border-r border-line-subtle ${stripe}`}>
                    <div className="flex items-center gap-2.5">
                      <span className="text-[13px] font-bold text-ink-primary w-4 shrink-0">{s.seg}</span>
                      <div className="flex-1 flex flex-col gap-1">
                        <div className="flex items-center gap-1.5">
                          <div className="h-[10px] rounded-sm bg-[#d4c4ff]" style={{ width: `${Math.max(s.brokerPct * 2.2, 8)}px` }} />
                          <span className="text-[10px] text-ink-secondary font-medium">{s.brokerPct}%</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="h-[10px] rounded-sm bg-cvs-purple-600" style={{ width: `${Math.max(s.salesPct * 2.2, 8)}px` }} />
                          <span className="text-[10px] text-ink-secondary font-medium">{s.salesPct}%</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="text-center px-3 py-3 text-[14px] font-medium text-ink-primary">{s.bm.brokers}</td>
                  <td className="text-center px-3 py-3 text-[14px] font-medium text-ink-primary">{s.bm.avgNewSales}</td>
                  <td className="text-center px-3 py-3 text-[14px] font-medium text-ink-primary">{s.bm.bookSize}</td>
                  <td className="text-center px-3 py-3 text-[14px] font-medium text-ink-primary">{s.bm.lapses}%</td>
                  <td className="text-center px-3 py-3 text-[14px] font-medium text-ink-primary">{s.bm.rapids}%</td>
                  <td className="text-center px-3 py-3 text-[14px] font-medium text-ink-primary">{s.bm.ctms.toFixed(3)}%</td>
                  <td className="text-center px-3 py-3 text-[14px] font-medium text-ink-primary">{s.bm.grievance}</td>
                  <td className="px-3 py-3 text-[10px] text-ink-secondary leading-snug max-w-[200px]">
                    {s.agencies.join(', ')}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── BM Comparison Chart ── */}
      <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
        <h3 className="text-[12px] font-semibold text-ink-primary mb-3">BM Comparison</h3>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={compData} margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf2" />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#6e7590' }} />
            <YAxis tick={{ fontSize: 10, fill: '#9ca3b8' }} />
            <Tooltip contentStyle={{ fontSize: 10, borderRadius: 8, border: '1px solid #e8ecf2' }} />
            <Legend wrapperStyle={{ fontSize: 10 }} />
            <Bar dataKey="sales" name="Avg Sales" fill="#6b21d6" radius={[3, 3, 0, 0]} />
            <Bar dataKey="score" name="Perf Score" fill="#0d8a4a" radius={[3, 3, 0, 0]} />
            <Bar dataKey="atRisk" name="At Risk" fill="#c9233a" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
