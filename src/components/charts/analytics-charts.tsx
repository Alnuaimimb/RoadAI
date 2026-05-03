"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import type { DateCount, NameValue, HourCount } from "@/lib/analytics-utils";
import type { AppLocale } from "@/lib/constants";

const COLORS = [
  "hsl(221, 83%, 53%)",  // blue
  "hsl(262, 83%, 58%)",  // violet
  "hsl(173, 58%, 39%)",  // teal
  "hsl(43, 96%, 56%)",   // amber
  "hsl(346, 77%, 50%)",  // rose
];

const STATUS_COLORS: Record<string, string> = {
  pending: "hsl(43, 96%, 56%)",   // amber
  verified: "hsl(153, 52%, 41%)", // green
  rejected: "hsl(0, 84%, 60%)",   // red
};

interface ViolationsOverTimeChartProps {
  data: DateCount[];
  locale: AppLocale;
}

export function ViolationsOverTimeChart({
  data,
  locale,
}: ViolationsOverTimeChartProps) {
  const label = locale === "ar" ? "المخالفات" : "Violations";

  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
        <defs>
          <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="hsl(221, 83%, 53%)" stopOpacity={0.3} />
            <stop offset="95%" stopColor="hsl(221, 83%, 53%)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis
          dataKey="date"
          tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          tickFormatter={(val: string) => val.slice(5)}
          stroke="hsl(var(--border))"
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          stroke="hsl(var(--border))"
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: 8,
            fontSize: 12,
          }}
          labelFormatter={(val) => String(val)}
        />
        <Area
          type="monotone"
          dataKey="count"
          name={label}
          stroke="hsl(221, 83%, 53%)"
          strokeWidth={2}
          fill="url(#areaGradient)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

interface ViolationsByTypeChartProps {
  data: NameValue[];
  labelMap: Record<string, string>;
}

export function ViolationsByTypeChart({
  data,
  labelMap,
}: ViolationsByTypeChartProps) {
  const displayData = data.map((d) => ({
    ...d,
    displayName: labelMap[d.name] ?? d.name,
  }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={displayData}
          dataKey="value"
          nameKey="displayName"
          cx="50%"
          cy="50%"
          outerRadius={90}
          innerRadius={50}
          paddingAngle={3}
        >
          {displayData.map((_, idx) => (
            <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: 8,
            fontSize: 12,
          }}
        />
        <Legend
          wrapperStyle={{ fontSize: 12 }}
          formatter={(value: string) => (
            <span style={{ color: "hsl(var(--foreground))" }}>{value}</span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

interface ViolationsByStatusChartProps {
  data: NameValue[];
  labelMap: Record<string, string>;
}

export function ViolationsByStatusChart({
  data,
  labelMap,
}: ViolationsByStatusChartProps) {
  const displayData = data.map((d) => ({
    ...d,
    displayName: labelMap[d.name] ?? d.name,
  }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart
        data={displayData}
        margin={{ top: 5, right: 20, bottom: 5, left: 0 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis
          dataKey="displayName"
          tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          stroke="hsl(var(--border))"
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          stroke="hsl(var(--border))"
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: 8,
            fontSize: 12,
          }}
        />
        <Bar dataKey="value" radius={[6, 6, 0, 0]}>
          {displayData.map((d, idx) => (
            <Cell
              key={idx}
              fill={STATUS_COLORS[d.name] ?? COLORS[idx % COLORS.length]}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

interface HourlyDistributionChartProps {
  data: HourCount[];
  locale: AppLocale;
}

export function HourlyDistributionChart({
  data,
  locale,
}: HourlyDistributionChartProps) {
  const label = locale === "ar" ? "المخالفات" : "Violations";

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart
        data={data}
        margin={{ top: 5, right: 20, bottom: 5, left: 0 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis
          dataKey="hour"
          tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          stroke="hsl(var(--border))"
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          stroke="hsl(var(--border))"
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: 8,
            fontSize: 12,
          }}
        />
        <Bar
          dataKey="count"
          name={label}
          fill="hsl(262, 83%, 58%)"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
