"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
  Pie,
  PieChart,
  Area,
  AreaChart,
} from "recharts";

const axis = { fontSize: 11, fill: "hsl(var(--muted-foreground))" };
const tip = {
  contentStyle: { background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 12 },
  labelStyle: { color: "hsl(var(--foreground))", fontWeight: 700 },
  cursor: { fill: "hsl(var(--muted))", opacity: 0.4 },
};

/** Single-series bar chart. */
export function SimpleBar({
  data,
  x,
  y,
  height = 240,
  unit = "",
  yMax,
  name,
}: {
  /** set `fill` on a row to colour that bar */
  data: Record<string, unknown>[];
  x: string;
  y: string;
  height?: number;
  unit?: string;
  yMax?: number;
  name?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
        <XAxis dataKey={x} tick={axis} tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis tick={axis} tickLine={false} axisLine={false} unit={unit} domain={yMax ? [0, yMax] : undefined} />
        <Tooltip {...tip} formatter={(v: number) => [`${v}${unit}`, name ?? y]} />
        <Bar dataKey={y} radius={[6, 6, 0, 0]}>
          {data.map((d, i) => (
            <Cell key={i} fill={(d.fill as string) || "#64748b"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Line chart with several series sharing one x-axis. */
export function MultiLine({
  data,
  x,
  lines,
  height = 260,
  unit = "",
}: {
  data: Record<string, unknown>[];
  x: string;
  lines: { key: string; color: string; name: string }[];
  height?: number;
  unit?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
        <XAxis dataKey={x} tick={axis} tickLine={false} axisLine={false} />
        <YAxis tick={axis} tickLine={false} axisLine={false} unit={unit} />
        <Tooltip {...tip} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {lines.map((l) => (
          <Line key={l.key} type="monotone" dataKey={l.key} name={l.name} stroke={l.color} strokeWidth={2.5} dot={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Stacked bar chart, e.g. cooked vs wasted food. */
export function StackedBars({
  data,
  x,
  bars,
  height = 260,
}: {
  data: Record<string, unknown>[];
  x: string;
  bars: { key: string; color: string; name: string }[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
        <XAxis dataKey={x} tick={axis} tickLine={false} axisLine={false} />
        <YAxis tick={axis} tickLine={false} axisLine={false} />
        <Tooltip {...tip} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {bars.map((b) => (
          <Bar key={b.key} dataKey={b.key} name={b.name} fill={b.color} radius={[4, 4, 0, 0]} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Single-series area chart for a trend over time. */
export function AreaTrend({
  data,
  x,
  y,
  color = "#10b981",
  height = 200,
  unit = "",
}: {
  data: Record<string, unknown>[];
  x: string;
  y: string;
  color?: string;
  height?: number;
  unit?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id={`g-${y}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.4} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
        <XAxis dataKey={x} tick={axis} tickLine={false} axisLine={false} />
        <YAxis tick={axis} tickLine={false} axisLine={false} unit={unit} />
        <Tooltip {...tip} />
        <Area type="monotone" dataKey={y} stroke={color} strokeWidth={2.5} fill={`url(#g-${y})`} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/** Donut chart with a text summary for screen readers. */
export function Donut({ data, height = 220 }: { data: { name: string; value: number; color: string }[]; height?: number }) {
  const summary = data.map((d) => `${d.name} ₹${d.value.toLocaleString("en-IN")}`).join(", ");
  return (
    <div role="img" aria-label={`Breakdown: ${summary}`}>
      <div aria-hidden="true">
        <ResponsiveContainer width="100%" height={height}>
          <PieChart>
            <Pie
              rootTabIndex={-1}
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="58%"
              outerRadius="85%"
              paddingAngle={2}
              stroke="none"
            >
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
            <Tooltip {...tip} formatter={(v: number) => "₹" + v.toLocaleString("en-IN")} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
