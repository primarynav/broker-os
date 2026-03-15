import { LineChart, Line, ResponsiveContainer, ReferenceLine } from 'recharts';

export default function TrendSparkline({ data, benchmark, height = 28, invert = false }: {
  data: number[]; benchmark?: number; height?: number; invert?: boolean;
}) {
  const d = data.map((v, i) => ({ i, v }));
  const up = data[data.length - 1] > data[data.length - 2];
  const color = invert ? (up ? '#c9233a' : '#0d8a4a') : (up ? '#0d8a4a' : '#c9233a');
  return (
    <div style={{ width: '100%', height }} aria-hidden="true">
      <ResponsiveContainer>
        <LineChart data={d} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
          {benchmark !== undefined && <ReferenceLine y={benchmark} stroke="#d0d6e1" strokeDasharray="2 2" />}
          <Line type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
