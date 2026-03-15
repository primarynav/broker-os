import { useMemo, useState, useCallback } from 'react';
import {
  MapPin, Navigation, Calendar, Download, Building2,
  ExternalLink, Car, Clock, ChevronRight, Users, Star, Check,
  MapPinned, Route, X, Locate,
} from 'lucide-react';
import RiskBadge from '../components/RiskBadge';
import OfficeMap, { type MapMarker } from '../components/OfficeMap';
import MeetingModal from '../components/MeetingModal';
import USMap, { REGION_COLORS } from '../components/USMap';
import { brokers } from '../data/mockData';
import {
  getOptimalOfficeForBrokers, getGoogleMapsDirectionsUrl,
  type AetnaOffice, type OfficeResult,
} from '../data/aetnaOffices';

const REGION_POS: Record<string, { x: number; y: number }> = {
  'Northeast':    { x: 858, y: 148 },
  'Mid-Atlantic': { x: 810, y: 256 },
  'Southeast':    { x: 680, y: 420 },
  'Midwest':      { x: 540, y: 180 },
  'Southwest':    { x: 340, y: 380 },
  'West Coast':   { x: 120, y: 240 },
};

const BROKER_MAP_COLORS: Record<string, string> = {
  'Northeast': '#6b21d6', 'Mid-Atlantic': '#9370ff', 'Southeast': '#1a6dcc',
  'Midwest': '#0c7faa', 'Southwest': '#c27800', 'West Coast': '#0d8a4a',
};

