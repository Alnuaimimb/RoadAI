"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { staggerContainer } from "@/lib/animations";
import { BarChart3, TrendingUp, AlertTriangle, Clock, AlertCircle } from "lucide-react";
import { mockDailyAggregates } from "@/__mocks__/analytics";
import { useAnalytics } from "@/hooks/use-analytics";
import { useLocale } from "@/hooks/use-locale";
import { computePeakHour, computeTopViolationType, computeTrendPercentage } from "@/lib/analytics-utils";
import { cn } from "@/lib/utils";

const ViolationsOverTime = dynamic(
  () =>
    import("@/components/charts/violations-over-time").then(
      (mod) => mod.ViolationsOverTime
    ),
  { ssr: false }
);

const ViolationsByType = dynamic(
  () =>
    import("@/components/charts/violations-by-type").then(
      (mod) => mod.ViolationsByType
    ),
  { ssr: false }
);

const ViolationsByStatus = dynamic(
  () =>
    import("@/components/charts/violations-by-status").then(
      (mod) => mod.ViolationsByStatus
    ),
  { ssr: false }
);

const HourlyDistribution = dynamic(
  () =>
    import("@/components/charts/hourly-distribution").then(
      (mod) => mod.HourlyDistribution
    ),
  { ssr: false }
);

const ANALYTICS_COPY = {
  ar: {
    ranges: [
      { label: "٧ أيام", days: 7 },
      { label: "٣٠ يومًا", days: 30 },
      { label: "٩٠ يومًا", days: 90 },
    ],
    loadError: "تعذر تحميل التحليلات",
    title: "التحليلات",
    fallbackDescription: "لا توجد بيانات مجمعة كافية بعد. يتم عرض بيانات تجريبية مؤقتًا.",
    normalDescription: "اتجاهات المخالفات والرؤى",
    totalViolations: "إجمالي المخالفات",
    dailyAverage: "المتوسط اليومي",
    topViolationType: "الأكثر شيوعًا",
    peakHour: "ساعة الذروة",
  },
  en: {
    ranges: [
      { label: "7 Days", days: 7 },
      { label: "30 Days", days: 30 },
      { label: "90 Days", days: 90 },
    ],
    loadError: "Unable to load analytics",
    title: "Analytics",
    fallbackDescription: "Not enough aggregate data yet. Showing temporary sample data.",
    normalDescription: "Violation trends and insights",
    totalViolations: "Total Violations",
    dailyAverage: "Daily Average",
    topViolationType: "Most Common Type",
    peakHour: "Peak Hour",
  },
} as const;

export default function AnalyticsPage() {
  const { locale } = useLocale();
  const copy = ANALYTICS_COPY[locale];
  const [selectedRange, setSelectedRange] = useState(30);
  const { aggregates, loading, error } = useAnalytics(selectedRange);

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <EmptyState
        icon={AlertCircle}
        title={copy.loadError}
        description={error.message}
      />
    );
  }

  const fallbackData = mockDailyAggregates.slice(-selectedRange);
  const data = aggregates.length > 0 ? aggregates : fallbackData;
  const isUsingFallbackData = aggregates.length === 0;
  const totalViolations = data.reduce((sum, d) => sum + d.total, 0);
  const avgPerDay = Math.round(totalViolations / Math.max(data.length, 1));
  const topType = computeTopViolationType(data, locale);
  const peakHour = computePeakHour(data).toString().padStart(2, "0");
  const trendPercentage = computeTrendPercentage(data);

  return (
    <div className="space-y-6">
      <PageHeader
        title={copy.title}
        description={
          isUsingFallbackData
            ? copy.fallbackDescription
            : copy.normalDescription
        }
        actions={
          <div className="flex gap-1 rounded-lg bg-muted p-1">
            {copy.ranges.map((r) => (
              <Button
                key={r.days}
                variant="ghost"
                size="sm"
                className={cn(
                  "text-xs",
                  selectedRange === r.days && "bg-background shadow-sm"
                )}
                onClick={() => setSelectedRange(r.days)}
              >
                {r.label}
              </Button>
            ))}
          </div>
        }
      />

      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="animate"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <StatCard
          title={copy.totalViolations}
          value={totalViolations}
          icon={AlertTriangle}
          trend={{
            value: Math.abs(trendPercentage),
            isPositive: trendPercentage <= 0,
          }}
        />
        <StatCard title={copy.dailyAverage} value={avgPerDay} icon={BarChart3} />
        <StatCard
          title={copy.topViolationType}
          value={topType}
          icon={TrendingUp}
        />
        <StatCard title={copy.peakHour} value={`${peakHour}:00`} icon={Clock} />
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ViolationsOverTime data={data} />
        <ViolationsByType data={data} />
        <ViolationsByStatus data={data} />
        <HourlyDistribution data={data} />
      </div>
    </div>
  );
}
