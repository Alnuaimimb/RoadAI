"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { staggerContainer, staggerItem } from "@/lib/animations";
import { useViolations } from "@/hooks/use-violations";
import { useDateRange, type DateRangePreset } from "@/hooks/use-date-range";
import { useLocale } from "@/hooks/use-locale";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Activity,
  CheckCircle2,
  Clock3,
  BarChart3,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getViolationTypeLabel,
  getViolationStatusLabel,
  type AppLocale,
} from "@/lib/constants";
import {
  groupViolationsByDate,
  countByField,
  computeHourlyDistribution,
  computeAnalyticsSummary,
} from "@/lib/analytics-utils";
import {
  ViolationsOverTimeChart,
  ViolationsByTypeChart,
  ViolationsByStatusChart,
  HourlyDistributionChart,
} from "@/components/charts/analytics-charts";

type TileTone = "green" | "amber" | "red" | "slate" | "blue";

const tileToneStyles: Record<
  TileTone,
  { iconBg: string; icon: string; detail: string }
> = {
  green: {
    iconBg: "bg-emerald-500/10",
    icon: "text-emerald-600 dark:text-emerald-400",
    detail: "text-emerald-600 dark:text-emerald-400",
  },
  amber: {
    iconBg: "bg-amber-500/10",
    icon: "text-amber-600 dark:text-amber-400",
    detail: "text-amber-600 dark:text-amber-400",
  },
  red: {
    iconBg: "bg-red-500/10",
    icon: "text-red-600 dark:text-red-400",
    detail: "text-red-600 dark:text-red-400",
  },
  blue: {
    iconBg: "bg-blue-500/10",
    icon: "text-blue-600 dark:text-blue-400",
    detail: "text-blue-600 dark:text-blue-400",
  },
  slate: {
    iconBg: "bg-muted",
    icon: "text-muted-foreground",
    detail: "text-muted-foreground",
  },
};

interface MetricTileProps {
  label: string;
  value: string | number;
  detail?: string;
  icon: LucideIcon;
  tone?: TileTone;
}

function MetricTile({
  label,
  value,
  detail,
  icon: Icon,
  tone = "slate",
}: MetricTileProps) {
  const toneStyle = tileToneStyles[tone];

  return (
    <motion.div variants={staggerItem}>
      <Card className="h-full rounded-xl border-border/70 bg-card shadow-none">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
                {label}
              </p>
              <p className="truncate text-xl font-semibold tracking-tight">
                {value}
              </p>
              {detail && (
                <p
                  className={cn(
                    "truncate text-xs font-medium",
                    toneStyle.detail
                  )}
                >
                  {detail}
                </p>
              )}
            </div>
            <span
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                toneStyle.iconBg
              )}
            >
              <Icon className={cn("h-4 w-4", toneStyle.icon)} />
            </span>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

const ANALYTICS_COPY = {
  ar: {
    title: "التحليلات",
    description: "إحصائيات ورسوم بيانية للمخالفات المرصودة",
    totalViolations: "إجمالي المخالفات",
    verifiedRate: "نسبة التحقق",
    avgConfidence: "متوسط الثقة",
    peakHour: "ساعة الذروة",
    overTime: "المخالفات بمرور الوقت",
    byType: "حسب نوع المخالفة",
    byStatus: "حسب الحالة",
    hourly: "التوزيع بالساعة",
    noData: "لا توجد بيانات للفترة المحددة",
    last7d: "٧ أيام",
    last30d: "٣٠ يوم",
    last90d: "٩٠ يوم",
    inRange: "في الفترة",
  },
  en: {
    title: "Analytics",
    description: "Charts and metrics for detected violations",
    totalViolations: "Total Violations",
    verifiedRate: "Verified Rate",
    avgConfidence: "Avg Confidence",
    peakHour: "Peak Hour",
    overTime: "Violations Over Time",
    byType: "By Violation Type",
    byStatus: "By Status",
    hourly: "Hourly Distribution",
    noData: "No data for the selected period",
    last7d: "7 Days",
    last30d: "30 Days",
    last90d: "90 Days",
    inRange: "in range",
  },
} as const;

const PRESETS: { key: DateRangePreset; labelKey: "last7d" | "last30d" | "last90d" }[] = [
  { key: "7d", labelKey: "last7d" },
  { key: "30d", labelKey: "last30d" },
  { key: "90d", labelKey: "last90d" },
];

