"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { motion } from "framer-motion";
import type { DailyAggregate } from "@/types/analytics";
import { getViolationStatusLabel } from "@/lib/constants";
import { useLocale } from "@/hooks/use-locale";

const STATUS_COLORS: Record<string, string> = {
  pending: "hsl(38 92% 50%)",
  verified: "hsl(142 71% 45%)",
  rejected: "hsl(0 84% 60%)",
};

const cleanTooltipStyle = {
  backgroundColor: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "8px",
  color: "hsl(var(--foreground))",
};

interface ViolationsByStatusProps {
  data: DailyAggregate[];
}

const VIOLATIONS_BY_STATUS_COPY = {
  ar: {
    title: "المخالفات حسب الحالة",
  },
  en: {
    title: "Violations by Status",
  },
} as const;

export function ViolationsByStatus({ data }: ViolationsByStatusProps) {
  const { locale } = useLocale();
  const copy = VIOLATIONS_BY_STATUS_COPY[locale];

  const totals: Record<string, number> = {};
  data.forEach((d) => {
    Object.entries(d.byStatus).forEach(([status, count]) => {
      totals[status] = (totals[status] || 0) + count;
    });
  });

  const chartData = Object.entries(totals).map(([status, value]) => ({
    name: getViolationStatusLabel(status, locale),
    value,
    key: status,
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: 0.2 }}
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
                outerRadius={100}
                paddingAngle={2}
                dataKey="value"
              >
                {chartData.map((entry) => (
                  <Cell key={entry.key} fill={STATUS_COLORS[entry.key] || "hsl(var(--muted))"} />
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
