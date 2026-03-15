import { Search, SlidersHorizontal } from 'lucide-react';
import type { Segment } from '../types';
import { SEGMENT_CONFIG } from '../data/mockData';
import {
  CLASSIFICATION_OPTIONS,
  type ContributionTier,
  type JourneyStageLabel,
  type RiskTier,
  type PerformanceVsNorm,
} from '../data/classificationLayer';

/** Filter state using Classification Layer labels. */
export interface FilterState {
  search: string;
  segments: Segment[];
  contributionTiers: ContributionTier[];
  journeyStages: JourneyStageLabel[];
  riskTiers: RiskTier[];
  performanceVsNorm: PerformanceVsNorm[];
  geo: string;
}

export const INITIAL_FILTERS: FilterState = {
  search: '',
  segments: [],
  contributionTiers: [],
  journeyStages: [],
  riskTiers: [],
  performanceVsNorm: [],
  geo: '',
};

function Chips<T extends string>({ label, options, selected, onChange }: {
  label: string; options: { value: T; label: string; dot?: string }[]; selected: T[];
  onChange: (v: T[]) => void;
}) {
  return (
    <div>
      <span className="block text-[10px] font-semibold uppercase tracking-wider text-ink-placeholder mb-1">{label}</span>
      <div className="flex flex-wrap gap-1">
        {options.map(o => {
          const on = selected.includes(o.value);
          return (
            <button key={o.value}
              onClick={() => onChange(on ? selected.filter(x => x !== o.value) : [...selected, o.value])}
              className={`focus-ring inline-flex items-center gap-1 px-2 py-[3px] rounded-full text-[11px] font-medium border transition-colors
                ${on ? 'border-cvs-purple-300 bg-cvs-purple-50 text-cvs-purple-700' : 'border-line-subtle bg-surface-primary text-ink-tertiary hover:border-line-default hover:text-ink-secondary'}`}
              aria-pressed={on}
            >
              {o.dot && <span className="w-[7px] h-[7px] rounded-full shrink-0" style={{ background: o.dot }} />}
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface Props { filters: FilterState; onChange: (f: FilterState) => void; geoOptions: string[]; showRisk?: boolean; }

export default function FilterBar({ filters, onChange, geoOptions, showRisk = true }: Props) {
  const active = filters.search || filters.segments.length || filters.contributionTiers.length ||
    filters.journeyStages.length || filters.riskTiers.length || filters.performanceVsNorm.length || filters.geo;
  return (
    <div className="bg-surface-primary rounded-xl border border-line-subtle p-3 space-y-2.5" role="search" aria-label="Filter brokers">
      <div className="flex items-center gap-2">
        <SlidersHorizontal className="w-3.5 h-3.5 text-ink-placeholder" />
        <span className="text-[11px] font-semibold text-ink-secondary">Classification Layer — Filters</span>
        {active && <button onClick={() => onChange(INITIAL_FILTERS)} className="ml-auto text-[11px] text-cvs-purple-600 hover:text-cvs-purple-800 font-medium">Clear all</button>}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[170px]">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-ink-placeholder mb-1">Search</span>
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-placeholder" />
            <input type="text" value={filters.search}
              onChange={e => onChange({ ...filters, search: e.target.value })}
              placeholder="Broker name…"
              className="focus-ring w-full pl-7 pr-2 py-[5px] border border-line-subtle rounded-lg text-[12px] bg-surface-primary text-ink-primary placeholder:text-ink-placeholder"
              aria-label="Search brokers by name"
            />
          </div>
        </div>

        <Chips label="Segment"
          options={(['A','B','C','D','F'] as Segment[]).map(s => ({ value: s, label: SEGMENT_CONFIG[s].label, dot: SEGMENT_CONFIG[s].color }))}
          selected={filters.segments} onChange={segments => onChange({ ...filters, segments })} />

        <Chips label="Contribution Tier"
          options={CLASSIFICATION_OPTIONS.contributionTier.map(o => ({ value: o.value, label: o.label, dot: o.color }))}
          selected={filters.contributionTiers} onChange={v => onChange({ ...filters, contributionTiers: v })} />

        <Chips label="Journey Stage"
          options={CLASSIFICATION_OPTIONS.journeyStage.map(o => ({ value: o.value, label: o.label, dot: o.color }))}
          selected={filters.journeyStages} onChange={v => onChange({ ...filters, journeyStages: v })} />

        {showRisk && (
          <Chips label="Risk Tier"
            options={CLASSIFICATION_OPTIONS.riskTier.map(o => ({ value: o.value, label: o.label, dot: o.color }))}
            selected={filters.riskTiers} onChange={v => onChange({ ...filters, riskTiers: v })} />
        )}

        <Chips label="Performance vs. Norm"
          options={CLASSIFICATION_OPTIONS.performanceVsNorm.map(o => ({ value: o.value, label: o.label, dot: o.color }))}
          selected={filters.performanceVsNorm} onChange={v => onChange({ ...filters, performanceVsNorm: v })} />

        <div>
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-ink-placeholder mb-1">Geo</span>
          <select value={filters.geo} onChange={e => onChange({ ...filters, geo: e.target.value })}
            className="focus-ring px-2 py-[5px] border border-line-subtle rounded-lg text-[12px] bg-surface-primary text-ink-primary" aria-label="Filter by geography">
            <option value="">All</option>
            {geoOptions.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}
