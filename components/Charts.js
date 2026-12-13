'use client';

import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

// Validated for colour-blind separation on white.
const COLORS = ['#6B55D3', '#B07D00', '#2B7BB0', '#C9631C', '#8B3A9E', '#1F8A62'];
const axis = { tick: { fill: '#65637A', fontSize: 12 }, tickLine: false, axisLine: { stroke: '#ECE8F2' } };
const percent = (v) => (v == null ? 'No data' : `${v}%`);

export function CompletionBars({ data, label }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid stroke="#ECE8F2" vertical={false} />
        <XAxis dataKey="label" {...axis} />
        <YAxis domain={[0, 100]} unit="%" {...axis} />
        <Tooltip formatter={(v) => [percent(v), label]} cursor={{ fill: '#FBF9F6' }} />
        <Bar dataKey="percent" fill={COLORS[0]} radius={[4, 4, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function GoalLine({ data }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
        <CartesianGrid stroke="#ECE8F2" vertical={false} />
        <XAxis dataKey="label" minTickGap={24} {...axis} />
        <YAxis domain={[0, 100]} unit="%" {...axis} />
        <Tooltip formatter={percent} />
        <Legend />
        <Line dataKey="planned" name="Planned pace" stroke={COLORS[1]} strokeWidth={2} strokeDasharray="6 4" dot={false} />
        <Line dataKey="actual" name="Steps done" stroke={COLORS[0]} strokeWidth={2} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function ReasonDonut({ data }) {
  const total = data.reduce((sum, d) => sum + d.count, 0);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="h-48 w-48">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data.filter((d) => d.count)} dataKey="count" nameKey="label" innerRadius={55} outerRadius={85} stroke="#fff" strokeWidth={2} isAnimationActive={false}>
              {data.map((d, i) => ({ ...d, color: COLORS[i] })).filter((d) => d.count).map((d) => <Cell key={d.key} fill={d.color} />)}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="space-y-1">
        {data.map((d, i) => (
          <li key={d.key} className="flex items-center gap-2">
            <span aria-hidden="true" className="size-3 rounded-full" style={{ background: COLORS[i] }} />
            {d.label}: <strong>{d.count}</strong> <span className="text-muted">({Math.round((d.count / total) * 100)}%)</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