function buildLabelMap(
  keys: string[],
  getter: (key: string, locale: AppLocale) => string,
  locale: AppLocale
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const k of keys) {
    map[k] = getter(k, locale);
  }
  return map;
}

export default function AnalyticsPage() {
  const { locale } = useLocale();
  const copy = ANALYTICS_COPY[locale];
  const { violations, loading } = useViolations();
  const { startDate, endDate, preset, setPreset } = useDateRange("30d");

  // Filter violations to the selected date range
  const filtered = useMemo(() => {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    return violations.filter((v) => v.timestamp >= start && v.timestamp <= end);
  }, [violations, startDate, endDate]);

  // Compute all derived data
  const overTimeData = useMemo(
    () => groupViolationsByDate(filtered, startDate, endDate),
    [filtered, startDate, endDate]
  );

  const byTypeData = useMemo(
    () => countByField(filtered, "violationType"),
    [filtered]
  );

  const byStatusData = useMemo(
    () => countByField(filtered, "status"),
    [filtered]
  );

  const hourlyData = useMemo(
    () => computeHourlyDistribution(filtered),
    [filtered]
  );

  const summary = useMemo(
    () => computeAnalyticsSummary(filtered),
    [filtered]
  );

  const typeLabelMap = useMemo(
    () =>
      buildLabelMap(
        byTypeData.map((d) => d.name),
        getViolationTypeLabel,
        locale
      ),
    [byTypeData, locale]
  );

  const statusLabelMap = useMemo(
    () =>
      buildLabelMap(
        byStatusData.map((d) => d.name),
        getViolationStatusLabel,
        locale
      ),
    [byStatusData, locale]
  );

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {copy.title}
          </h1>
          <p className="text-sm text-muted-foreground">{copy.description}</p>
        </div>

        {/* Date range presets */}
        <div className="flex gap-1.5">
          {PRESETS.map((p) => (
            <Button
              key={p.key}
              variant={preset === p.key ? "default" : "outline"}
              size="sm"
              className="h-8 rounded-lg text-xs"
              onClick={() => setPreset(p.key)}
            >
              {copy[p.labelKey]}
            </Button>
          ))}
        </div>
      </div>

      {/* Summary tiles */}
      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="animate"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricTile
          label={copy.totalViolations}
          value={summary.total}
          icon={BarChart3}
          detail={`${copy.inRange}`}
          tone="blue"
        />
        <MetricTile
          label={copy.verifiedRate}
          value={`${summary.verifiedRate}%`}
          icon={CheckCircle2}
          tone={summary.verifiedRate >= 50 ? "green" : "amber"}
        />
        <MetricTile
          label={copy.avgConfidence}
          value={`${(summary.avgConfidence * 100).toFixed(0)}%`}
          icon={Activity}
          tone={summary.avgConfidence >= 0.8 ? "green" : "amber"}
        />
        <MetricTile
          label={copy.peakHour}
          value={summary.peakHour}
          icon={Clock3}
          tone="slate"
        />
      </motion.div>

      {/* Charts 2x2 grid */}
      {filtered.length === 0 ? (
        <Card className="rounded-xl border-border/70 bg-card shadow-none">
          <CardContent className="flex items-center justify-center py-16">
            <p className="text-sm text-muted-foreground">{copy.noData}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="rounded-xl border-border/70 bg-card shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{copy.overTime}</CardTitle>
            </CardHeader>
            <CardContent>
              <ViolationsOverTimeChart data={overTimeData} locale={locale} />
            </CardContent>
          </Card>

          <Card className="rounded-xl border-border/70 bg-card shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{copy.byType}</CardTitle>
            </CardHeader>
            <CardContent>
              <ViolationsByTypeChart
                data={byTypeData}
                labelMap={typeLabelMap}
              />
            </CardContent>
          </Card>

          <Card className="rounded-xl border-border/70 bg-card shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{copy.byStatus}</CardTitle>
            </CardHeader>
            <CardContent>
              <ViolationsByStatusChart
                data={byStatusData}
                labelMap={statusLabelMap}
              />
            </CardContent>
          </Card>

          <Card className="rounded-xl border-border/70 bg-card shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{copy.hourly}</CardTitle>
            </CardHeader>
            <CardContent>
              <HourlyDistributionChart data={hourlyData} locale={locale} />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
