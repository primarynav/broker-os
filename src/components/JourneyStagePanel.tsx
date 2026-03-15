import type { Broker } from '../types';
import { ArrowRight } from 'lucide-react';
import {
  getJourneyStageLabel,
  JOURNEY_STAGE_LABEL_CONFIG,
  JOURNEY_STAGE_LABEL_TO_INTERNAL,
  type JourneyStageLabel,
} from '../data/classificationLayer';

const ORDER: JourneyStageLabel[] = ['Onboarding', 'Growing', 'Stable', 'At Risk'];

interface Props { brokers: Broker[]; selected: JourneyStageLabel | null; onSelect: (s: JourneyStageLabel | null) => void; }

export default function JourneyStagePanel({ brokers, selected, onSelect }: Props) {
  const counts = ORDER.map(label => ({
    label,
    count: brokers.filter(b => getJourneyStageLabel(b.journeyStage) === label).length,
    cfg: JOURNEY_STAGE_LABEL_CONFIG[label],
  }));
  const max = Math.max(...counts.map(c => c.count), 1);

  return (
    <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
      <h3 className="text-[13px] font-semibold text-ink-primary mb-4">Broker Journey Stages</h3>
      <p className="text-[10px] text-ink-placeholder mb-3">Classification Layer — standardized performance language</p>

      <div className="flex items-end gap-1" role="tablist" aria-label="Journey stages">
        {counts.map((c, i) => {
          const on = selected === c.label;
          return (
            <div key={c.label} className="flex items-center flex-1">
              <button role="tab" aria-selected={on}
                onClick={() => onSelect(on ? null : c.label)}
                className={`focus-ring w-full rounded-xl p-3 text-center transition-all border-2
                  ${on ? 'shadow-md scale-[1.02]' : 'hover:shadow-xs'}`}
                style={{
                  borderColor: on ? c.cfg.color : 'transparent',
                  background: on ? c.cfg.color + '10' : 'var(--color-surface-tertiary)',
                }}>
                <div className="mx-auto rounded-full mb-2 transition-all"
                  style={{ background: c.cfg.color, width: `${Math.max((c.count / max) * 100, 24)}%`, minWidth: 20, height: 6, opacity: on ? 1 : 0.45 }} />
                <div className="text-lg font-extrabold leading-none" style={{ color: c.cfg.color }}>{c.count}</div>
                <div className="text-[10px] font-semibold text-ink-secondary mt-1">{c.cfg.label}</div>
              </button>
              {i < counts.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-line-default shrink-0 mx-0.5" />}
            </div>
          );
        })}
      </div>

      {selected && (() => {
        const internalStages = JOURNEY_STAGE_LABEL_TO_INTERNAL[selected];
        const matched = brokers.filter(b => internalStages.includes(b.journeyStage));
        const cfg = JOURNEY_STAGE_LABEL_CONFIG[selected];
        return (
          <div className="mt-4 p-3 rounded-xl border border-line-subtle bg-surface-secondary" role="tabpanel">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: cfg.color }} />
              <span className="text-[12px] font-semibold text-ink-primary">{cfg.label}</span>
            </div>
            <p className="text-[11px] text-ink-tertiary mb-3">
              {selected === 'Stable' ? 'Meeting targets consistently with solid retention.' : selected === 'At Risk' ? 'Metrics trending down — needs active intervention.' : selected === 'Growing' ? 'Building book of business, developing consistent sales cadence.' : 'New brokers completing initial training and certification.'}
            </p>
            <div className="text-[10px] font-semibold text-ink-placeholder mb-1">
              Brokers in stage ({matched.length})
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto">
              {matched.map(b => (
                <div key={b.id} className="flex items-center justify-between px-2 py-1.5 bg-surface-primary rounded-lg border border-line-subtle text-[11px]">
                  <span className="font-medium text-ink-primary">{b.name}</span>
                  <span className="text-ink-placeholder">{b.kpis.avgNewSales.current.toFixed(0)} sales · {b.kpis.lapseRate.current.toFixed(1)}% lapse</span>
                </div>
              ))}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
