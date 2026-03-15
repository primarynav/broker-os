import { useState, useMemo, useRef } from 'react';
import {
  MB_BROKERS, MARKETS, STAGES, RISKS,
  PERF_OVERVIEW, HEALTH_TREND, AEP_WEEKLY, AEP_YEARLY, AEP_PRODUCT_MIX,
  MARKET_PERF, TIER_PERF, STAGE_PERF,
  TARGET_DATA, BROKER_ATTAINMENT, AT_RISK_BROKERS,
  AEP_TREND_GEO, AEP_TREND_TIER, AEP_TREND_STAGE,
  gradeColor, attainmentColor, yoyClass,
  type MbBroker,
} from '../data/myBrokersData';
import BrokerDrawer from '../components/BrokerDrawer';

/* ═══ Sub-tab types ═══ */

type SubTab = 'brokers' | 'overview' | 'target' | 'trends';
const SUB_TABS: { key: SubTab; label: string }[] = [
  { key: 'brokers', label: 'Brokers' },
  { key: 'overview', label: 'Overview' },
  { key: 'target', label: 'Target Attainment' },
  { key: 'trends', label: 'Historical Trends' },
];

/* ═══ Shared helpers ═══ */

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`bg-surface-primary rounded-xl border border-line-subtle ${className}`}>{children}</div>;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-[14px] font-bold text-ink-primary mt-5 mb-2.5">{children}</h3>;
}