function formatDrive(mins: number): string {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export default function TripPlanner() {
  const [selC, setSelC] = useState<string | null>(null);
  const [selectedBrokers, setSelectedBrokers] = useState<Set<string>>(new Set());
  const [searchTriggered, setSearchTriggered] = useState(false);
  const [rankedOffices, setRankedOffices] = useState<OfficeResult[]>([]);
  const [selectedOffice, setSelectedOffice] = useState<AetnaOffice | null>(null);
  const [centroid, setCentroid] = useState<{ lat: number; lng: number } | null>(null);
  const [showMeetingModal, setShowMeetingModal] = useState(false);

  const clusters = useMemo(() => {
    const hi = brokers.filter(b => b.priorityScore > 35).sort((a, b) => b.priorityScore - a.priorityScore);
    const grp: Record<string, typeof brokers> = {};
    hi.forEach(b => { const g = b.geos[0]; (grp[g] ??= []).push(b); });
    return Object.entries(grp).map(([geo, bs], i) => ({
      id: `c-${i}`,
      label: geo,
      brokers: bs,
      impact: Math.round(bs.reduce((s, b) => s + b.priorityScore, 0) / bs.length),
      pos: REGION_POS[geo] ?? { x: 350, y: 140 },
    })).sort((a, b) => b.impact - a.impact);
  }, []);

  const cur = clusters.find(c => c.id === selC);
  const highlightRegion = cur?.label ?? null;

  const handleRegionClick = useCallback((region: string) => {
    const match = clusters.find(c => c.label === region);
    if (match) {
      const next = selC === match.id ? null : match.id;
      setSelC(next);
      if (!next) {
        setSelectedBrokers(new Set());
        resetSearch();
      }
    }
  }, [clusters, selC]);

  function toggleBroker(id: string) {
    setSelectedBrokers(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
    setSearchTriggered(false);
  }

  function selectAllBrokers() {
    if (!cur) return;
    const allIds = cur.brokers.map(b => b.id);
    const allSelected = allIds.every(id => selectedBrokers.has(id));
    setSelectedBrokers(allSelected ? new Set() : new Set(allIds));
    setSearchTriggered(false);
  }

  function resetSearch() {
    setSearchTriggered(false);
    setRankedOffices([]);
    setSelectedOffice(null);
    setCentroid(null);
  }

  const activeBrokerList = useMemo(() => {
    if (!cur) return [];
    return selectedBrokers.size > 0
      ? cur.brokers.filter(b => selectedBrokers.has(b.id))
      : cur.brokers;
  }, [cur, selectedBrokers]);

  function findOptimalLocation() {
    if (activeBrokerList.length === 0) return;
    const coords = activeBrokerList.map(b => ({ lat: b.lat, lng: b.lng }));
    const result = getOptimalOfficeForBrokers(coords);
    setCentroid(result.centroid);
    setRankedOffices(result.ranked);
    setSelectedOffice(result.ranked[0]?.office ?? null);
    setSearchTriggered(true);
  }

  const mapMarkers: MapMarker[] = useMemo(() => {
    if (!searchTriggered || !cur) return [];
    return activeBrokerList.map(b => ({
      lat: b.lat,
      lng: b.lng,
      label: b.name,
      detail: `${b.address}, ${b.city}, ${b.state} ${b.zip}`,
      color: BROKER_MAP_COLORS[b.geos[0]] ?? '#6b21d6',
      type: 'broker' as const,
    }));
  }, [searchTriggered, cur, activeBrokerList]);

  const canSearch = cur && activeBrokerList.length > 0;

  return (
    <div className="p-5 space-y-4 max-w-[1440px] mx-auto">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-lg font-bold text-ink-primary">Trip Planner</h1>
          <p className="text-[12px] text-ink-tertiary mt-0.5">
            Select brokers to visit and find the closest Aetna office for your meeting.
          </p>
        </div>
        <button className="focus-ring inline-flex items-center gap-1.5 px-3 py-1.5 bg-cvs-purple-600 text-white rounded-lg text-[12px] font-semibold hover:bg-cvs-purple-700">
          <Download className="w-3.5 h-3.5" /> Export Itinerary
        </button>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-2 text-[11px]">
        <StepPill n={1} label="Select Region" active={!selC} done={!!selC} />
        <ChevronRight className="w-3.5 h-3.5 text-ink-placeholder" />
        <StepPill n={2} label="Pick Brokers" active={!!selC && !searchTriggered} done={searchTriggered} />
        <ChevronRight className="w-3.5 h-3.5 text-ink-placeholder" />
        <StepPill n={3} label="Find Office" active={searchTriggered} done={false} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* ═══ Left: Map + legend ═══ */}
        <div className="xl:col-span-2 space-y-4">
          <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[12px] font-semibold text-ink-primary">Geo Cluster View</h3>
              {cur && (
                <button onClick={() => { setSelC(null); setSelectedBrokers(new Set()); resetSearch(); }}
                  className="text-[10px] text-cvs-purple-600 hover:text-cvs-purple-800 font-semibold flex items-center gap-1">
                  <X className="w-3 h-3" /> Clear Selection
                </button>
              )}
            </div>
            <div className="flex gap-4">
              <div className="relative rounded-lg border border-line-subtle overflow-hidden bg-[#fafbfe] flex-1 max-w-[65%]">
                <USMap highlightRegion={highlightRegion} onRegionClick={handleRegionClick} />
                <svg viewBox="0 0 960 600" className="absolute inset-0 w-full h-full pointer-events-none">
                  {clusters.map(c => {
                    const on = selC === c.id;
                    const color = REGION_COLORS[c.label] ?? '#6b21d6';
                    const r = Math.max(18, Math.min(c.brokers.length * 4 + 12, 36));
                    return (
                      <g key={c.id} className="pointer-events-auto cursor-pointer" onClick={() => handleRegionClick(c.label)}
                        style={{ filter: on ? 'drop-shadow(0 2px 6px rgba(0,0,0,0.2))' : 'drop-shadow(0 1px 3px rgba(0,0,0,0.12))' }}>
                        {on && <circle cx={c.pos.x} cy={c.pos.y} r={r + 8} fill="none" stroke={color} strokeWidth="2" opacity="0.3">
                          <animate attributeName="r" from={r + 4} to={r + 16} dur="1.5s" repeatCount="indefinite" />
                          <animate attributeName="opacity" from="0.4" to="0" dur="1.5s" repeatCount="indefinite" />
                        </circle>}
                        <circle cx={c.pos.x} cy={c.pos.y} r={r} fill={on ? color : '#ffffff'} stroke={color} strokeWidth={on ? 3 : 2} />
                        <text x={c.pos.x} y={c.pos.y + 1} textAnchor="middle" dominantBaseline="central" fontSize="16" fontWeight="700" fill={on ? '#ffffff' : color}>{c.brokers.length}</text>
                        <text x={c.pos.x} y={c.pos.y + r + 16} textAnchor="middle" fontSize="12" fontWeight="600" fill={on ? color : '#6e7590'}>{c.label}</text>
                        <rect x={c.pos.x + r - 6} y={c.pos.y - r - 4} width="30" height="16" rx="8" fill={color} />
                        <text x={c.pos.x + r + 9} y={c.pos.y - r + 5} textAnchor="middle" dominantBaseline="central" fontSize="10" fontWeight="700" fill="#fff">{c.impact}</text>
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="flex flex-col justify-center gap-3 shrink-0">
                <p className="text-[10px] font-semibold text-ink-secondary uppercase tracking-wider mb-0.5">Regions</p>
                {Object.entries(REGION_COLORS).map(([name, color]) => {
                  const c = clusters.find(cl => cl.label === name);
                  return (
                    <button key={name} onClick={() => handleRegionClick(name)}
                      className={`flex items-center gap-2 text-[11px] font-medium px-2 py-1.5 rounded-md transition-colors text-left ${highlightRegion === name ? 'bg-surface-active text-ink-primary' : 'text-ink-tertiary hover:text-ink-primary hover:bg-surface-hover'}`}>
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />
                      <span className="flex-1">{name}</span>
                      {c && <span className="text-[10px] text-ink-placeholder">{c.brokers.length}</span>}
                    </button>
                  );
                })}
                <div className="border-t border-line-subtle pt-2 mt-1 space-y-1.5 text-[10px] text-ink-placeholder">
                  <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> Circle = broker count</span>
                  <span className="flex items-center gap-1"><Navigation className="w-3 h-3" /> Badge = avg impact</span>
                </div>
              </div>
            </div>
          </div>

          {/* ═══ Recommended office result ═══ */}
          {searchTriggered && selectedOffice && (
            <div className="bg-surface-primary rounded-xl border border-line-subtle overflow-hidden">
              <div className="px-4 py-3 border-b border-line-subtle bg-gradient-to-r from-cvs-purple-50 to-surface-primary flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-cvs-purple-600" />
                  <h3 className="text-[13px] font-bold text-cvs-purple-700">Recommended Meeting Location</h3>
                </div>
                <span className="text-[10px] text-ink-placeholder">
                  Based on {activeBrokerList.length} selected broker{activeBrokerList.length !== 1 ? 's' : ''}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-5 gap-0">
                {/* Office details */}
                <div className="lg:col-span-2 p-4 space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-start gap-2">
                      <Star className="w-4 h-4 text-cvs-purple-500 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-[14px] font-bold text-ink-primary">{selectedOffice.name}</div>
                        <div className="text-[11px] text-ink-secondary mt-0.5">{selectedOffice.address}</div>
                        <div className="text-[11px] text-ink-secondary">{selectedOffice.city}, {selectedOffice.state} {selectedOffice.zip}</div>
                        {selectedOffice.phone && (
                          <div className="text-[10px] text-ink-placeholder mt-0.5">{selectedOffice.phone}</div>
                        )}
                      </div>
                    </div>

                    {rankedOffices[0] && (() => {
                      const officeResult = rankedOffices.find(r => r.office.id === selectedOffice.id);
                      return (
                        <div className="flex flex-wrap gap-2 ml-6">
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-cvs-purple-50 text-cvs-purple-700 rounded-md text-[11px] font-semibold">
                            <Route className="w-3 h-3" /> {officeResult?.distanceMi ?? '—'} mi from center
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-surface-tertiary text-ink-secondary rounded-md text-[11px] font-semibold">
                            <Car className="w-3 h-3" /> ~{formatDrive(officeResult?.driveMins ?? 0)}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-surface-tertiary text-ink-secondary rounded-md text-[11px] font-medium capitalize">
                            {selectedOffice.type}
                          </span>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Action buttons */}
                  <div className="flex flex-col gap-2 ml-6">
                    {centroid && (
                      <a href={getGoogleMapsDirectionsUrl(centroid, selectedOffice)}
                        target="_blank" rel="noopener noreferrer"
                        className="focus-ring inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-cvs-purple-600 text-white rounded-lg text-[12px] font-semibold hover:bg-cvs-purple-700 transition-colors">
                        <ExternalLink className="w-3.5 h-3.5" /> Open in Google Maps
                      </a>
                    )}
                    <button
                      onClick={() => setShowMeetingModal(true)}
                      className="focus-ring inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-cvs-purple-200 text-cvs-purple-700 rounded-lg text-[11px] font-semibold hover:bg-cvs-purple-50 transition-colors">
                      <Calendar className="w-3.5 h-3.5" /> Schedule Meeting
                    </button>
                  </div>

                  {/* Brokers being visited */}
                  <div className="mt-2">
                    <p className="text-[10px] font-semibold text-ink-secondary uppercase tracking-wider mb-2 ml-6">
                      Brokers to visit
                    </p>
                    <div className="space-y-1 ml-6 max-h-[120px] overflow-y-auto">
                      {activeBrokerList.map(b => (
                        <div key={b.id} className="flex items-center gap-2 text-[10px] text-ink-secondary py-0.5">
                          <MapPin className="w-3 h-3 shrink-0" style={{ color: BROKER_MAP_COLORS[b.geos[0]] }} />
                          <span className="font-medium text-ink-primary">{b.name}</span>
                          <span className="text-ink-placeholder truncate">— {b.city}, {b.state}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Other offices */}
                  {rankedOffices.length > 1 && (
                    <div className="mt-3">
                      <p className="text-[10px] font-semibold text-ink-secondary uppercase tracking-wider mb-2 ml-6">
                        Other nearby offices
                      </p>
                      <div className="space-y-1 ml-6 max-h-[140px] overflow-y-auto">
                        {rankedOffices.filter(r => r.office.id !== selectedOffice.id).map(r => (
                          <button key={r.office.id}
                            onClick={() => setSelectedOffice(r.office)}
                            className="focus-ring w-full flex items-center justify-between p-2 rounded-lg border border-line-subtle hover:border-cvs-purple-200 hover:bg-surface-hover transition-all text-left">
                            <div className="flex items-center gap-2 min-w-0">
                              <MapPinned className="w-3.5 h-3.5 text-ink-placeholder shrink-0" />
                              <div className="truncate">
                                <div className="text-[11px] font-semibold text-ink-primary truncate">{r.office.name}</div>
                                <div className="text-[10px] text-ink-placeholder">{r.office.city}, {r.office.state}</div>
                              </div>
                            </div>
                            <div className="text-right shrink-0 ml-2">
                              <div className="text-[11px] font-bold text-ink-secondary">{r.distanceMi} mi</div>
                              <div className="text-[9px] text-ink-placeholder">{formatDrive(r.driveMins)}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Map */}
                <div className="lg:col-span-3 min-h-[420px] border-l border-line-subtle">
                  <OfficeMap
                    office={selectedOffice}
                    userCoords={centroid}
                    extraMarkers={mapMarkers}
                    className="w-full h-full"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ═══ Right sidebar ═══ */}
        <div className="space-y-3">
          {/* Find Office button */}
          <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
            <h4 className="text-[12px] font-semibold text-ink-primary mb-1 flex items-center gap-1.5">
              <Locate className="w-3.5 h-3.5 text-cvs-purple-600" /> Find Optimal Office
            </h4>
            <p className="text-[10px] text-ink-placeholder mb-3">
              {!cur
                ? 'Select a region cluster on the map, then pick brokers to visit.'
                : selectedBrokers.size > 0
                  ? `${selectedBrokers.size} broker${selectedBrokers.size > 1 ? 's' : ''} selected — find the nearest Aetna office.`
                  : `All ${cur.brokers.length} brokers in ${cur.label} — select specific brokers or search all.`
              }
            </p>
            <button
              onClick={findOptimalLocation}
              disabled={!canSearch}
              className="focus-ring w-full px-4 py-2.5 bg-cvs-purple-600 text-white rounded-lg text-[12px] font-semibold hover:bg-cvs-purple-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              <Building2 className="w-4 h-4" />
              Find Closest Aetna Office
            </button>
            {canSearch && !searchTriggered && (
              <p className="text-[10px] text-cvs-purple-600 mt-2 text-center font-medium">
                {selectedBrokers.size > 0
                  ? `Will find the best office near your ${selectedBrokers.size} selected broker${selectedBrokers.size > 1 ? 's' : ''}`
                  : `Will find the best office for all ${cur!.brokers.length} brokers in ${cur!.label}`}
              </p>
            )}
          </div>

          {/* Cluster detail / broker list */}
          <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
            <h3 className="text-[12px] font-semibold text-ink-primary mb-3">
              {cur ? `${cur.label} — ${cur.brokers.length} Brokers` : 'Cluster Ranking'}
            </h3>

            {!cur ? (
              <div className="space-y-1.5">
                {clusters.map(c => {
                  const color = REGION_COLORS[c.label] ?? '#6b21d6';
                  return (
                    <button key={c.id} onClick={() => setSelC(c.id)}
                      className="focus-ring w-full flex items-center justify-between p-2.5 rounded-lg border border-line-subtle hover:border-cvs-purple-200 hover:bg-cvs-purple-50/30 transition-all text-left">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />
                        <div>
                          <div className="text-[12px] font-semibold text-ink-primary">{c.label}</div>
                          <div className="text-[10px] text-ink-placeholder">{c.brokers.length} brokers</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[13px] font-bold" style={{ color }}>{c.impact}</div>
                        <div className="text-[9px] text-ink-placeholder">avg impact</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-ink-tertiary">
                    Avg Impact: <strong style={{ color: REGION_COLORS[cur.label] }}>{cur.impact}</strong>
                  </span>
                  <button onClick={selectAllBrokers}
                    className="text-[10px] text-cvs-purple-600 hover:text-cvs-purple-800 font-semibold flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {cur.brokers.every(b => selectedBrokers.has(b.id)) ? 'Deselect All' : 'Select All'}
                  </button>
                </div>
                <div className="space-y-1 max-h-[320px] overflow-y-auto">
                  {cur.brokers.map(b => {
                    const on = selectedBrokers.has(b.id);
                    return (
                      <div key={b.id}
                        className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-all ${
                          on ? 'border-cvs-purple-300 bg-cvs-purple-50/50' : 'border-line-subtle hover:bg-surface-hover'
                        }`}
                        onClick={() => toggleBroker(b.id)}>
                        <span className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                          on ? 'bg-cvs-purple-600 border-cvs-purple-600' : 'border-line-default bg-white hover:border-cvs-purple-400'
                        }`}>
                          {on && <Check className="w-2.5 h-2.5 text-white" />}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-[11px] font-semibold text-ink-primary truncate">{b.name}</div>
                          <div className="text-[10px] text-ink-placeholder truncate">
                            {b.address}, {b.city}, {b.state} {b.zip}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <RiskBadge level={b.riskSignals.retentionRisk} compact />
                          <span className="text-[10px] text-ink-placeholder font-semibold">{b.priorityScore}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Visit agenda */}
          {cur && (
            <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
              <h4 className="text-[12px] font-semibold text-ink-primary mb-2 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-cvs-purple-600" /> Visit Agenda
              </h4>
              <div className="space-y-1.5">
                {activeBrokerList.slice(0, 6).map((b, i) => (
                  <div key={b.id} className="flex items-center gap-2 text-[11px]">
                    <span className="w-4 h-4 rounded-full bg-cvs-purple-100 text-cvs-purple-700 flex items-center justify-center text-[9px] font-bold shrink-0">{i + 1}</span>
                    <span className="text-ink-primary font-medium truncate">{b.name}</span>
                    <span className="text-ink-placeholder truncate">— {b.city}, {b.state}</span>
                  </div>
                ))}
                {activeBrokerList.length > 6 && (
                  <div className="text-[10px] text-ink-placeholder pl-6">
                    +{activeBrokerList.length - 6} more broker{activeBrokerList.length - 6 > 1 ? 's' : ''}
                  </div>
                )}
              </div>
              <button
                onClick={() => setShowMeetingModal(true)}
                disabled={!selectedOffice}
                className="focus-ring mt-3 w-full flex items-center justify-center gap-1.5 px-3 py-2 border border-cvs-purple-200 text-cvs-purple-700 rounded-lg text-[11px] font-semibold hover:bg-cvs-purple-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                <Calendar className="w-3.5 h-3.5" /> Schedule Meeting
              </button>
              {!selectedOffice && (
                <p className="text-[9px] text-ink-placeholder mt-1 text-center">Find an office first to schedule</p>
              )}
            </div>
          )}
        </div>
      </div>

      {showMeetingModal && selectedOffice && (
        <MeetingModal
          brokers={activeBrokerList}
          office={selectedOffice}
          region={cur?.label ?? ''}
          onClose={() => setShowMeetingModal(false)}
        />
      )}
    </div>
  );
}

function StepPill({ n, label, active, done }: { n: number; label: string; active: boolean; done: boolean }) {
  return (
    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-colors ${
      done ? 'bg-status-success-bg text-status-success' : active ? 'bg-cvs-purple-100 text-cvs-purple-700' : 'bg-surface-tertiary text-ink-placeholder'
    }`}>
      <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold ${
        done ? 'bg-status-success text-white' : active ? 'bg-cvs-purple-600 text-white' : 'bg-line-default text-white'
      }`}>
        {done ? <Check className="w-2.5 h-2.5" /> : n}
      </span>
      <span className="font-semibold">{label}</span>
    </div>
  );
}
