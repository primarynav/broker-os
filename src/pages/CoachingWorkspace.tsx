import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, CheckCircle2, ChevronRight, MessageSquare, Zap } from 'lucide-react';
import RiskBadge from '../components/RiskBadge';
import { brokers, SEGMENT_CONFIG } from '../data/mockData';
import { useAppState } from '../hooks/useAppState';

export default function CoachingWorkspace() {
  const nav = useNavigate();
  const { saveNote } = useAppState();
  const [selId, setSelId] = useState<string | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const [logTxt, setLogTxt] = useState('');
  const [calls, setCalls] = useState<Set<string>>(new Set());

  const list = useMemo(() => [...brokers].filter(b => b.priorityScore > 30).sort((a, b) => b.priorityScore - a.priorityScore).slice(0, 15), []);
  const sel = selId ? brokers.find(b => b.id === selId) : null;

  function logConvo() {
    if (selId && logTxt.trim()) { saveNote(selId, logTxt); setCalls(p => new Set(p).add(selId!)); setLogTxt(''); setLogOpen(false); }
  }

  return (
    <div className="p-5 space-y-4 max-w-[1440px] mx-auto">
      <div>
        <h1 className="text-lg font-bold text-ink-primary">Coaching Workspace</h1>
        <p className="text-[12px] text-ink-tertiary mt-0.5">Prepare for coaching with data-driven talking points and structured prompts.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        {/* who to call */}
        <div className="xl:col-span-2 bg-surface-primary rounded-xl border border-line-subtle overflow-hidden">
          <div className="px-4 py-2.5 border-b border-line-subtle flex items-center justify-between">
            <h3 className="text-[12px] font-semibold text-ink-primary">Who to Call This Week</h3>
            <span className="text-[10px] text-ink-placeholder">{list.length} brokers</span>
          </div>
          <div className="divide-y divide-line-subtle/60 max-h-[280px] overflow-y-auto">
            {!list.length && <div className="p-8 text-center text-[12px] text-ink-placeholder">All caught up! No urgent coaching needed this week.</div>}
            {list.map((b, i) => {
              const on = selId === b.id; const d = calls.has(b.id);
              return (
                <button key={b.id} onClick={() => setSelId(on ? null : b.id)}
                  className={`w-full px-4 py-2.5 flex items-center gap-2.5 text-left transition-colors ${on ? 'bg-cvs-purple-50' : d ? 'bg-status-success-bg/40' : 'hover:bg-surface-hover'}`}>
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0
                    ${d ? 'bg-status-success-bg text-status-success' : i < 3 ? 'bg-status-danger-bg text-status-danger' : 'bg-surface-tertiary text-ink-tertiary'}`}>
                    {d ? <CheckCircle2 className="w-3 h-3" /> : i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5"><span className={`text-[12px] font-semibold ${d ? 'text-status-success line-through' : 'text-ink-primary'}`}>{b.name}</span><RiskBadge level={b.riskSignals.retentionRisk} compact /></div>
                    <p className="text-[10px] text-ink-placeholder mt-0.5 truncate">{b.recommendedActions[0]?.title || 'Periodic check-in'}</p>
                  </div>
                  <ChevronRight className={`w-3.5 h-3.5 shrink-0 transition-transform ${on ? 'rotate-90 text-cvs-purple-600' : 'text-line-default'}`} />
                </button>
              );
            })}
          </div>
        </div>

        {/* context */}
        <div className="xl:col-span-3 space-y-3">
          {!sel ? (
            <div className="bg-surface-primary rounded-xl border border-line-subtle p-10 text-center">
              <MessageSquare className="w-9 h-9 text-line-default mx-auto mb-2" />
              <h3 className="text-[13px] font-semibold text-ink-secondary">Select a broker</h3>
              <p className="text-[11px] text-ink-placeholder mt-0.5">Choose from the prioritized list to view coaching context.</p>
            </div>
          ) : (
            <>
              {/* context card */}
              <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[13px] font-semibold text-ink-primary">{sel.name}</h3>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold" style={{ background: SEGMENT_CONFIG[sel.segment].bg, color: SEGMENT_CONFIG[sel.segment].color }}>{SEGMENT_CONFIG[sel.segment].label}</span>
                  </div>
                  <button onClick={() => nav(`/broker/${sel.id}`)} className="text-[10px] text-cvs-purple-600 hover:text-cvs-purple-800 font-semibold">Full Detail →</button>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {([['Sales', sel.kpis.avgNewSales.current.toFixed(0), sel.kpis.avgNewSales.trend.mom],
                    ['Book', sel.kpis.bookSize.current.toFixed(0), sel.kpis.bookSize.trend.mom],
                    ['Lapse', sel.kpis.lapseRate.current.toFixed(1) + '%', -sel.kpis.lapseRate.trend.mom],
                    ['Rapids', sel.kpis.rapidsRate.current.toFixed(1) + '%', -sel.kpis.rapidsRate.trend.mom],
                    ['CTM', sel.kpis.ctmRate.current.toFixed(1) + '%', -sel.kpis.ctmRate.trend.mom],
                    ['Grievance', sel.kpis.grievanceRate.current.toFixed(1) + '%', -sel.kpis.grievanceRate.trend.mom],
                  ] as [string, string, number][]).map(([l, v, t]) => (
                    <div key={l} className="p-2 bg-surface-secondary rounded-lg text-center">
                      <div className="text-[9px] text-ink-placeholder font-medium">{l}</div>
                      <div className="text-[13px] font-bold text-ink-primary">{v}</div>
                      <div className={`text-[9px] font-semibold ${t >= 0 ? 'text-status-success' : 'text-status-danger'}`}>{t > 0 && '+'}{t}%</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* talking points */}
              <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
                <div className="flex items-center gap-1.5 mb-3"><Zap className="w-3.5 h-3.5 text-warm-500" /><h3 className="text-[12px] font-semibold text-ink-primary">Talking Points</h3></div>
                <div className="space-y-2">
                  {sel.coachingPrompts.map((cp, i) => (
                    <div key={i} className={`p-3 rounded-lg border-l-[3px] ${cp.sentiment === 'positive' ? 'bg-status-success-bg/60 border-l-status-success' : cp.sentiment === 'concern' ? 'bg-status-warning-bg/60 border-l-status-warning' : 'bg-status-info-bg/60 border-l-status-info'}`}>
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-[10px] font-bold text-ink-secondary">{cp.topic}</span>
                        <span className={`text-[8px] px-1.5 py-0.5 rounded-full font-bold uppercase ${cp.sentiment === 'positive' ? 'bg-status-success-bg text-status-success' : cp.sentiment === 'concern' ? 'bg-status-warning-bg text-status-warning' : 'bg-status-info-bg text-status-info'}`}>{cp.sentiment}</span>
                      </div>
                      <p className="text-[12px] text-ink-primary">{cp.prompt}</p>
                      <p className="text-[10px] text-ink-placeholder mt-1">{cp.supportingData}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* framework */}
              <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
                <h3 className="text-[12px] font-semibold text-ink-primary mb-2.5">Conversation Framework</h3>
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div className="p-2.5 bg-status-success-bg rounded-lg"><div className="font-bold text-status-success mb-0.5">1. Praise</div><p className="text-ink-secondary">Start with a win — a strong metric or recent positive.</p></div>
                  <div className="p-2.5 bg-status-warning-bg rounded-lg"><div className="font-bold text-status-warning mb-0.5">2. Concern</div><p className="text-ink-secondary">Raise the issue using data — be specific about what you've seen.</p></div>
                  <div className="p-2.5 bg-status-info-bg rounded-lg"><div className="font-bold text-status-info mb-0.5">3. Action</div><p className="text-ink-secondary">Agree on 1-2 next steps with timeline and check-in date.</p></div>
                </div>
              </div>

              {/* log */}
              <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
                <button onClick={() => setLogOpen(o => !o)} className="flex items-center gap-1.5 text-[12px] font-semibold text-ink-primary"><Phone className="w-3.5 h-3.5" />Log Conversation</button>
                {logOpen && (
                  <div className="mt-3 space-y-2">
                    <textarea value={logTxt} onChange={e => setLogTxt(e.target.value)} placeholder="Summarize the call, key takeaways, and agreed actions…"
                      className="focus-ring w-full px-3 py-2 border border-line-subtle rounded-lg text-[12px] resize-none" rows={4} />
                    <div className="flex items-center gap-2">
                      <button onClick={logConvo} disabled={!logTxt.trim()} className="focus-ring px-4 py-1.5 bg-cvs-purple-600 text-white rounded-lg text-[12px] font-semibold hover:bg-cvs-purple-700 disabled:opacity-35">Save & Mark Complete</button>
                      <button onClick={() => { setLogOpen(false); setLogTxt(''); }} className="px-4 py-1.5 text-ink-tertiary text-[12px] hover:text-ink-primary">Cancel</button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