function TH({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <th className={`text-left pb-2 pr-3 text-[10px] font-bold uppercase tracking-wider text-ink-placeholder whitespace-nowrap ${className}`}>{children}</th>;
}

function TD({ children, className = '', style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return <td className={`py-2 pr-3 text-[12px] border-t border-line-subtle/60 whitespace-nowrap ${className}`} style={style}>{children}</td>;
}

function NormBadge({ v }: { v: string }) {
  const cfg = v === 'Above' ? 'bg-status-success-bg text-status-success' : v === 'Below' ? 'bg-status-danger-bg text-status-danger' : 'bg-surface-tertiary text-ink-secondary';
  return <span className={`inline-block px-1.5 py-[1px] rounded text-[10px] font-semibold ${cfg}`}>{v}</span>;
}

function RiskPill({ risk }: { risk: string }) {
  const cfg = risk === 'Urgent' ? 'bg-status-danger-bg text-status-danger' : risk === 'Watch' ? 'bg-status-warning-bg text-status-warning' : 'bg-status-success-bg text-status-success';
  return <span className={`inline-block px-2 py-[2px] rounded-full text-[10px] font-semibold ${cfg}`}>{risk}</span>;
}

function StatusBadge({ s }: { s: string }) {
  const cfg = s === 'On Track' ? 'bg-status-success-bg text-status-success' : s === 'At Risk' ? 'bg-status-warning-bg text-status-warning' : 'bg-status-danger-bg text-status-danger';
  return <span className={`inline-block px-2 py-[2px] rounded-md text-[10px] font-semibold ${cfg}`}>{s}</span>;
}

function ConfidenceBadge({ c }: { c: string }) {
  const cfg = c === 'High' ? 'bg-status-success-bg text-status-success' : c === 'Medium' ? 'bg-status-warning-bg text-status-warning' : 'bg-status-danger-bg text-status-danger';
  return <span className={`inline-block px-1.5 py-[1px] rounded text-[10px] font-semibold ${cfg}`}>{c}</span>;
}

function FocusBadge({ b }: { b: MbBroker }) {
  if (b.bob === 0) return <span className="inline-block px-1.5 py-[1px] rounded text-[10px] font-semibold bg-purple-100 text-purple-700">N/A</span>;
  const retPct = b.retention / b.bob * 100;
  if (retPct >= 75) return <span className="inline-block px-1.5 py-[1px] rounded text-[10px] font-semibold bg-blue-100 text-blue-700">Retention</span>;
  if (retPct <= 35) return <span className="inline-block px-1.5 py-[1px] rounded text-[10px] font-semibold bg-pink-100 text-pink-700">Production</span>;
  return <span className="inline-block px-1.5 py-[1px] rounded text-[10px] font-semibold bg-purple-100 text-purple-700">Mix</span>;
}

function MetricCard({ label, value, sub, valueColor }: { label: string; value: string; sub: string; valueColor?: string }) {
  return (
    <Card className="flex-1 min-w-[150px] p-3.5">
      <div className="text-[10px] uppercase tracking-wider font-semibold text-ink-placeholder mb-1">{label}</div>
      <div className="text-[22px] font-extrabold" style={valueColor ? { color: valueColor } : undefined}>{value}</div>
      <div className="text-[11px] text-ink-tertiary mt-0.5">{sub}</div>
    </Card>
  );
}

/* ═══ Sub-Tab: Brokers ═══ */

function BrokersTab({ onOpenDrawer }: { onOpenDrawer: (b: MbBroker) => void }) {
  const [market, setMarket] = useState('All Markets');
  const [stage, setStage] = useState('All Stages');
  const [risk, setRisk] = useState('All Risk Levels');
  const [showAll, setShowAll] = useState(false);

  const filtered = useMemo(() => {
    let list = MB_BROKERS;
    if (market !== 'All Markets') list = list.filter(b => b.market === market);
    if (stage !== 'All Stages') list = list.filter(b => b.stage === stage);
    if (risk !== 'All Risk Levels') list = list.filter(b => b.risk === risk);
    if (!showAll) list = list.filter(b => b.hasSignal);
    return list;
  }, [market, stage, risk, showAll]);

  const summaryStats = useMemo(() => {
    const signals = filtered.filter(b => b.hasSignal).length;
    const urgent = filtered.filter(b => b.risk === 'Urgent').length;
    return [
      { val: showAll ? '1,247' : String(filtered.length), label: 'Total Brokers' },
      { val: signals > 0 ? String(signals) : '47', label: 'Active Signals' },
      { val: urgent > 0 ? String(urgent) : '12', label: 'Urgent Risk' },
      { val: '71%', label: 'Coverage Rate' },
    ];
  }, [filtered, showAll]);

  function FilterBar({ label, options, active, onChange }: { label: string; options: string[]; active: string; onChange: (v: string) => void }) {
    return (
      <div className="flex flex-wrap items-center gap-1 mb-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-ink-placeholder mr-1">{label}:</span>
        {options.map(o => (
          <button
            key={o}
            onClick={() => onChange(o)}
            className={`focus-ring px-3 py-1 rounded-md border text-[11px] font-medium transition-colors ${o === active ? 'bg-cvs-purple-600 text-white border-cvs-purple-600' : 'bg-surface-primary text-ink-secondary border-line-subtle hover:border-cvs-purple-400'}`}
          >
            {o}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div>
      <FilterBar label="Market" options={MARKETS} active={market} onChange={setMarket} />
      <FilterBar label="Stage" options={STAGES} active={stage} onChange={setStage} />
      <FilterBar label="Risk" options={RISKS} active={risk} onChange={setRisk} />

      {/* Summary stats */}
      <div className="flex flex-wrap gap-3 mb-4 mt-1">
        {summaryStats.map(s => (
          <Card key={s.label} className="flex-1 min-w-[120px] p-3 text-center">
            <div className="text-[22px] font-extrabold text-ink-primary">{s.val}</div>
            <div className="text-[10px] text-ink-tertiary mt-0.5">{s.label}</div>
          </Card>
        ))}
      </div>

      {/* Toggle */}
      <div className="flex items-center gap-2 mb-3">
        {[{ label: 'Active Signals', val: false }, { label: 'All Brokers', val: true }].map(t => (
          <button
            key={t.label}
            onClick={() => setShowAll(t.val)}
            className={`focus-ring px-3 py-1 rounded-md border text-[11px] font-medium transition-colors ${showAll === t.val ? 'bg-ink-primary text-white border-ink-primary' : 'bg-surface-primary text-ink-secondary border-line-subtle'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[1800px] text-[12px]">
          <thead>
            <tr>
              {['Broker / Agency','Market','Grade','Tier','Stage','Risk','Perf. vs Norm','Submitted','Issued','Target','Issued / Target','BoB (Clients)','BoB YoY Growth','Focus','Vol. Lapses','Vol. Lapse Rate','Rapid Lapses','Rapid Lapse Rate','Last Contact','Confidence'].map(h => (
                <TH key={h}>{h}</TH>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map(b => {
              const ratio = Math.round(b.issued / b.target * 100);
              const vlr = (b.bop + b.issued) > 0 ? (b.volLapses / (b.bop + b.issued) * 100).toFixed(1) : '0.0';
              const rlr = (b.bop + b.issued) > 0 ? (b.rapidLapses / (b.bop + b.issued) * 100).toFixed(1) : '0.0';
              return (
                <tr key={b.name} className="cursor-pointer hover:bg-surface-hover transition-colors" onClick={() => onOpenDrawer(b)}>
                  <TD><span className="font-semibold text-ink-primary">{b.name}</span><br /><span className="text-[10px] text-ink-tertiary">{b.agency}</span></TD>
                  <TD>{b.market}</TD>
                  <TD>
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-md text-white text-[11px] font-extrabold" style={{ background: gradeColor(b.grade) }}>{b.grade}</span>
                  </TD>
                  <TD>{b.tier}</TD>
                  <TD>{b.stage}</TD>
                  <TD><RiskPill risk={b.risk} /></TD>
                  <TD><NormBadge v={b.perfVsNorm} /></TD>
                  <TD>{b.submitted}</TD>
                  <TD>{b.issued}</TD>
                  <TD>{b.target}</TD>
                  <TD>
                    <div className="flex items-center gap-1.5">
                      <div className="w-14 h-1.5 bg-surface-tertiary rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${Math.min(ratio, 100)}%`, background: attainmentColor(ratio) }} />
                      </div>
                      <span className="font-semibold" style={{ color: attainmentColor(ratio) }}>{ratio}%</span>
                    </div>
                  </TD>
                  <TD className="font-semibold">{b.bob.toLocaleString()}</TD>
                  <TD className="font-semibold" style={{ color: b.bobYoy > 0 ? '#0d8a4a' : b.bobYoy < 0 ? '#c9233a' : undefined }}>{b.bobYoy > 0 ? '+' : ''}{b.bobYoy}%</TD>
                  <TD><FocusBadge b={b} /></TD>
                  <TD>{b.volLapses}</TD>
                  <TD className={parseFloat(vlr) >= 6 ? 'text-status-danger font-semibold' : ''}>{vlr}%</TD>
                  <TD>{b.rapidLapses}</TD>
                  <TD className={parseFloat(rlr) >= 3 ? 'text-status-danger font-semibold' : ''}>{rlr}%</TD>
                  <TD style={{ color: b.lastContact > 14 ? '#c9233a' : b.lastContact > 10 ? '#c27800' : undefined, fontWeight: b.lastContact > 14 ? 600 : undefined }}>{b.lastContact}d ago</TD>
                  <TD><ConfidenceBadge c={b.confidence} /></TD>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

/* ═══ Sub-Tab: Overview ═══ */

function OverviewTab() {
  const d = PERF_OVERVIEW;
  const attColor = attainmentColor(d.attPct);
  const goalColor = attainmentColor(d.issuedToGoalRate);

  return (
    <div>
      {/* Metrics */}
      <div className="flex flex-wrap gap-3 mb-5">
        <MetricCard label="Issued Sales to Date (AEP 26)" value={`${d.issuedToDate} / ${d.target}`} sub={`${d.attPct}% attainment`} valueColor={attColor} />
        <MetricCard label="Submitted Sales to Date" value={String(d.submissionsToDate)} sub="Pipeline health indicator" />
        <MetricCard label="Issued Sales to Goal Rate" value={`${d.issuedToGoalRate}%`} sub={`Target: ${d.goalTarget}%`} valueColor={goalColor} />
        <MetricCard label="YoY Issued Sales Growth" value={`${d.yoyIssuedGrowth > 0 ? '+' : ''}${d.yoyIssuedGrowth}%`} sub="AEP 26 vs AEP 25" valueColor={d.yoyIssuedGrowth > 0 ? '#0d8a4a' : '#c9233a'} />
        <MetricCard label="YoY Active Brokers" value={`+${d.yoyActiveBrokerChange}%`} sub="Change in submitting brokers" valueColor="#0d8a4a" />
      </div>

      {/* Health Score + Heatmap */}
      <Card className="p-4 mb-4">
        <h3 className="text-[13px] font-bold text-ink-primary mb-3">Portfolio Health Score — 12-Week Calendar Heat Map</h3>
        <div className="flex items-center gap-6 flex-wrap">
          <HealthGauge score={76} target={85} />
          <div className="flex-1 min-w-[300px]">
            <HealthHeatmap />
          </div>
        </div>
      </Card>

      {/* AEP Weekly Bullet Gauges */}
      <Card className="p-4 mb-4">
        <h3 className="text-[13px] font-bold text-ink-primary mb-3">AEP 26 Weekly Sales Pace</h3>
        <BulletGauges />
        <SalesCountdown />
      </Card>

      {/* Performance tables */}
      <SectionTitle>Performance by Market</SectionTitle>
      <Card className="overflow-x-auto mb-4">
        <table className="w-full text-[12px]">
          <thead><tr>{['Market','Issued Sales','AEP Goal','Attainment %','vs AEP 25','YoY Growth'].map(h => <TH key={h}>{h}</TH>)}</tr></thead>
          <tbody>{MARKET_PERF.map(m => (
            <tr key={m.market} className="hover:bg-surface-hover">
              <TD className="font-semibold">{m.market}</TD><TD>{m.issued}</TD><TD>{m.target}</TD>
              <TD className="font-semibold" style={{ color: attainmentColor(m.att) }}>{m.att}%</TD>
              <TD className={yoyClass(m.vsLastAep)}>{m.vsLastAep}</TD>
              <TD className={yoyClass(m.yoy)}>{m.yoy}</TD>
            </tr>
          ))}</tbody>
        </table>
      </Card>

      <SectionTitle>Performance by Tier</SectionTitle>
      <Card className="overflow-x-auto mb-4">
        <table className="w-full text-[12px]">
          <thead><tr>{['Tier','Broker Count','Issued Sales','% of Portfolio','YoY Change'].map(h => <TH key={h}>{h}</TH>)}</tr></thead>
          <tbody>{TIER_PERF.map(t => (
            <tr key={t.tier} className="hover:bg-surface-hover">
              <TD className="font-semibold">{t.tier}</TD><TD>{t.count}</TD><TD>{t.issued}</TD>
              <TD>{t.pctTotal}</TD><TD className={yoyClass(t.yoy)}>{t.yoy}</TD>
            </tr>
          ))}</tbody>
        </table>
      </Card>

      <SectionTitle>Performance by Journey Stage</SectionTitle>
      <Card className="overflow-x-auto">
        <table className="w-full text-[12px]">
          <thead><tr>{['Stage','Issued Sales','YoY Change','Insight'].map(h => <TH key={h}>{h}</TH>)}</tr></thead>
          <tbody>{STAGE_PERF.map(s => (
            <tr key={s.stage} className="hover:bg-surface-hover">
              <TD className="font-semibold">{s.stage}</TD><TD>{s.issued}</TD>
              <TD className={yoyClass(s.yoyChange)}>{s.yoyChange}</TD>
              <TD className="!whitespace-normal max-w-[380px] text-ink-secondary">{s.note}</TD>
            </tr>
          ))}</tbody>
        </table>
      </Card>
    </div>
  );
}

/* ─── Health Gauge (SVG) ─── */

function HealthGauge({ score, target }: { score: number; target: number }) {
  const cx = 75, cy = 75, r = 58, sw = 11;
  const startA = 0.75 * Math.PI, endA = 2.25 * Math.PI;
  const range = endA - startA;
  const scoreA = startA + (score / 100) * range;
  const targetA = startA + (target / 100) * range;
  const color = score >= 85 ? '#27ae60' : score >= 70 ? '#f39c12' : '#e74c3c';
  const arc = (a: number): [number, number] => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const [sx, sy] = arc(startA);
  const [ex, ey] = arc(endA);
  const [vx, vy] = arc(scoreA);
  const [tx, ty] = arc(targetA);

  return (
    <svg width="150" height="150" viewBox="0 0 150 150" className="shrink-0">
      <path d={`M ${sx} ${sy} A ${r} ${r} 0 1 1 ${ex} ${ey}`} fill="none" stroke="#edf0f4" strokeWidth={sw} strokeLinecap="round" />
      <path d={`M ${sx} ${sy} A ${r} ${r} 0 ${scoreA - startA > Math.PI ? 1 : 0} 1 ${vx} ${vy}`} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <circle cx={tx} cy={ty} r={3.5} fill="#1a2340" stroke="white" strokeWidth={1.5} />
      <text x={cx} y={cy - 4} textAnchor="middle" fontSize="30" fontWeight="800" fill={color}>{score}</text>
      <text x={cx} y={cy + 12} textAnchor="middle" fontSize="10" fill="#7f8c9b">Health Score</text>
      <text x={cx} y={cy + 25} textAnchor="middle" fontSize="9" fill={color}>▼ Trending Down</text>
    </svg>
  );
}

/* ─── Health Heatmap ─── */

function HealthHeatmap() {
  const d = HEALTH_TREND;
  const heatColor = (s: number) => s >= 85 ? '#1a7a3a' : s >= 82 ? '#27ae60' : s >= 79 ? '#6ec88b' : s >= 76 ? '#f5c842' : s >= 73 ? '#f39c12' : '#e74c3c';
  const textColor = (s: number) => s >= 79 ? '#fff' : s >= 73 ? '#5a4100' : '#fff';

  function Row({ weeks, scores, flags, label }: { weeks: readonly string[]; scores: number[]; flags: (string | null)[]; label: string }) {
    return (
      <div className="flex items-center gap-1.5 mb-1.5">
        <span className="w-8 text-right text-[9px] font-semibold text-ink-placeholder shrink-0">{label}</span>
        {weeks.map((w, i) => (
          <div
            key={w}
            className="w-9 h-7 rounded flex items-center justify-center text-[9px] font-bold relative"
            style={{ background: heatColor(scores[i]), color: textColor(scores[i]) }}
            title={`${w}: ${scores[i]}${flags[i] ? ' — ' + flags[i] : ''}`}
          >
            {scores[i]}
            {flags[i] && <div className="absolute -top-1.5 -right-0.5 w-0 h-0 border-l-[3px] border-r-[3px] border-b-[5px] border-transparent border-b-status-danger" />}
          </div>
        ))}
      </div>
    );
  }

  const LEGEND = [
    { bg: '#e74c3c', label: '<73' }, { bg: '#f39c12', label: '73–75' }, { bg: '#f5c842', label: '76–78' },
    { bg: '#6ec88b', label: '79–81' }, { bg: '#27ae60', label: '82–84' }, { bg: '#1a7a3a', label: '85+' },
  ];

  return (
    <div>
      <Row weeks={d.weeks.slice(0, 6)} scores={d.scores.slice(0, 6)} flags={d.marketFlags.slice(0, 6)} label="W1–6" />
      <Row weeks={d.weeks.slice(6, 12)} scores={d.scores.slice(6, 12)} flags={d.marketFlags.slice(6, 12)} label="W7–12" />
      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
        {LEGEND.map(l => (
          <span key={l.label} className="flex items-center gap-0.5">
            <span className="w-4 h-2 rounded-sm" style={{ background: l.bg }} />
            <span className="text-[8px] text-ink-placeholder">{l.label}</span>
          </span>
        ))}
        <span className="flex items-center gap-0.5 ml-1">
          <span className="w-0 h-0 border-l-[3px] border-r-[3px] border-b-[5px] border-transparent border-b-status-danger" />
          <span className="text-[8px] text-ink-placeholder">Market flag</span>
        </span>
      </div>
    </div>
  );
}

/* ─── Bullet Gauges ─── */

function BulletGauges() {
  const d = AEP_WEEKLY;
  const maxV = 110;
  return (
    <div>
      {d.weeks.map((label, i) => {
        const actual = d.aep26[i];
        const goal = d.goals[i];
        const prev = d.aep25[i];
        const actualPct = Math.min(actual / maxV * 100, 100);
        const goalPct = Math.min(goal / maxV * 100, 100);
        const prevPct = Math.min(prev / maxV * 100, 100);
        const barColor = actual >= goal ? '#27ae60' : actual >= goal * 0.85 ? '#f39c12' : '#e74c3c';
        return (
          <div key={label} className="flex items-center gap-3 py-2 border-b border-line-subtle/60 last:border-b-0">
            <span className="w-12 text-[11px] font-semibold text-ink-primary shrink-0">{label}</span>
            <div className="flex-1 h-5 bg-surface-tertiary rounded relative overflow-visible min-w-[180px]">
              <div className="absolute top-0 left-0 h-full rounded" style={{ width: `${prevPct}%`, background: 'rgba(148,163,184,.15)' }} />
              <div className="absolute top-1 left-0 h-3 rounded-sm z-[2]" style={{ width: `${actualPct}%`, background: barColor }} />
              <div className="absolute -top-0.5 w-[3px] h-6 bg-ink-primary rounded-sm z-[3]" style={{ left: `${goalPct}%` }} title={`Goal: ${goal}`} />
            </div>
            <span className="w-10 text-right text-[12px] font-bold shrink-0" style={{ color: barColor }}>{actual}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Sales Countdown ─── */

function SalesCountdown() {
  const totalIssued = AEP_WEEKLY.aep26.reduce((a, b) => a + b, 0);
  const remaining = AEP_YEARLY.targets[2] - totalIssued;
  const color = remaining <= 0 ? '#0d8a4a' : remaining <= 30 ? '#c27800' : '#c9233a';

  return (
    <div className="text-center mt-5">
      {remaining <= 0 ? (
        <>
          <div className="text-[48px] font-extrabold leading-none" style={{ color: '#0d8a4a' }}>✓</div>
          <div className="text-[13px] text-ink-tertiary mt-1">AEP 26 goal met</div>
        </>
      ) : (
        <>
          <div className="text-[48px] font-extrabold leading-none" style={{ color }}>{remaining}</div>
          <div className="text-[13px] text-ink-tertiary mt-1">issued sales remaining to hit AEP 26 goal of {AEP_YEARLY.targets[2]}</div>
          <div className="text-[11px] text-ink-placeholder mt-1">{totalIssued} issued to date · {Math.round(totalIssued / AEP_YEARLY.targets[2] * 100)}% of goal</div>
        </>
      )}
    </div>
  );
}

/* ═══ Sub-Tab: Target Attainment ═══ */

function TargetTab() {
  const d = TARGET_DATA;
  const attPct = Math.round(d.issuedToDate / d.target * 100);
  const projPct = Math.round(d.projectedPace / d.target * 100);
  const paceLabel = projPct >= 100 ? 'On Track' : projPct >= 90 ? 'At Risk' : 'Behind';

  return (
    <div>
      {/* Metrics */}
      <div className="flex flex-wrap gap-3 mb-4">
        <MetricCard label="Issued to Date (AEP 26)" value={`${d.issuedToDate} / ${d.target}`} sub={`${attPct}% attainment`} valueColor={attainmentColor(attPct)} />
        <MetricCard label="AEP 26 Status" value={d.daysRemaining > 0 ? `${d.daysRemaining} days left` : 'Complete'} sub={`${d.daysElapsed} business days elapsed`} />
        <MetricCard label="Avg Daily Issued Rate" value={String(d.dailyRate)} sub="per business day during AEP" />
        <MetricCard label="Final AEP 26 Total" value={String(d.projectedPace)} sub={`${attPct >= 100 ? 'Met' : 'Below'} goal of ${d.target}`} valueColor={attainmentColor(attPct)} />
      </div>

      {/* Pace indicator */}
      <div className="flex items-center gap-3 mb-4">
        <span className="text-[12px] font-semibold text-ink-primary">Pace Indicator:</span>
        <StatusBadge s={paceLabel} />
      </div>

      {/* Gap Analysis */}
      <Card className="p-4 mb-4">
        <h3 className="text-[13px] font-bold text-ink-primary mb-3">Gap Analysis</h3>
        <div className="flex flex-wrap gap-5">
          {[
            { label: 'Gap to AEP Goal', val: String(d.gapToGoal), color: '#c9233a', sub: 'issued sales short of AEP 26 goal' },
            { label: 'Final Issued Total', val: String(d.realisticProjected), color: '#6b21d6', sub: 'AEP 26 final result' },
            { label: 'AEP 25 Comparison', val: '-4%', color: '#c9233a', sub: '558 vs 581 last AEP' },
            { label: 'AEP 27 Implications', val: 'Focus', color: '#c27800', sub: '3 Behind brokers need pre-AEP intervention' },
          ].map(g => (
            <div key={g.label} className="flex-1 min-w-[140px]">
              <div className="text-[10px] uppercase tracking-wider font-semibold text-ink-placeholder mb-1">{g.label}</div>
              <div className="text-[20px] font-extrabold" style={{ color: g.color }}>{g.val}</div>
              <div className="text-[11px] text-ink-tertiary mt-0.5">{g.sub}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Attainment Table */}
      <SectionTitle>Broker Attainment Projections</SectionTitle>
      <Card className="overflow-x-auto mb-4">
        <table className="w-full text-[12px]">
          <thead><tr>{['Broker','Issued (AEP 26)','AEP Goal','Att. %','Pending','Final Total','Status'].map(h => <TH key={h}>{h}</TH>)}</tr></thead>
          <tbody>{BROKER_ATTAINMENT.map(b => (
            <tr key={b.name} className="hover:bg-surface-hover">
              <TD className="font-semibold">{b.name}</TD><TD>{b.issued}</TD><TD>{b.target}</TD>
              <TD className="font-semibold" style={{ color: attainmentColor(b.att) }}>{b.att}%</TD>
              <TD>{b.pending}</TD><TD>{b.proj}</TD>
              <TD><StatusBadge s={b.status} /></TD>
            </tr>
          ))}</tbody>
        </table>
      </Card>

      {/* At-Risk Panel */}
      <div className="bg-status-danger-bg border border-status-danger/15 rounded-xl p-4">
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-status-danger mb-3">⚠ Priority Brokers for AEP 27 Recovery Planning</h4>
        {AT_RISK_BROKERS.map(b => (
          <div key={b.name} className="flex items-center justify-between gap-3 py-2.5 border-b border-status-danger/10 last:border-b-0 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <div className="text-[13px] font-semibold text-ink-primary">{b.name}</div>
              <div className="text-[11px] text-red-800 mt-0.5">AEP 26 gap: {b.gap} issued sales · Last contact: {b.lastContact}</div>
            </div>
            <div className="text-[11px] bg-white border border-status-danger/25 rounded-md px-2.5 py-1 text-status-danger font-medium shrink-0 max-w-[320px]">
              {b.action}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══ Sub-Tab: Historical Trends ═══ */

function TrendsTab() {
  return (
    <div>
      {/* Radial Chart */}
      <Card className="p-4 mb-4 relative">
        <h3 className="text-[13px] font-bold text-ink-primary mb-3">AEP Issued Sales — Radial Year Comparison</h3>
        <RadialAepChart />
      </Card>

      <SectionTitle>By Geography</SectionTitle>
      <Card className="overflow-x-auto mb-4">
        <table className="w-full text-[12px]">
          <thead><tr>{['Geography','AEP 24','AEP 25','AEP 26','YoY 25→26','YoY 24→25'].map(h => <TH key={h}>{h}</TH>)}</tr></thead>
          <tbody>{AEP_TREND_GEO.map(r => (
            <tr key={r.geo} className="hover:bg-surface-hover">
              <TD className="font-semibold">{r.geo}</TD><TD>{r.aep24}</TD><TD>{r.aep25}</TD><TD>{r.aep26}</TD>
              <TD className={yoyClass(r.yoy2526)}>{r.yoy2526}</TD>
              <TD className={yoyClass(r.yoy2425)}>{r.yoy2425}</TD>
            </tr>
          ))}</tbody>
        </table>
      </Card>

      <SectionTitle>By Tier</SectionTitle>
      <Card className="overflow-x-auto mb-4">
        <table className="w-full text-[12px]">
          <thead><tr>{['Tier','AEP 24','AEP 25','AEP 26','YoY 25→26','YoY 24→25'].map(h => <TH key={h}>{h}</TH>)}</tr></thead>
          <tbody>{AEP_TREND_TIER.map(r => (
            <tr key={r.tier} className="hover:bg-surface-hover">
              <TD className="font-semibold">{r.tier}</TD><TD>{r.aep24}</TD><TD>{r.aep25}</TD><TD>{r.aep26}</TD>
              <TD className={yoyClass(r.yoy2526)}>{r.yoy2526}</TD>
              <TD className={yoyClass(r.yoy2425)}>{r.yoy2425}</TD>
            </tr>
          ))}</tbody>
        </table>
      </Card>

      <SectionTitle>By Journey Stage</SectionTitle>
      <Card className="overflow-x-auto">
        <table className="w-full text-[12px]">
          <thead><tr>{['Journey Stage','AEP 24','AEP 25','AEP 26','YoY 25→26','YoY 24→25'].map(h => <TH key={h}>{h}</TH>)}</tr></thead>
          <tbody>{AEP_TREND_STAGE.map(r => (
            <tr key={r.stage} className="hover:bg-surface-hover">
              <TD className="font-semibold">{r.stage}</TD><TD>{r.aep24}</TD><TD>{r.aep25}</TD><TD>{r.aep26}</TD>
              <TD className={yoyClass(r.yoy2526)}>{r.yoy2526}</TD>
              <TD className={yoyClass(r.yoy2425)}>{r.yoy2425}</TD>
            </tr>
          ))}</tbody>
        </table>
      </Card>
    </div>
  );
}

/* ─── Radial AEP Chart ─── */

function RadialAepChart() {
  const [tooltip, setTooltip] = useState<{ x: number; y: number; idx: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const d = AEP_YEARLY;
  const maxV = Math.max(...d.issued, ...d.targets) * 1.15;
  const cx = 210, cy = 210;
  const rings = [
    { r: 60, rMax: 110, color: '#cbd5e1', idx: 0 },
    { r: 115, rMax: 160, color: '#8b95cf', idx: 1 },
    { r: 165, rMax: 200, color: '#5b6abf', idx: 2 },
  ];
  const startA = -Math.PI / 2;
  const fullA = 2 * Math.PI;

  const arcPath = (iR: number, oR: number, frac: number) => {
    const endA = startA + frac * fullA;
    const sx1 = cx + iR * Math.cos(startA), sy1 = cy + iR * Math.sin(startA);
    const sx2 = cx + oR * Math.cos(startA), sy2 = cy + oR * Math.sin(startA);
    const ex1 = cx + iR * Math.cos(endA), ey1 = cy + iR * Math.sin(endA);
    const ex2 = cx + oR * Math.cos(endA), ey2 = cy + oR * Math.sin(endA);
    const large = frac > 0.5 ? 1 : 0;
    return `M ${sx2} ${sy2} A ${oR} ${oR} 0 ${large} 1 ${ex2} ${ey2} L ${ex1} ${ey1} A ${iR} ${iR} 0 ${large} 0 ${sx1} ${sy1} Z`;
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="flex justify-center">
        <svg width="420" height="420" viewBox="0 0 420 420" className="max-w-full">
          {[1,2,3,4].map(i => <circle key={i} cx={cx} cy={cy} r={(200/4)*i} fill="none" stroke="#edf0f4" strokeWidth=".5" />)}
          {rings.map(ring => {
            const frac = d.issued[ring.idx] / maxV;
            const goalFrac = d.targets[ring.idx] / maxV;
            const goalA = startA + goalFrac * fullA;
            const gmx = cx + ((ring.r + ring.rMax) / 2) * Math.cos(goalA);
            const gmy = cy + ((ring.r + ring.rMax) / 2) * Math.sin(goalA);
            const midA = startA + frac * fullA / 2;
            const labelR = (ring.r + ring.rMax) / 2;
            const lx = cx + labelR * Math.cos(midA);
            const ly = cy + labelR * Math.sin(midA);
            const att = Math.round(d.issued[ring.idx] / d.targets[ring.idx] * 100);
            return (
              <g key={ring.idx}>
                <path
                  d={arcPath(ring.r, ring.rMax, frac)}
                  fill={ring.color} opacity=".85" stroke="white" strokeWidth="1.5"
                  className="cursor-pointer"
                  onMouseEnter={(e) => {
                    const rect = containerRef.current?.getBoundingClientRect();
                    if (rect) setTooltip({ x: e.clientX - rect.left + 14, y: e.clientY - rect.top - 10, idx: ring.idx });
                  }}
                  onMouseMove={(e) => {
                    const rect = containerRef.current?.getBoundingClientRect();
                    if (rect) setTooltip(prev => prev ? { ...prev, x: e.clientX - rect.left + 14, y: e.clientY - rect.top - 10 } : null);
                  }}
                  onMouseLeave={() => setTooltip(null)}
                />
                <circle cx={gmx} cy={gmy} r={3.5} fill="#e74c3c" stroke="white" strokeWidth={1} />
                <text x={lx} y={ly - 5} textAnchor="middle" fontSize="13" fontWeight="800" fill="white" pointerEvents="none">{d.issued[ring.idx]}</text>
                <text x={lx} y={ly + 10} textAnchor="middle" fontSize="9" fill="white" opacity=".8" pointerEvents="none">{att}% of goal</text>
              </g>
            );
          })}
          <text x={cx} y={cy - 6} textAnchor="middle" fontSize="14" fontWeight="800" fill="#1a2340">AEP</text>
          <text x={cx} y={cy + 10} textAnchor="middle" fontSize="11" fill="#7f8c9b">Issued Sales</text>
          {/* Legend */}
          {[{ l: 'AEP 24', c: '#cbd5e1', x: 110 }, { l: 'AEP 25', c: '#8b95cf', x: 200 }, { l: 'AEP 26', c: '#5b6abf', x: 290 }].map(lg => (
            <g key={lg.l}><rect x={lg.x} y={395} width={14} height={10} rx={2} fill={lg.c} /><text x={lg.x + 18} y={404} fontSize="11" fill="#7f8c9b">{lg.l}</text></g>
          ))}
          <circle cx={345} cy={400} r={3.5} fill="#e74c3c" /><text x={352} y={404} fontSize="11" fill="#7f8c9b">Goal</text>
        </svg>
      </div>

      {/* Tooltip */}
      {tooltip && (() => {
        const label = d.labels[tooltip.idx];
        const pm = AEP_PRODUCT_MIX[label];
        const att = Math.round(d.issued[tooltip.idx] / d.targets[tooltip.idx] * 100);
        return (
          <div className="absolute bg-ink-primary text-white p-3 rounded-lg text-[11px] leading-relaxed shadow-lg z-10 min-w-[160px] pointer-events-none" style={{ left: tooltip.x, top: tooltip.y }}>
            <div className="font-bold text-[12px] mb-1">{label}</div>
            <div>Total Issued: <strong>{pm.total}</strong></div>
            <div>Goal: {d.targets[tooltip.idx]} · {att}%</div>
            <div className="border-t border-white/20 mt-1.5 pt-1.5">
              <div className="font-semibold mb-0.5">Product Breakdown:</div>
              <div>MA: {pm.MA} ({Math.round(pm.MA / pm.total * 100)}%)</div>
              <div>MAPD: {pm.MAPD} ({Math.round(pm.MAPD / pm.total * 100)}%)</div>
              <div>DSNP: {pm.DSNP} ({Math.round(pm.DSNP / pm.total * 100)}%)</div>
              <div>CSNP: {pm.CSNP} ({Math.round(pm.CSNP / pm.total * 100)}%)</div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

/* ═══ Main Page ═══ */

export default function MyBrokers() {
  const [activeTab, setActiveTab] = useState<SubTab>('brokers');
  const [drawerBroker, setDrawerBroker] = useState<MbBroker | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const openDrawer = (b: MbBroker) => {
    setDrawerBroker(b);
    setDrawerOpen(true);
  };

  const closeDrawer = () => setDrawerOpen(false);

  return (
    <div className="p-5 max-w-[1440px] mx-auto">
      {/* Page header */}
      <div className="mb-1">
        <h1 className="text-lg font-bold text-ink-primary">My Brokers</h1>
        <p className="text-[12px] text-ink-tertiary">Full portfolio view — broker roster, performance analytics, and AEP trends.</p>
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-0.5 border-b-2 border-line-subtle mb-5 -mt-px overflow-x-auto">
        {SUB_TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`focus-ring px-4 py-2 text-[12px] font-semibold border-b-2 -mb-[2px] transition-colors whitespace-nowrap ${activeTab === t.key ? 'text-cvs-purple-700 border-cvs-purple-600' : 'text-ink-tertiary border-transparent hover:text-ink-primary'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Active panel */}
      {activeTab === 'brokers' && <BrokersTab onOpenDrawer={openDrawer} />}
      {activeTab === 'overview' && <OverviewTab />}
      {activeTab === 'target' && <TargetTab />}
      {activeTab === 'trends' && <TrendsTab />}

      {/* Drawer */}
      <BrokerDrawer broker={drawerBroker} open={drawerOpen} onClose={closeDrawer} />
    </div>
  );
}
