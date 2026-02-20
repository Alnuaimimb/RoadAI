"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { motion } from "framer-motion";
import type { DailyAggregate } from "@/types/analytics";
import { getViolationTypeOptions } from "@/lib/constants";
import { useLocale } from "@/hooks/use-locale";

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(153 52% 25%)",
  "hsl(38 92% 40%)",
  "hsl(0 84% 50%)",
];

const cleanTooltipStyle = {
  backgroundColor: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "8px",
  color: "hsl(var(--foreground))",
};

interface ViolationsByTypeProps {
  data: DailyAggregate[];
}

const VIOLATIONS_BY_TYPE_COPY = {
  ar: {
    title: "المخالفات حسب النوع",
  },
  en: {
    title: "Violations by Type",
  },
} as const;

export function ViolationsByType({ data }: ViolationsByTypeProps) {
  const { locale } = useLocale();
  const copy = VIOLATIONS_BY_TYPE_COPY[locale];
  const violationTypeOptions = getViolationTypeOptions(locale);

  const totals: Record<string, number> = {};
  data.forEach((d) => {
    Object.entries(d.byType).forEach(([type, count]) => {
      totals[type] = (totals[type] || 0) + count;
    });
  });

  const chartData = violationTypeOptions.map((vt) => ({
    name: vt.label,
    value: totals[vt.value] || 0,
  })).filter((d) => d.value > 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: 0.1 }}
    >
      <Card className="bg-card border border-border shadow-card rounded-lg">
        <CardHeader>
          <CardTitle className="text-lg">{copy.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                dataKey="value"
              >
                {chartData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={cleanTooltipStyle} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </motion.div>
  );
}
