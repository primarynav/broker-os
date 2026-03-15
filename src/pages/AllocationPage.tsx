import { useState, useMemo } from 'react';
import { CheckCircle2, Clock, AlertTriangle, XCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { leads, brokers, SEGMENT_CONFIG } from '../data/mockData';
import type { LeadEvent, AllocationStatus } from '../types';

const STAT: Record<AllocationStatus, { I: typeof Clock; c: string; bg: string; l: string }> = {
  pending:    { I: Clock,        c: 'text-ink-tertiary',      bg: 'bg-surface-tertiary',     l: 'Pending' },
  allocated:  { I: CheckCircle2, c: 'text-status-success',    bg: 'bg-status-success-bg',    l: 'Allocated' },
  disputed:   { I: AlertTriangle, c: 'text-status-warning',   bg: 'bg-status-warning-bg',    l: 'Disputed' },
  overridden: { I: XCircle,      c: 'text-cvs-purple-600',    bg: 'bg-cvs-purple-50',        l: 'Overridden' },
};
const OUT_L: Record<string, string> = { converted: 'Converted', no_response: 'No Response', returned: 'Returned', pending: 'Pending' };
const OUT_C: Record<string, string> = { converted: '#0d8a4a', no_response: '#c9233a', returned: '#c27800', pending: '#9ca3b8' };

export default function AllocationPage() {
  const [sel, setSel] = useState<LeadEvent | null>(null);
  const [filt, setFilt] = useState('');

  const list = useMemo(() => filt ? leads.filter(l => l.allocationStatus === filt) : leads, [filt]);

  const dist = useMemo(() => {
    const m: Record<string, number> = {};
    leads.filter(l => l.allocatedBrokerId).forEach(l => { m[l.allocatedBrokerId!] = (m[l.allocatedBrokerId!] || 0) + 1; });
    return Object.entries(m).map(([id, n]) => { const b = brokers.find(x => x.id === id); return { name: b?.name?.split(' ')[0] || id, count: n }; }).sort((a, b) => b.count - a.count);
  }, []);

  const oc = useMemo(() => {
    const c = { converted: 0, no_response: 0, returned: 0, pending: 0 };
    leads.forEach(l => { if (l.outcome) c[l.outcome]++; });
    return c;
  }, []);

  return (
    <div className="p-5 space-y-4 max-w-[1440px] mx-auto">
      <div>
        <h1 className="text-lg font-bold text-ink-primary">Lead & Event Allocation</h1>
        <p className="text-[12px] text-ink-tertiary mt-0.5">Review allocation decisions, eligibility criteria, and ensure fair distribution.</p>
      </div>

      {/* status cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {(Object.entries(STAT) as [AllocationStatus, typeof STAT[AllocationStatus]][]).map(([k, v]) => {
          const n = leads.filter(l => l.allocationStatus === k).length;
          return (
            <button key={k} onClick={() => setFilt(filt === k ? '' : k)}
              className={`focus-ring flex items-center gap-3 p-3 rounded-xl border transition-all ${filt === k ? 'border-cvs-purple-300 bg-cvs-purple-50 shadow-xs' : 'border-line-subtle bg-surface-primary hover:shadow-xs'}`}>
              <v.I className={`w-5 h-5 ${v.c}`} />
              <div className="text-left"><div className="text-lg font-extrabold text-ink-primary">{n}</div><div className="text-[10px] text-ink-tertiary font-medium">{v.l}</div></div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* queue */}
        <div className="xl:col-span-2 bg-surface-primary rounded-xl border border-line-subtle overflow-hidden">
          <div className="px-4 py-2.5 border-b border-line-subtle"><h3 className="text-[12px] font-semibold text-ink-primary">Allocation Queue</h3></div>
          <div className="divide-y divide-line-subtle/60">
            {list.map(le => {
              const s = STAT[le.allocationStatus]; const on = sel?.id === le.id;
              const br = le.allocatedBrokerId ? brokers.find(b => b.id === le.allocatedBrokerId) : null;
              return (
                <div key={le.id} className={on ? 'bg-cvs-purple-50/30' : ''}>
                  <button onClick={() => setSel(on ? null : le)}
                    className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-surface-hover transition-colors">
                    <s.I className={`w-4 h-4 ${s.c} shrink-0`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[12px] font-semibold text-ink-primary truncate">{le.name}</span>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${le.type === 'lead' ? 'bg-status-info-bg text-status-info' : 'bg-cvs-purple-50 text-cvs-purple-600'}`}>{le.type}</span>
                      </div>
                      <div className="text-[10px] text-ink-placeholder mt-0.5">{le.geo} · {le.createdDate}{br && <> · → {br.name}</>}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {le.outcome && <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: OUT_C[le.outcome] + '14', color: OUT_C[le.outcome] }}>{OUT_L[le.outcome]}</span>}
                      {on ? <ChevronUp className="w-3.5 h-3.5 text-ink-placeholder" /> : <ChevronDown className="w-3.5 h-3.5 text-ink-placeholder" />}
                    </div>
                  </button>
                  {on && (
                    <div className="px-4 pb-4 space-y-2.5">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="p-3 bg-surface-secondary rounded-lg">
                          <div className="text-[10px] font-semibold text-ink-placeholder mb-1.5">Eligibility Rules</div>
                          {le.eligibilityRules.map(r => <div key={r} className="flex items-center gap-1 text-[10px] text-ink-secondary"><CheckCircle2 className="w-3 h-3 text-status-success" />{r.replace(/_/g, ' ')}</div>)}
                        </div>
                        <div className="p-3 bg-surface-secondary rounded-lg">
                          <div className="text-[10px] font-semibold text-ink-placeholder mb-1.5">Reason Codes</div>
                          <div className="flex flex-wrap gap-1">
                            {le.reasonCodes.length ? le.reasonCodes.map(c => <span key={c} className="px-1.5 py-0.5 bg-surface-primary rounded text-[9px] font-mono text-ink-tertiary border border-line-subtle">{c}</span>) : <span className="text-[10px] text-ink-placeholder">No decision yet</span>}
                          </div>
                        </div>
                      </div>
                      {br && (
                        <div className="p-3 bg-surface-secondary rounded-lg">
                          <div className="text-[10px] font-semibold text-ink-placeholder mb-1">Allocated To</div>
                          <div className="flex items-center gap-2">
                            <span className="text-[12px] font-semibold text-ink-primary">{br.name}</span>
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold" style={{ background: SEGMENT_CONFIG[br.segment].bg, color: SEGMENT_CONFIG[br.segment].color }}>{SEGMENT_CONFIG[br.segment].label}</span>
                            <span className="text-[10px] text-ink-placeholder">{br.geos.join(', ')}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* fairness + outcomes */}
        <div className="space-y-4">
          <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
            <h3 className="text-[12px] font-semibold text-ink-primary mb-1">Allocation Distribution</h3>
            <p className="text-[10px] text-ink-placeholder mb-3">Allocation count per broker — ensures fair distribution.</p>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={dist} layout="vertical" margin={{ top: 0, right: 8, bottom: 0, left: 50 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf2" />
                <XAxis type="number" tick={{ fontSize: 9, fill: '#9ca3b8' }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fill: '#6e7590' }} width={50} />
                <Tooltip contentStyle={{ fontSize: 10, borderRadius: 6 }} />
                <Bar dataKey="count" name="Allocations" fill="#6b21d6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
            <h3 className="text-[12px] font-semibold text-ink-primary mb-3">Outcome Tracking</h3>
            <div className="space-y-2">
              {(Object.entries(oc) as [string, number][]).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between">
                  <span className="text-[11px] text-ink-secondary capitalize">{k.replace('_', ' ')}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-20 h-[5px] bg-surface-tertiary rounded-full overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(v / leads.length) * 100}%`, background: OUT_C[k] }} /></div>
                    <span className="text-[10px] font-semibold text-ink-primary w-4 text-right">{v}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
