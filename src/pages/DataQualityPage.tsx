import { useState } from 'react';
import { ShieldAlert, ShieldCheck, ShieldQuestion, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import { ConfidenceIndicator } from '../components/DataQualityBadges';
import { dataQualityIssues, brokers } from '../data/mockData';

const CAT = { broker_data: { l: 'Broker Data', c: 'text-status-info', bg: 'bg-status-info-bg' }, production_data: { l: 'Production', c: 'text-cvs-purple-600', bg: 'bg-cvs-purple-50' }, network_data: { l: 'Network', c: 'text-seg-new', bg: 'bg-[#e6f6fc]' }, provider_data: { l: 'Provider', c: 'text-status-warning', bg: 'bg-status-warning-bg' } };
const STAT = { open: { l: 'Open', I: AlertTriangle, cls: 'text-status-danger bg-status-danger-bg border-status-danger/20' }, acknowledged: { l: 'Ack', I: Clock, cls: 'text-status-warning bg-status-warning-bg border-status-warning/20' }, resolving: { l: 'Resolving', I: Clock, cls: 'text-status-info bg-status-info-bg border-status-info/20' }, resolved: { l: 'Resolved', I: CheckCircle2, cls: 'text-status-success bg-status-success-bg border-status-success/20' } };

export default function DataQualityPage() {
  const [fSev, setFSev] = useState('');
  const [fCat, setFCat] = useState('');
  const [exp, setExp] = useState<string | null>(null);

  const list = dataQualityIssues.filter(i => (!fSev || i.severity === fSev) && (!fCat || i.category === fCat));
  const withFlags = brokers.filter(b => b.riskSignals.dataQualityFlags.length > 0);
  const clean = brokers.length - withFlags.length;
  const overall = Math.round((clean / brokers.length) * 100);

  const cats = (Object.keys(CAT) as (keyof typeof CAT)[]).map(k => {
    const open = dataQualityIssues.filter(i => i.category === k && i.status !== 'resolved');
    const aff = new Set(open.flatMap(i => i.affectedBrokerIds)).size;
    return { key: k, ...CAT[k], score: Math.max(0, Math.round(100 - (aff / brokers.length) * 100)), issues: open.length };
  });

  return (
    <div className="p-5 space-y-4 max-w-[1440px] mx-auto">
      <div>
        <h1 className="text-lg font-bold text-ink-primary">Data Quality & Integrity</h1>
        <p className="text-[12px] text-ink-tertiary mt-0.5">Monitor data reliability, identify gaps, and understand metric impact.</p>
      </div>

      {/* scores */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
        <div className="bg-surface-primary rounded-xl border border-line-subtle p-4 text-center">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-ink-placeholder mb-1">Overall</div>
          <div className={`text-3xl font-extrabold ${overall >= 80 ? 'text-status-success' : overall >= 50 ? 'text-status-warning' : 'text-status-danger'}`}>{overall}%</div>
          <ConfidenceIndicator score={overall} />
        </div>
        {cats.map(c => (
          <button key={c.key} onClick={() => setFCat(fCat === c.key ? '' : c.key)}
            className={`focus-ring bg-surface-primary rounded-xl border p-4 text-center transition-all ${fCat === c.key ? 'border-cvs-purple-300 bg-cvs-purple-50 shadow-xs' : 'border-line-subtle hover:shadow-xs'}`}>
            <div className="text-[9px] font-semibold uppercase tracking-wider text-ink-placeholder mb-1">{c.l}</div>
            <div className={`text-2xl font-extrabold ${c.score >= 80 ? 'text-status-success' : c.score >= 50 ? 'text-status-warning' : 'text-status-danger'}`}>{c.score}%</div>
            {c.issues > 0 && <div className="text-[9px] text-status-danger font-semibold mt-0.5">{c.issues} open</div>}
          </button>
        ))}
      </div>

      {/* filters */}
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-semibold text-ink-placeholder">Severity:</span>
        {['high', 'medium', 'low'].map(s => (
          <button key={s} onClick={() => setFSev(fSev === s ? '' : s)}
            className={`focus-ring px-2 py-[3px] rounded-full text-[10px] font-semibold border transition-colors
              ${fSev === s ? 'border-cvs-purple-300 bg-cvs-purple-50 text-cvs-purple-700' : 'border-line-subtle bg-surface-primary text-ink-tertiary hover:border-line-default'}`}>
            {s[0].toUpperCase() + s.slice(1)}
          </button>
        ))}
        {(fSev || fCat) && <button onClick={() => { setFSev(''); setFCat(''); }} className="text-[10px] text-cvs-purple-600 hover:text-cvs-purple-800 font-semibold ml-2">Clear</button>}
      </div>

      {/* issues */}
      <div className="bg-surface-primary rounded-xl border border-line-subtle overflow-hidden">
        <div className="px-4 py-2.5 border-b border-line-subtle"><h3 className="text-[12px] font-semibold text-ink-primary">Issues <span className="font-normal text-ink-placeholder">({list.length})</span></h3></div>
        <div className="divide-y divide-line-subtle/60">
          {!list.length && (
            <div className="p-8 text-center"><ShieldCheck className="w-7 h-7 text-status-success mx-auto mb-2" /><p className="text-[12px] text-ink-placeholder">Data quality looks good! No issues match your filters.</p></div>
          )}
          {list.map(iss => {
            const cat = CAT[iss.category]; const st = STAT[iss.status]; const on = exp === iss.id;
            return (
              <div key={iss.id}>
                <button onClick={() => setExp(on ? null : iss.id)} className="w-full px-4 py-3 flex items-start gap-3 text-left hover:bg-surface-hover transition-colors">
                  <div className={`p-1.5 rounded-lg ${iss.severity === 'high' ? 'bg-status-danger-bg' : iss.severity === 'medium' ? 'bg-status-warning-bg' : 'bg-surface-tertiary'}`}>
                    <ShieldAlert className={`w-4 h-4 ${iss.severity === 'high' ? 'text-status-danger' : iss.severity === 'medium' ? 'text-status-warning' : 'text-ink-placeholder'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[12px] font-semibold text-ink-primary">{iss.description}</span>
                      <span className={`text-[8px] px-1.5 py-0.5 rounded-full font-bold ${cat.bg} ${cat.c}`}>{cat.l}</span>
                    </div>
                    <div className="flex items-center gap-2.5 mt-1 text-[10px] text-ink-placeholder">
                      <span>{iss.affectedBrokerCount} affected</span>
                      <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border text-[9px] font-bold ${st.cls}`}><st.I className="w-3 h-3" />{st.l}</span>
                    </div>
                  </div>
                </button>
                {on && (
                  <div className="px-4 pb-4 pl-12 space-y-2">
                    <div className="p-3 bg-surface-secondary rounded-lg text-[11px]"><div className="font-semibold text-ink-secondary mb-0.5">Impact</div><p className="text-ink-tertiary">{iss.impactDescription}</p></div>
                    <div className="p-3 bg-surface-secondary rounded-lg text-[11px]">
                      <div className="font-semibold text-ink-secondary mb-1">Affected Brokers ({iss.affectedBrokerCount})</div>
                      <div className="flex flex-wrap gap-1">
                        {iss.affectedBrokerIds.slice(0, 8).map(id => { const b = brokers.find(x => x.id === id); return <span key={id} className="px-1.5 py-0.5 bg-surface-primary rounded border border-line-subtle text-ink-secondary text-[10px]">{b?.name || id}</span>; })}
                        {iss.affectedBrokerIds.length > 8 && <span className="text-[10px] text-ink-placeholder">+{iss.affectedBrokerIds.length - 8} more</span>}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* flagged brokers */}
      <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
        <h3 className="text-[12px] font-semibold text-ink-primary mb-3">Brokers with Data Flags</h3>
        {!withFlags.length ? <p className="text-[12px] text-ink-placeholder">All brokers have complete data profiles.</p> : (
          <div className="space-y-1">
            {withFlags.map(b => (
              <div key={b.id} className="flex items-center justify-between px-3 py-2 bg-surface-secondary rounded-lg text-[11px]">
                <div className="flex items-center gap-2"><ShieldQuestion className="w-3 h-3 text-status-warning" /><span className="font-semibold text-ink-primary">{b.name}</span></div>
                <div className="flex gap-1">{b.riskSignals.dataQualityFlags.map(f => <span key={f} className="px-1.5 py-0.5 bg-surface-primary rounded border border-status-warning/20 text-status-warning text-[9px] font-medium">{f.replace(/_/g, ' ')}</span>)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
