import { AlertTriangle, AlertCircle, Info, X, ChevronDown, ChevronUp, ExternalLink, Bell } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../hooks/useAppState';

const SEV = {
  critical: { Icon: AlertTriangle, accent: 'border-l-status-danger',  badge: 'bg-status-danger-bg text-status-danger',    iconColor: 'text-status-danger' },
  warning:  { Icon: AlertCircle,   accent: 'border-l-status-warning', badge: 'bg-status-warning-bg text-status-warning',  iconColor: 'text-status-warning' },
  info:     { Icon: Info,          accent: 'border-l-status-info',    badge: 'bg-status-info-bg text-status-info',        iconColor: 'text-status-info' },
};

export default function AlertsCenter({ max = 4 }: { max?: number }) {
  const { alerts, dismissAlert } = useAppState();
  const navigate = useNavigate();
  const [open, setOpen] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const active = alerts.filter(a => !a.dismissed);
  const visible = showAll ? active : active.slice(0, max);

  if (!active.length) return (
    <div className="flex items-center gap-2 bg-status-success-bg text-status-success rounded-xl border border-line-subtle px-4 py-3 text-[12px] font-medium">
      <Bell className="w-4 h-4" /> No active alerts — your portfolio looks healthy.
    </div>
  );

  return (
    <div className="space-y-1.5" role="region" aria-label="Alerts" aria-live="polite">
      <div className="flex items-center justify-between">
        <h3 className="text-[12px] font-semibold text-ink-secondary">Alerts <span className="font-normal text-ink-placeholder">({active.length})</span></h3>
      </div>
      {visible.map(a => {
        const s = SEV[a.severity];
        const exp = open === a.id;
        return (
          <div key={a.id} className={`bg-surface-primary rounded-lg border border-line-subtle border-l-[3px] ${s.accent} transition-shadow hover:shadow-xs`} role="alert">
            <div className="flex items-start gap-2 px-3 py-2.5">
              <s.Icon className={`w-4 h-4 mt-0.5 shrink-0 ${s.iconColor}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[12px] font-semibold text-ink-primary">{a.title}</span>
                  <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full ${s.badge}`}>{a.severity}</span>
                </div>
                <p className="text-[11px] text-ink-tertiary mt-0.5 leading-relaxed">{a.description}</p>
                {exp && (
                  <div className="mt-2 space-y-2">
                    <div className="flex flex-wrap gap-1">
                      {a.reasonCodes.map(c => <span key={c} className="px-1.5 py-0.5 bg-surface-tertiary rounded text-[9px] font-mono text-ink-tertiary border border-line-subtle">{c}</span>)}
                    </div>
                    {a.brokerId && (
                      <button onClick={() => navigate(`/broker/${a.brokerId}`)}
                        className="focus-ring inline-flex items-center gap-1 text-[11px] text-cvs-purple-600 hover:text-cvs-purple-800 font-medium">
                        View Broker Detail <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                <button onClick={() => setOpen(exp ? null : a.id)} className="focus-ring p-1 rounded-md hover:bg-surface-hover text-ink-placeholder" aria-label={exp ? 'Collapse' : 'Expand'}>
                  {exp ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
                <button onClick={() => dismissAlert(a.id)} className="focus-ring p-1 rounded-md hover:bg-surface-hover text-ink-placeholder" aria-label="Dismiss">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
      {active.length > max && (
        <button onClick={() => setShowAll(s => !s)} className="w-full text-center text-[11px] text-cvs-purple-600 hover:text-cvs-purple-800 font-medium py-1">
          {showAll ? 'Show fewer' : `Show ${active.length - max} more`}
        </button>
      )}
    </div>
  );
}
