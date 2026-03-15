import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ZAxis, Cell, ReferenceLine } from 'recharts';
import { useNavigate } from 'react-router-dom';
import type { Broker } from '../types';
import { SEGMENT_CONFIG } from '../data/mockData';

interface Props { brokers: Broker[]; onSelect?: (id: string) => void; }

export default function SegmentationScatterplot({ brokers, onSelect }: Props) {
  const nav = useNavigate();
  const pts = brokers.map(b => ({
    id: b.id, name: b.name, x: b.kpis.avgNewSales.current, y: b.kpis.lapseRate.current,
    z: Math.max(b.kpis.bookSize.current / 25, 5), segment: b.segment, stage: b.journeyStage,
  }));
  const avgX = pts.reduce((s, p) => s + p.x, 0) / (pts.length || 1);
  const avgY = pts.reduce((s, p) => s + p.y, 0) / (pts.length || 1);

  return (
    <div className="bg-surface-primary rounded-xl border border-line-subtle p-4">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-[13px] font-semibold text-ink-primary">Segmentation Map</h3>
        <div className="flex gap-2.5 flex-wrap">
          {Object.entries(SEGMENT_CONFIG).map(([k, v]) => (
            <span key={k} className="inline-flex items-center gap-1 text-[9px] text-ink-placeholder">
              <span className="w-2 h-2 rounded-full" style={{ background: v.color }} />{v.label}
            </span>
          ))}
        </div>
      </div>
      <p className="text-[10px] text-ink-placeholder mb-2">Click any dot to drill into broker detail. Dot size represents book size.</p>

      <div className="relative">
        <div className="absolute top-1 left-14 text-[8px] font-semibold text-ink-placeholder/40 z-10">AT RISK</div>
        <div className="absolute top-1 right-3 text-[8px] font-semibold text-ink-placeholder/40 z-10">WATCH</div>
        <div className="absolute bottom-8 left-14 text-[8px] font-semibold text-status-success/30 z-10">DEVELOP</div>
        <div className="absolute bottom-8 right-3 text-[8px] font-semibold text-status-success/30 z-10">STAR ★</div>

        <ResponsiveContainer width="100%" height={320}>
          <ScatterChart margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf2" />
            <XAxis type="number" dataKey="x" name="Avg New Sales" tick={{ fontSize: 10, fill: '#9ca3b8' }}
              label={{ value: 'Avg New Sales →', position: 'bottom', offset: -4, fontSize: 10, fill: '#9ca3b8' }} />
            <YAxis type="number" dataKey="y" name="Lapse Rate %" tick={{ fontSize: 10, fill: '#9ca3b8' }}
              label={{ value: 'Lapse Rate % →', angle: -90, position: 'insideLeft', offset: 10, fontSize: 10, fill: '#9ca3b8' }} />
            <ZAxis type="number" dataKey="z" range={[36, 360]} />
            <ReferenceLine x={avgX} stroke="#e8ecf2" strokeDasharray="4 4" />
            <ReferenceLine y={avgY} stroke="#e8ecf2" strokeDasharray="4 4" />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} content={({ payload }) => {
              if (!payload?.length) return null;
              const d = payload[0].payload;
              return (
                <div className="bg-ink-primary text-white px-3 py-2 rounded-lg shadow-lg text-[11px]">
                  <div className="font-semibold">{d.name}</div>
                  <div className="text-white/70 mt-0.5">Sales: {d.x.toFixed(1)} · Lapse: {d.y.toFixed(1)}%</div>
                  <div className="text-white/70">Segment: {d.segment} · Stage: {d.stage}</div>
                  <div className="text-white/40 text-[9px] mt-1">Click to open detail</div>
                </div>
              );
            }} />
            <Scatter data={pts} style={{ cursor: 'pointer' }}
              onClick={d => { const p = d as unknown as { id: string }; onSelect ? onSelect(p.id) : nav(`/broker/${p.id}`); }}>
              {pts.map(p => <Cell key={p.id} fill={SEGMENT_CONFIG[p.segment].color} fillOpacity={0.65} stroke={SEGMENT_CONFIG[p.segment].color} strokeWidth={1} />)}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
