"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { motion } from "framer-motion";
import type { DailyAggregate } from "@/types/analytics";
import { useLocale } from "@/hooks/use-locale";

const cleanTooltipStyle = {
  backgroundColor: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "8px",
  color: "hsl(var(--foreground))",
};

interface HourlyDistributionProps {
  data: DailyAggregate[];
}

const HOURLY_DISTRIBUTION_COPY = {
  ar: {
    title: "التوزيع حسب الساعة",
    averageViolations: "متوسط المخالفات",
  },
  en: {
    title: "Hourly Distribution",
    averageViolations: "Average Violations",
  },
} as const;

export function HourlyDistribution({ data }: HourlyDistributionProps) {
  const { locale } = useLocale();
  const copy = HOURLY_DISTRIBUTION_COPY[locale];

  const hourlyTotals = Array.from({ length: 24 }, () => 0);
  data.forEach((d) => {
    d.byHour.forEach((count, hour) => {
      hourlyTotals[hour] += count;
    });
  });

  const chartData = hourlyTotals.map((total, hour) => ({
    hour: `${hour.toString().padStart(2, "0")}:00`,
    violations: Math.round(total / Math.max(data.length, 1)),
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: 0.15 }}
    >
      <Card className="bg-card border border-border shadow-card rounded-lg">
        <CardHeader>
          <CardTitle className="text-lg">{copy.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <defs>
                <linearGradient id="grad-hourly" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={1} />
                  <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0.3} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="hour" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} interval={2} />
              <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip contentStyle={cleanTooltipStyle} />
              <Bar
                dataKey="violations"
                fill="url(#grad-hourly)"
                radius={[4, 4, 0, 0]}
                name={copy.averageViolations}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </motion.div>
  );
}
