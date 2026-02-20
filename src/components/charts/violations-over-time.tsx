"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { motion } from "framer-motion";
import type { DailyAggregate } from "@/types/analytics";
import { useLocale } from "@/hooks/use-locale";
import { getViolationTypeLabel } from "@/lib/constants";

const cleanTooltipStyle = {
  backgroundColor: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "8px",
  color: "hsl(var(--foreground))",
};

interface ViolationsOverTimeProps {
  data: DailyAggregate[];
}

const VIOLATIONS_OVER_TIME_COPY = {
  ar: {
    title: "المخالفات عبر الزمن",
    other: "أخرى",
  },
  en: {
    title: "Violations Over Time",
    other: "Other",
  },
} as const;

export function ViolationsOverTime({ data }: ViolationsOverTimeProps) {
  const { locale } = useLocale();
  const copy = VIOLATIONS_OVER_TIME_COPY[locale];

  const chartData = data.map((d) => ({
    date: d.date.slice(5),
    speeding: d.byType.speeding || 0,
    red_light: d.byType.red_light || 0,
    illegal_parking: d.byType.illegal_parking || 0,
    other:
      d.total -
      (d.byType.speeding || 0) -
      (d.byType.red_light || 0) -
      (d.byType.illegal_parking || 0),
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
    >
      <Card className="bg-card border border-border shadow-card rounded-lg">
        <CardHeader>
          <CardTitle className="text-lg">{copy.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <defs>
                <linearGradient id="grad-speeding" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={1} />
                  <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0.4} />
                </linearGradient>
                <linearGradient id="grad-redlight" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--chart-4))" stopOpacity={1} />
                  <stop offset="100%" stopColor="hsl(var(--chart-4))" stopOpacity={0.4} />
                </linearGradient>
                <linearGradient id="grad-parking" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--chart-3))" stopOpacity={1} />
                  <stop offset="100%" stopColor="hsl(var(--chart-3))" stopOpacity={0.4} />
                </linearGradient>
                <linearGradient id="grad-other" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--chart-5))" stopOpacity={1} />
                  <stop offset="100%" stopColor="hsl(var(--chart-5))" stopOpacity={0.4} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="date" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
              <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip contentStyle={cleanTooltipStyle} />
              <Legend />
              <Bar
                dataKey="speeding"
                stackId="a"
                fill="url(#grad-speeding)"
                name={getViolationTypeLabel("speeding", locale)}
              />
              <Bar
                dataKey="red_light"
                stackId="a"
                fill="url(#grad-redlight)"
                name={getViolationTypeLabel("red_light", locale)}
              />
              <Bar
                dataKey="illegal_parking"
                stackId="a"
                fill="url(#grad-parking)"
                name={getViolationTypeLabel("illegal_parking", locale)}
              />
              <Bar dataKey="other" stackId="a" fill="url(#grad-other)" name={copy.other} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </motion.div>
  );
}
