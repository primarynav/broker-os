import { useState, useEffect, useCallback, useRef } from 'react';
import { X } from 'lucide-react';
import type { MbBroker, DrawerBrokerData } from '../data/myBrokersData';
import { DRAWER_DATA, gradeColor } from '../data/myBrokersData';

/* ─── Spider graph ─── */

const SPIDER_KEYS = ['goalAttainment','submissionQuality','quoteToBind','engagement','contactRecency','productionTrend'] as const;
const SPIDER_LABELS = ['Goal\nAttainment','Submission\nQuality','Quote-to-\nBind Rate','Engagement\nScore','Contact\nRecency','Production\nTrend'];

function SpiderGraph({ data, activeLevers }: { data: DrawerBrokerData; activeLevers: Set<number> }) {
  const cx = 180, cy = 155, r = 105;
  const n = 6;
  const step = (Math.PI * 2) / n;
  const startAngle = -Math.PI / 2;

  const pt = (axis: number, val: number): [number, number] => {
    const a = startAngle + axis * step;
    const d = (val / 100) * r;
    return [cx + d * Math.cos(a), cy + d * Math.sin(a)];
  };

  const poly = (vals: Record<string, number>) =>
    SPIDER_KEYS.map((k, i) => pt(i, vals[k]).join(',')).join(' ');

  const recommended: Record<string, number> = { ...data.spider };
  activeLevers.forEach(li => {
    const lever = data.levers[li];
    if (lever?.axes) Object.entries(lever.axes).forEach(([k, v]) => { recommended[k] = Math.max(recommended[k], v); });
  });
  const hasLevers = activeLevers.size > 0;
  const recoDiffers = hasLevers && SPIDER_KEYS.some(k => recommended[k] !== data.spider[k]);

  const labelOffsets = [
    { dx: 0, dy: -12 }, { dx: 12, dy: -4 }, { dx: 12, dy: 8 },
    { dx: 0, dy: 16 }, { dx: -12, dy: 8 }, { dx: -12, dy: -4 },
  ];

  return (
    <div>
      <div className="flex justify-center gap-4 mb-1 text-[10px] flex-wrap">
        <span className="flex items-center gap-1"><span className="w-3 h-[3px] rounded-sm" style={{ background: '#c9233a' }} /> Current</span>
        <span className="flex items-center gap-1"><span className="w-3 h-[3px] rounded-sm border-t-2 border-dashed" style={{ borderColor: '#94a3b8' }} /> Peer Benchmark</span>
        {recoDiffers && <span className="flex items-center gap-1"><span className="w-3 h-[3px] rounded-sm border-t-2 border-dashed" style={{ borderColor: '#0d8a4a' }} /> Recommended</span>}
      </div>
      <div className="flex justify-center">
        <svg width="360" height="310" viewBox="0 0 360 310">
          {/* Rings */}
          {[1,2,3,4,5].map(ring => {
            const rv = (ring / 5) * r;
            const pts = Array.from({ length: n }, (_, i) => {
              const a = startAngle + i * step;
              return `${cx + rv * Math.cos(a)},${cy + rv * Math.sin(a)}`;
            }).join(' ');
            return <polygon key={ring} points={pts} fill={ring % 2 === 0 ? 'rgba(0,0,0,.015)' : 'none'} stroke="#dde1e8" strokeWidth=".75" />;
          })}
          {/* Axes + labels */}
          {SPIDER_KEYS.map((k, i) => {
            const [ex, ey] = pt(i, 100);
            const [lx, ly] = pt(i, 125);
            const off = labelOffsets[i];
            const anchor = i === 0 || i === 3 ? 'middle' : i < 3 ? 'start' : 'end';
            const lines = SPIDER_LABELS[i].split('\n');
            return (
              <g key={k}>
                <line x1={cx} y1={cy} x2={ex} y2={ey} stroke="#dde1e8" strokeWidth=".75" />
                <text x={lx + off.dx} y={ly + off.dy} textAnchor={anchor} fontSize="10" fontWeight="600" fill="#5a6577">
                  {lines.map((line, li) => (
                    <tspan key={li} x={lx + off.dx} dy={li === 0 ? 0 : 12}>{line}</tspan>
                  ))}
                </text>
                <text x={lx + off.dx} y={ly + off.dy + lines.length * 12 + 1} textAnchor={anchor} fontSize="9" fill="#94a3b8">
                  {data.spider[k]}/100
                </text>
              </g>
            );
          })}
          {/* Peer benchmark */}
          <polygon points={poly(data.peerBenchmark)} fill="rgba(148,163,184,.06)" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="6,4" />
          {/* Recommended (if levers active) */}
          {recoDiffers && <polygon points={poly(recommended)} fill="rgba(13,138,74,.10)" stroke="#0d8a4a" strokeWidth="2" strokeDasharray="6,3" />}
          {/* Current */}
          <polygon points={poly(data.spider)} fill="rgba(201,35,58,.12)" stroke="#c9233a" strokeWidth="2.5" />
          {/* Dots */}
          {SPIDER_KEYS.map((k, i) => {
            const [px, py] = pt(i, data.spider[k]);
            return (
              <g key={`dot-${k}`}>
                <circle cx={px} cy={py} r={3.5} fill="#c9233a" stroke="#fff" strokeWidth="1.5" />
                {recoDiffers && recommended[k] > data.spider[k] && (() => {
                  const [rx, ry] = pt(i, recommended[k]);
                  return <circle cx={rx} cy={ry} r={3} fill="#0d8a4a" stroke="#fff" strokeWidth="1.5" />;
                })()}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

/* ─── Main drawer ─── */

interface BrokerDrawerProps {
  broker: MbBroker | null;
  open: boolean;
  onClose: () => void;
}

export default function BrokerDrawer({ broker, open, onClose }: BrokerDrawerProps) {
  const [activeLevers, setActiveLevers] = useState<Set<number>>(new Set());
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveLevers(new Set());
  }, [broker?.name]);

  const handleKey = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
  }, [onClose]);

  useEffect(() => {
    if (open) document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, handleKey]);

  if (!broker) return null;

  const dd = DRAWER_DATA[broker.name];
  const volLapseRate = (broker.bop + broker.issued) > 0 ? (broker.volLapses / (broker.bop + broker.issued) * 100).toFixed(1) : '0.0';
  const rapidLapseRate = (broker.bop + broker.issued) > 0 ? (broker.rapidLapses / (broker.bop + broker.issued) * 100).toFixed(1) : '0.0';
  const retPct = broker.bob > 0 ? Math.round(broker.retention / broker.bob * 100) : 0;
  const prodPct = broker.bob > 0 ? Math.round(broker.newSales / broker.bob * 100) : 0;
  const focusLabel = retPct >= 75 ? 'Retention' : retPct <= 35 ? 'Production' : 'Mix';

  const toggleLever = (idx: number) => {
    setActiveLevers(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx); else next.add(idx);
      return next;
    });
  };

  const projectedScore = dd ? dd.gradeScore + Array.from(activeLevers).reduce((s, i) => s + (dd.levers[i]?.impact ?? 0), 0) : 0;
  const projectedGrade = projectedScore >= 80 ? 'A' : projectedScore >= 65 ? 'B' : projectedScore >= 50 ? 'C' : projectedScore >= 35 ? 'D' : 'F';
  const showProjected = dd && activeLevers.size > 0 && projectedGrade !== dd.grade;

  return (
    <>
      {/* Overlay */}
      <div
        ref={overlayRef}
        className={`fixed inset-0 bg-black/30 z-[200] transition-opacity ${open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />
      {/* Drawer */}
      <div className={`fixed top-0 bottom-0 w-[500px] max-w-[90vw] bg-surface-primary z-[201] shadow-lg transition-[right] duration-300 flex flex-col overflow-y-auto ${open ? 'right-0' : '-right-[520px]'}`}>
        {/* Header */}
        <div className="flex items-start justify-between px-5 pt-5 pb-4 border-b border-line-subtle shrink-0">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center text-white text-[18px] font-extrabold shrink-0 transition-shadow"
              style={{ background: gradeColor(showProjected ? projectedGrade : broker.grade), boxShadow: showProjected ? '0 0 0 3px rgba(107,33,214,.3)' : 'none' }}
            >
              {showProjected ? projectedGrade : broker.grade}
            </div>
            <div>
              <div className="text-[16px] font-bold text-ink-primary">{broker.name}</div>
              <div className="text-[12px] text-ink-tertiary">{broker.agency}</div>
            </div>
          </div>
          <button onClick={onClose} className="focus-ring w-7 h-7 rounded-md border border-line-default flex items-center justify-center text-ink-tertiary hover:bg-surface-hover shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Meta pills */}
        <div className="flex flex-wrap gap-1.5 px-5 pt-3 pb-2">
          <Pill label={broker.tier} bg="#edf0f7" color="#1a2340" />
          <Pill label={broker.stage} bg="#f3e8ff" color="#7c3aed" />
          <RiskPill risk={broker.risk} />
          <NormPill v={broker.perfVsNorm} />
        </div>

        {/* Body */}
        <div className="px-5 pb-6 flex-1">
          {dd ? (
            <>
              {/* Evidence Trail */}
              <Section title="Evidence Trail">
                <p className="text-[12px] text-ink-secondary leading-relaxed">{dd.evidence}</p>
              </Section>

              {/* Upgrade Path */}
              <Section title="Upgrade Path">
                <p className="text-[12px] text-ink-secondary leading-relaxed">{dd.upgrade}</p>
              </Section>

              {/* Focus & Quality */}
              <Section title="Broker Focus & Quality">
                <div className="flex gap-3 flex-wrap">
                  <div className="flex-1 min-w-[180px] bg-surface-secondary rounded-lg p-3">
                    <div className="text-[10px] uppercase tracking-wider font-semibold text-ink-placeholder mb-1.5">Focus</div>
                    <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${focusLabel === 'Retention' ? 'bg-blue-100 text-blue-700' : focusLabel === 'Production' ? 'bg-pink-100 text-pink-700' : 'bg-purple-100 text-purple-700'}`}>
                      {focusLabel}
                    </span>
                    <div className="text-[11px] text-ink-tertiary mt-1.5">Retention: {retPct}% · New Production: {prodPct}%</div>
                    <div className="mt-1 h-1.5 rounded-full bg-surface-tertiary flex overflow-hidden">
                      <div style={{ width: `${retPct}%`, background: '#2563eb' }} className="rounded-l-full" />
                      <div style={{ width: `${prodPct}%`, background: '#db2777' }} className="rounded-r-full" />
                    </div>
                    <div className="flex justify-between text-[9px] text-ink-placeholder mt-0.5"><span>Retention</span><span>Production</span></div>
                  </div>
                  <div className="flex-1 min-w-[180px] bg-surface-secondary rounded-lg p-3">
                    <div className="text-[10px] uppercase tracking-wider font-semibold text-ink-placeholder mb-1.5">Quality Metrics</div>
                    <table className="w-full text-[11px]">
                      <tbody>
                        <MetricRow label="Vol. Lapses" value={String(broker.volLapses)} />
                        <MetricRow label="Vol. Lapse Rate" value={`${volLapseRate}%`} warn={parseFloat(volLapseRate) >= 6} />
                        <MetricRow label="Rapid Lapses" value={String(broker.rapidLapses)} />
                        <MetricRow label="Rapid Lapse Rate" value={`${rapidLapseRate}%`} warn={parseFloat(rapidLapseRate) >= 3} />
                      </tbody>
                    </table>
                  </div>
                </div>
              </Section>

              {/* Performance Profile */}
              <Section title="Performance Profile">
                <SpiderGraph data={dd} activeLevers={activeLevers} />
              </Section>

              {/* Improvement Levers */}
              <Section title="Improvement Levers">
                <div className="space-y-2">
                  {dd.levers.map((lev, i) => (
                    <div
                      key={i}
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${activeLevers.has(i) ? 'border-cvs-purple-400 bg-cvs-purple-50' : 'border-line-subtle bg-surface-secondary hover:border-line-default'}`}
                      onClick={() => toggleLever(i)}
                    >
                      <div className={`w-9 h-5 rounded-full relative shrink-0 transition-colors ${activeLevers.has(i) ? 'bg-cvs-purple-600' : 'bg-line-default'}`}>
                        <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-[left] ${activeLevers.has(i) ? 'left-[18px]' : 'left-0.5'}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[12px] font-semibold text-ink-primary">{lev.name}</div>
                        <span className={`inline-block mt-0.5 px-1.5 py-[1px] rounded text-[9px] font-bold uppercase ${lev.effort === 'Low' ? 'bg-status-success-bg text-status-success' : lev.effort === 'Medium' ? 'bg-status-warning-bg text-status-warning' : 'bg-status-danger-bg text-status-danger'}`}>
                          {lev.effort}
                        </span>
                      </div>
                      <div className="text-[14px] font-bold text-status-success shrink-0">+{lev.impact} pts</div>
                    </div>
                  ))}
                </div>
              </Section>

              {/* Product Mix */}
              <Section title="Product Mix">
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="text-[10px] font-bold uppercase tracking-wider text-ink-placeholder">
                      <th className="text-left pb-1.5">Product</th>
                      <th className="text-left pb-1.5">Submitted</th>
                      <th className="text-left pb-1.5">Issued</th>
                      <th className="text-left pb-1.5">% of Total</th>
                      <th className="text-left pb-1.5">vs Peer Avg</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dd.products.map(p => (
                      <tr key={p.name} className="border-t border-line-subtle/60">
                        <td className="py-1.5 font-semibold">{p.name}</td>
                        <td className="py-1.5">{p.submitted}</td>
                        <td className="py-1.5">{p.issued}</td>
                        <td className="py-1.5">{p.pct}</td>
                        <td className="py-1.5">
                          <span className={`inline-block px-1.5 py-[1px] rounded text-[10px] font-semibold ${p.vs === 'Above' ? 'bg-status-success-bg text-status-success' : p.vs === 'Below' ? 'bg-status-danger-bg text-status-danger' : 'bg-surface-tertiary text-ink-secondary'}`}>
                            {p.vs}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Section>

              {/* Interaction History */}
              <Section title="Interaction History">
                <div className="space-y-0">
                  {dd.history.map((h, i) => (
                    <div key={i} className="flex gap-3 pb-4">
                      <div className="flex flex-col items-center shrink-0 w-4">
                        <div className={`w-2.5 h-2.5 rounded-full shrink-0 mt-1 ${h.sentiment === 'Positive' ? 'bg-status-success' : 'bg-ink-placeholder'}`} />
                        {i < dd.history.length - 1 && <div className="w-0.5 flex-1 bg-line-subtle mt-1" />}
                      </div>
                      <div>
                        <div className="text-[11px] font-semibold text-ink-primary">{h.daysAgo} days ago — {h.type}</div>
                        <div className="text-[10px] text-ink-tertiary mt-0.5">{h.duration} · {h.initiator} · {h.sentiment}</div>
                        <div className="text-[12px] text-ink-secondary mt-1 leading-relaxed">{h.note}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </Section>

              {/* What Has Worked */}
              <Section title="What Has Worked">
                <div className="bg-status-success-bg border border-status-success/15 rounded-lg p-3 text-[12px] leading-relaxed text-emerald-800">
                  {dd.worked}
                </div>
              </Section>
            </>
          ) : (
            /* Generic drawer for brokers without full data */
            <>
              <Section title="Broker Summary">
                <p className="text-[12px] text-ink-secondary leading-relaxed">
                  Current grade: {broker.grade}, Tier: {broker.tier}, Stage: {broker.stage}, Risk: {broker.risk}.
                </p>
                <table className="w-full text-[12px] mt-3">
                  <thead><tr className="text-[10px] font-bold uppercase tracking-wider text-ink-placeholder"><th className="text-left pb-1.5">Metric</th><th className="text-right pb-1.5">Value</th></tr></thead>
                  <tbody>
                    <MetricRow label="Submitted Sales" value={String(broker.submitted)} />
                    <MetricRow label="Issued Sales" value={String(broker.issued)} />
                    <MetricRow label="Target" value={String(broker.target)} />
                    <MetricRow label="Issued / Target" value={`${Math.round(broker.issued / broker.target * 100)}%`} />
                    <MetricRow label="Book of Business" value={`${broker.bob.toLocaleString()} clients`} />
                    <MetricRow label="BoB YoY Growth" value={`${broker.bobYoy > 0 ? '+' : ''}${broker.bobYoy}%`} />
                    <MetricRow label="Last Contact" value={`${broker.lastContact} days ago`} />
                    <MetricRow label="Data Confidence" value={broker.confidence} />
                  </tbody>
                </table>
              </Section>

              <Section title="Broker Focus & Quality">
                <div className="flex gap-3 flex-wrap">
                  <div className="flex-1 min-w-[180px] bg-surface-secondary rounded-lg p-3">
                    <div className="text-[10px] uppercase tracking-wider font-semibold text-ink-placeholder mb-1.5">Focus</div>
                    <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${focusLabel === 'Retention' ? 'bg-blue-100 text-blue-700' : focusLabel === 'Production' ? 'bg-pink-100 text-pink-700' : 'bg-purple-100 text-purple-700'}`}>
                      {focusLabel}
                    </span>
                    <div className="text-[11px] text-ink-tertiary mt-1.5">Retention: {retPct}% · New Production: {prodPct}%</div>
                  </div>
                  <div className="flex-1 min-w-[180px] bg-surface-secondary rounded-lg p-3">
                    <div className="text-[10px] uppercase tracking-wider font-semibold text-ink-placeholder mb-1.5">Quality Metrics</div>
                    <table className="w-full text-[11px]">
                      <tbody>
                        <MetricRow label="Vol. Lapses" value={String(broker.volLapses)} />
                        <MetricRow label="Vol. Lapse Rate" value={`${volLapseRate}%`} warn={parseFloat(volLapseRate) >= 6} />
                        <MetricRow label="Rapid Lapses" value={String(broker.rapidLapses)} />
                        <MetricRow label="Rapid Lapse Rate" value={`${rapidLapseRate}%`} warn={parseFloat(rapidLapseRate) >= 3} />
                      </tbody>
                    </table>
                  </div>
                </div>
              </Section>

              <div className="text-center py-10 text-[12px] text-ink-tertiary">
                Full broker profile with spider graph, levers, and interaction history available for priority brokers.
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

/* ─── Small helpers ─── */

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="py-4 border-b border-line-subtle last:border-b-0">
      <div className="text-[11px] font-bold uppercase tracking-wider text-cvs-purple-600 mb-2.5">{title}</div>
      {children}
    </div>
  );
}

function Pill({ label, bg, color }: { label: string; bg: string; color: string }) {
  return <span className="inline-block px-2 py-[2px] rounded-full text-[10px] font-semibold" style={{ background: bg, color }}>{label}</span>;
}

function RiskPill({ risk }: { risk: string }) {
  const cfg = risk === 'Urgent' ? { bg: '#fde8eb', color: '#c9233a' } : risk === 'Watch' ? { bg: '#fff6e5', color: '#c27800' } : { bg: '#e8faf0', color: '#0d8a4a' };
  return <Pill label={risk} {...cfg} />;
}

function NormPill({ v }: { v: string }) {
  const cfg = v === 'Above' ? { bg: '#e8faf0', color: '#0d8a4a' } : v === 'Below' ? { bg: '#fde8eb', color: '#c9233a' } : { bg: '#edf0f7', color: '#1a2340' };
  return <span className="inline-block px-2 py-[1px] rounded text-[10px] font-semibold" style={{ background: cfg.bg, color: cfg.color }}>{v}</span>;
}

function MetricRow({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <tr className="border-t border-line-subtle/60">
      <td className="py-1 text-ink-secondary">{label}</td>
      <td className={`py-1 text-right font-semibold ${warn ? 'text-status-danger' : ''}`}>{value}</td>
    </tr>
  );
}
