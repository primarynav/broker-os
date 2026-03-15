import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, CheckCircle2, Clock, Mail } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { useState } from 'react';
import RiskBadge from '../components/RiskBadge';
import { DataQualityBadge } from '../components/DataQualityBadges';
import { brokers, SEGMENT_CONFIG } from '../data/mockData';
import { getBrokerClassification, CONTRIBUTION_TIER_CONFIG, JOURNEY_STAGE_LABEL_CONFIG, RISK_TIER_CONFIG, PERFORMANCE_VS_NORM_CONFIG } from '../data/classificationLayer';
import { useAppState } from '../hooks/useAppState';
import type { Broker } from '../types';

function MiniChart({ label, kpi, unit, invert }: { label: string; kpi: Broker['kpis'][keyof Broker['kpis']]; unit?: string; invert?: boolean }) {
  const d = kpi.history.map((v, i) => ({ w: `W${i + 1}`, v }));
  const mc = invert ? (kpi.trend.mom > 0 ? 'text-status-danger' : 'text-status-success') : (kpi.trend.mom >= 0 ? 'text-status-success' : 'text-status-danger');
  return (
    <div className="bg-surface-primary rounded-xl border border-line-subtle p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[10px] font-semibold text-ink-placeholder uppercase tracking-wider">{label}</span>
        <span className={`text-[10px] font-bold ${mc}`}>{kpi.trend.mom > 0 && '+'}{kpi.trend.mom}%</span>
      </div>
      <div className="flex items-baseline gap-1.5 mb-1.5">
        <span className="text-[17px] font-extrabold text-ink-primary">{kpi.current.toFixed(1)}{unit}</span>
        <span className="text-[9px] text-ink-placeholder">bm: {kpi.benchmark}{unit}</span>
      </div>
      <ResponsiveContainer width="100%" height={52}>
        <LineChart data={d} margin={{ top: 4, right: 4, bottom: 0, left: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf2" />
          <XAxis dataKey="w" tick={false} axisLine={false} />
          <YAxis hide domain={['dataMin - 5', 'dataMax + 5']} />
          <ReferenceLine y={kpi.benchmark} stroke="#d0d6e1" strokeDasharray="3 3" />
          <Tooltip contentStyle={{ fontSize: 10, borderRadius: 6 }} />
          <Line type="monotone" dataKey="v" stroke="#6b21d6" strokeWidth={1.8} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function BrokerDetail() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const { notes, saveNote, done, markDone } = useAppState();
  const [note, setNote] = useState('');
  const broker = brokers.find(b => b.id === id);

  if (!broker) return (
    <div className="p-10 text-center">
      <h2 className="text-lg font-bold text-ink-primary">Broker not found</h2>
      <p className="text-[12px] text-ink-tertiary mt-1">ID "{id}" doesn't match any broker.</p>
      <button onClick={() => nav('/dashboard')} className="mt-4 px-4 py-2 bg-cvs-purple-600 text-white rounded-lg text-[12px] font-semibold hover:bg-cvs-purple-700">Back to Portfolio</button>
    </div>
  );

  const sc = SEGMENT_CONFIG[broker.segment];
  const cl = getBrokerClassification(broker);
  const hs = broker.riskSignals.overallScore;

  return (
    <div className="p-5 space-y-4 max-w-[1200px] mx-auto">
      <button onClick={() => nav(-1)} className="focus-ring inline-flex items-center gap-1 text-[12px] text-ink-tertiary hover:text-ink-primary transition-colors"><ArrowLeft className="w-3.5 h-3.5" /> Back</button>

      {/* header card */}
      <div className="bg-surface-primary rounded-xl border border-line-subtle p-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-lg font-bold text-ink-primary">{broker.name}</h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold" style={{ background: sc.bg, color: sc.color }}>{sc.label}</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold" style={{ background: JOURNEY_STAGE_LABEL_CONFIG[cl.journeyStage].bg, color: JOURNEY_STAGE_LABEL_CONFIG[cl.journeyStage].color }}>{cl.journeyStage}</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold" style={{ background: CONTRIBUTION_TIER_CONFIG[cl.contributionTier].bg, color: CONTRIBUTION_TIER_CONFIG[cl.contributionTier].color }}>{cl.contributionTier}</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold" style={{ background: PERFORMANCE_VS_NORM_CONFIG[cl.performanceVsNorm].bg, color: PERFORMANCE_VS_NORM_CONFIG[cl.performanceVsNorm].color }}>{cl.performanceVsNorm}</span>
          </div>
          <div className="flex items-center gap-3 mt-1.5 text-[10px] text-ink-placeholder">
            <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{broker.geos.join(', ')}</span>
            {broker.agencyAffiliation && <span>{broker.agencyAffiliation}</span>}
            <span>{broker.id}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-[9px] font-semibold uppercase tracking-wider text-ink-placeholder">Health</div>
            <div className="text-2xl font-extrabold" style={{ color: hs > 70 ? '#0d8a4a' : hs > 40 ? '#c27800' : '#c9233a' }}>{Math.round(hs)}</div>
          </div>
          <div className="space-y-1">
            <RiskBadge level={broker.riskSignals.retentionRisk} />
            <DataQualityBadge flags={broker.riskSignals.dataQualityFlags} />
          </div>
        </div>
      </div>

      {/* Classification Layer */}
      <div className="bg-cvs-purple-50/50 rounded-xl border border-cvs-purple-200 p-4">
        <h3 className="text-[11px] font-bold text-cvs-purple-800 uppercase tracking-wider mb-2">Classification Layer — Standardized Performance Language</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="flex items-center gap-2">
            <div className="w-1 h-8 rounded-full bg-cvs-purple-400" />
            <div>
              <div className="text-[9px] font-semibold text-ink-placeholder uppercase">Contribution Tier</div>
              <div className="text-[12px] font-bold" style={{ color: CONTRIBUTION_TIER_CONFIG[cl.contributionTier].color }}>{cl.contributionTier}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-1 h-8 rounded-full bg-cvs-purple-400" />
            <div>
              <div className="text-[9px] font-semibold text-ink-placeholder uppercase">Journey Stage</div>
              <div className="text-[12px] font-bold" style={{ color: JOURNEY_STAGE_LABEL_CONFIG[cl.journeyStage].color }}>{cl.journeyStage}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-1 h-8 rounded-full bg-cvs-purple-400" />
            <div>
              <div className="text-[9px] font-semibold text-ink-placeholder uppercase">Risk Tier</div>
              <div className="text-[12px] font-bold" style={{ color: RISK_TIER_CONFIG[cl.riskTier].color }}>{cl.riskTier}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-1 h-8 rounded-full bg-cvs-purple-400" />
            <div>
              <div className="text-[9px] font-semibold text-ink-placeholder uppercase">Performance vs. Norm</div>
              <div className="text-[12px] font-bold" style={{ color: PERFORMANCE_VS_NORM_CONFIG[cl.performanceVsNorm].color }}>{cl.performanceVsNorm}</div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI small multiples */}
      <div>
        <h2 className="text-[12px] font-semibold text-ink-primary mb-2">KPI Trends <span className="font-normal text-ink-placeholder">(12 weeks)</span></h2>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
          <MiniChart label="Avg New Sales" kpi={broker.kpis.avgNewSales} />
          <MiniChart label="Book Size" kpi={broker.kpis.bookSize} />
          <MiniChart label="Lapse Rate" kpi={broker.kpis.lapseRate} unit="%" invert />
          <MiniChart label="Rapids Rate" kpi={broker.kpis.rapidsRate} unit="%" invert />
          <MiniChart label="CTM Rate" kpi={broker.kpis.ctmRate} unit="%" invert />
          <MiniChart label="Grievance Rate" kpi={broker.kpis.grievanceRate} unit="%" invert />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* risk & drivers */}
        <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
          <h2 className="text-[12px] font-semibold text-ink-primary mb-3">Risk Signals & Drivers</h2>
          <div className="space-y-1.5 mb-3">
            {[{ l: 'Retention', r: broker.riskSignals.retentionRisk }, { l: 'Sales Lag', r: broker.riskSignals.salesLagRisk }].map(x => (
              <div key={x.l} className="flex items-center justify-between p-2 rounded-lg bg-surface-secondary"><span className="text-[11px] text-ink-secondary">{x.l}</span><RiskBadge level={x.r} /></div>
            ))}
          </div>
          <div className="text-[10px] font-semibold text-ink-placeholder mb-1.5">Contributing Factors</div>
          <div className="space-y-1">
            {broker.kpis.lapseRate.current > broker.kpis.lapseRate.benchmark && <Factor color="#c9233a" text={`Lapse rate (${broker.kpis.lapseRate.current.toFixed(1)}%) exceeds benchmark (${broker.kpis.lapseRate.benchmark}%)`} />}
            {broker.kpis.avgNewSales.trend.mom < -5 && <Factor color="#c27800" text={`New sales declining (${broker.kpis.avgNewSales.trend.mom}% MoM)`} />}
            {broker.kpis.grievanceRate.current > broker.kpis.grievanceRate.benchmark && <Factor color="#c9233a" text={`Grievance rate elevated (${broker.kpis.grievanceRate.current.toFixed(1)}% vs ${broker.kpis.grievanceRate.benchmark}%)`} />}
            {broker.kpis.ctmRate.current > broker.kpis.ctmRate.benchmark && <Factor color="#c27800" text="CTM rate above benchmark — possible satisfaction issues" />}
          </div>
          <p className="text-[9px] text-ink-placeholder mt-2 italic" title="Risk scoring methodology">Scoring: lapse trend 40% · grievance 20% · production decline 25% · activity gap 15%</p>
        </div>

        {/* recommended actions */}
        <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
          <h2 className="text-[12px] font-semibold text-ink-primary mb-3">Recommended Actions</h2>
          <div className="space-y-2">
            {broker.recommendedActions.map(a => {
              const d = done.has(a.id);
              return (
                <div key={a.id} className={`p-3 rounded-lg border transition-all ${d ? 'bg-status-success-bg border-status-success/20' : 'bg-surface-secondary border-line-subtle'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[12px] font-semibold ${d ? 'text-status-success line-through' : 'text-ink-primary'}`}>{a.title}</span>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${a.priority === 'high' ? 'bg-status-danger-bg text-status-danger' : a.priority === 'medium' ? 'bg-status-warning-bg text-status-warning' : 'bg-surface-tertiary text-ink-tertiary'}`}>{a.priority}</span>
                      </div>
                      <p className="text-[11px] text-ink-tertiary mt-0.5">{a.description}</p>
                      <div className="flex gap-1 mt-1.5">{a.reasonCodes.map(c => <span key={c} className="px-1.5 py-0.5 bg-surface-primary rounded text-[9px] font-mono text-ink-placeholder border border-line-subtle">{c}</span>)}</div>
                    </div>
                    <button onClick={() => markDone(a.id)} disabled={d}
                      className={`focus-ring shrink-0 p-1 rounded-full ${d ? 'text-status-success' : 'text-line-default hover:text-cvs-purple-600'}`} aria-label={d ? 'Done' : 'Mark done'}>
                      <CheckCircle2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* coaching prompts */}
        <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
          <h2 className="text-[12px] font-semibold text-ink-primary mb-3">Coaching Prompts</h2>
          <div className="space-y-2">
            {broker.coachingPrompts.map((cp, i) => (
              <div key={i} className={`p-3 rounded-lg border-l-[3px] ${cp.sentiment === 'positive' ? 'bg-status-success-bg border-l-status-success' : cp.sentiment === 'concern' ? 'bg-status-warning-bg border-l-status-warning' : 'bg-status-info-bg border-l-status-info'}`}>
                <div className="text-[10px] font-bold text-ink-secondary mb-0.5">{cp.topic}</div>
                <p className="text-[12px] text-ink-primary">{cp.prompt}</p>
                <p className="text-[10px] text-ink-placeholder mt-1">{cp.supportingData}</p>
              </div>
            ))}
          </div>
        </div>

        {/* activity & notes */}
        <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
          <h2 className="text-[12px] font-semibold text-ink-primary mb-3">Activity Log & Notes</h2>
          <div className="space-y-2 mb-4">
            {broker.recentActivities.map((a, i) => (
              <div key={i} className="flex items-start gap-2 text-[11px]">
                <Clock className="w-3.5 h-3.5 text-ink-placeholder mt-0.5 shrink-0" />
                <div><span className="text-ink-placeholder">{a.date}</span><span className="mx-1 text-line-default">·</span><span className="capitalize text-ink-tertiary">{a.type}</span><p className="text-ink-secondary mt-0.5">{a.summary}</p></div>
              </div>
            ))}
            {notes[broker.id] && (
              <div className="flex items-start gap-2 text-[11px] mt-2 p-2 bg-cvs-purple-50 rounded-lg">
                <Mail className="w-3.5 h-3.5 text-cvs-purple-500 mt-0.5 shrink-0" />
                <div><span className="text-cvs-purple-600 font-semibold">Your note</span><p className="text-ink-secondary mt-0.5">{notes[broker.id]}</p></div>
              </div>
            )}
          </div>
          <div className="border-t border-line-subtle pt-3">
            <label className="text-[10px] font-semibold text-ink-placeholder uppercase tracking-wider mb-1 block">Add a note</label>
            <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Log a coaching conversation, observation, or follow-up…"
              className="focus-ring w-full px-3 py-2 border border-line-subtle rounded-lg text-[12px] resize-none bg-surface-primary" rows={3} />
            <button onClick={() => { if (note.trim()) { saveNote(broker.id, note); setNote(''); } }} disabled={!note.trim()}
              className="focus-ring mt-2 px-4 py-1.5 bg-cvs-purple-600 text-white rounded-lg text-[12px] font-semibold hover:bg-cvs-purple-700 disabled:opacity-35 disabled:cursor-not-allowed transition-colors">
              Save Note
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Factor({ color, text }: { color: string; text: string }) {
  return (
    <div className="flex items-center gap-2 px-2 py-1.5 text-[11px] text-ink-secondary rounded-lg" style={{ background: color + '0a' }}>
      <span className="w-[5px] h-[5px] rounded-full shrink-0" style={{ background: color }} />{text}
    </div>
  );
}
