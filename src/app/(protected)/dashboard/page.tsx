"use client";

import { motion } from "framer-motion";
import { staggerContainer, staggerItem } from "@/lib/animations";
import { StatusPill } from "@/components/shared/status-pill";
import { AlertFeed, type AlertItem } from "@/components/shared/alert-feed";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Activity,
  AlertTriangle,
  Camera,
  Clock3,
  type LucideIcon,
} from "lucide-react";
import { useViolations } from "@/hooks/use-violations";
import { useCameras } from "@/hooks/use-cameras";
import { useLocale } from "@/hooks/use-locale";
import { formatRelativeTime } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { getViolationTypeLabel } from "@/lib/constants";
import { useRouter } from "next/navigation";

type TileTone = "green" | "amber" | "red" | "slate";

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
              <p className="truncate text-xl font-semibold tracking-tight">{value}</p>
              {detail && (
                <p className={cn("truncate text-xs font-medium", toneStyle.detail)}>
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

const DASHBOARD_COPY = {
  ar: {
    title: "لوحة التحكم",
    description: "نظرة مباشرة على مراقبة مخالفات الطرق",
    todayViolations: "مخالفات اليوم",
    pendingReview: "بانتظار المراجعة",
    mostActiveCamera: "أكثر كاميرا نشاطًا",
    peakHour: "ساعة الذروة",
    unavailable: "غير متاح",
    cameraStatus: "حالة الكاميرات",
    lastEvent: "آخر حدث",
    noEvents: "لا توجد أحداث",
    noCameras: "لا توجد كاميرات",
    needsAction: "بحاجة إلى مراجعة",
    latestViolations: "أحدث المخالفات",
    plateNumber: "رقم اللوحة",
    violationType: "نوع المخالفة",
    status: "الحالة",
    camera: "الكاميرا",
    time: "الوقت",
    events: "مخالفة",
    fromYesterday: "مقارنة بالأمس",
    increase: "ارتفاع",
    decrease: "انخفاض",
    steady: "مستقر",
  },
  en: {
    title: "Dashboard",
    description: "Live overview of road violations monitoring",
    todayViolations: "Today's Violations",
    pendingReview: "Pending Review",
    mostActiveCamera: "Most Active Camera",
    peakHour: "Peak Hour",
    unavailable: "Unavailable",
    cameraStatus: "Camera Status",
    lastEvent: "Last event",
    noEvents: "No events",
    noCameras: "No cameras available",
    needsAction: "Needs Review",
    latestViolations: "Latest Violations",
    plateNumber: "Plate Number",
    violationType: "Violation Type",
    status: "Status",
    camera: "Camera",
    time: "Time",
    events: "events",
    fromYesterday: "vs yesterday",
    increase: "Increase",
    decrease: "Decrease",
    steady: "Steady",
  },
} as const;

export default function DashboardPage() {
  const router = useRouter();
  const { locale } = useLocale();
  const copy = DASHBOARD_COPY[locale];
  const { violations, loading: violationsLoading } = useViolations();
  const { cameras, loading: camerasLoading } = useCameras();

  const loading = violationsLoading || camerasLoading;

  if (loading) {
    return <LoadingSpinner />;
  }

  const sortedViolations = [...violations].sort(
    (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
  );

  const todayViolations = sortedViolations.filter(
    (v) => v.timestamp.toDateString() === new Date().toDateString()
  );

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  const yesterdayViolations = sortedViolations.filter(
    (v) => v.timestamp.toDateString() === yesterday.toDateString()
  );

  const previousCount = yesterdayViolations.length;
  const todayTrend =
    previousCount === 0
      ? todayViolations.length > 0
        ? 100
        : 0
      : Math.round(
          ((todayViolations.length - previousCount) / previousCount) * 100
        );

  const todayTrendTone: TileTone =
    todayTrend > 0 ? "red" : todayTrend < 0 ? "green" : "slate";

  const todayTrendDetail =
    previousCount === 0 && todayViolations.length === 0
      ? `${copy.steady} - ${copy.fromYesterday}`
      : previousCount === 0
        ? `${copy.increase} 100% - ${copy.fromYesterday}`
        : todayTrend === 0
          ? `${copy.steady} - ${copy.fromYesterday}`
          : `${todayTrend > 0 ? copy.increase : copy.decrease} ${Math.abs(
              todayTrend
            )}% - ${copy.fromYesterday}`;

  const pendingCount = sortedViolations.filter(
    (v) => v.status === "pending"
  ).length;

  const cameraViolationCount = sortedViolations.reduce((map, violation) => {
    map.set(violation.cameraId, (map.get(violation.cameraId) || 0) + 1);
    return map;
  }, new Map<string, number>());

  const cameraActivity = cameras
    .map((camera) => ({
      camera,
      count: cameraViolationCount.get(camera.id) || 0,
    }))
    .sort((a, b) => b.count - a.count);

  const mostActiveCamera = cameraActivity[0]?.camera ?? null;
  const mostActiveCount = cameraActivity[0]?.count ?? 0;

  const hourBuckets = Array.from({ length: 24 }, () => 0);
  sortedViolations.forEach((violation) => {
    hourBuckets[violation.timestamp.getHours()] += 1;
  });

  const peakHour = hourBuckets.reduce(
    (maxHour, count, hour, arr) => (count > arr[maxHour] ? hour : maxHour),
    0
  );

  const peakHourEnd = (peakHour + 1) % 24;
  const peakHourRange =
    sortedViolations.length > 0
      ? `${peakHour.toString().padStart(2, "0")}:00 - ${peakHourEnd
          .toString()
          .padStart(2, "0")}:00`
      : copy.unavailable;

  const pendingViolations = sortedViolations
    .filter((v) => v.status === "pending")
    .slice(0, 8);

  const pendingAlertItems: AlertItem[] = pendingViolations.map((v) => ({
    id: v.id,
    title: "",
    description: "",
    violationType: v.violationType,
    plateNumber: v.plateNumber,
    cameraName: v.cameraName,
    severity: "high" as const,
    timestamp: v.timestamp,
    acknowledged: false,
  }));

  const recentViolations = sortedViolations.slice(0, 8);
  const cameraSnapshot = cameraActivity.slice(0, 5);

  return (
    <div className="space-y-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{copy.title}</h1>
          <p className="text-sm text-muted-foreground">{copy.description}</p>
        </div>

        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        >
          <MetricTile
            label={copy.todayViolations}
            value={todayViolations.length}
            icon={AlertTriangle}
            detail={todayTrendDetail}
            tone={todayTrendTone}
          />
          <MetricTile
            label={copy.pendingReview}
            value={pendingCount}
            icon={Clock3}
            tone={pendingCount > 0 ? "amber" : "green"}
          />
          <MetricTile
            label={copy.mostActiveCamera}
            value={mostActiveCamera ? mostActiveCamera.name : copy.unavailable}
            icon={Camera}
            detail={
              mostActiveCamera
                ? `${mostActiveCount} ${copy.events}`
                : copy.unavailable
            }
            tone={mostActiveCamera ? "green" : "slate"}
          />
          <MetricTile
            label={copy.peakHour}
            value={peakHourRange}
            icon={Activity}
            tone="slate"
          />
        </motion.div>

        <div className="grid gap-4 xl:grid-cols-12">
          <Card className="xl:col-span-8 rounded-xl border-border/70 bg-card shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{copy.latestViolations}</CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-1">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border/70">
                      <TableHead className="px-6">{copy.plateNumber}</TableHead>
                      <TableHead>{copy.violationType}</TableHead>
                      <TableHead>{copy.status}</TableHead>
                      <TableHead>{copy.camera}</TableHead>
                      <TableHead className="px-6">{copy.time}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentViolations.map((v) => (
                      <TableRow
                        key={v.id}
                        className="cursor-pointer border-border/60 transition-colors hover:bg-muted/40"
                        onClick={() => router.push(`/violations/${v.id}`)}
                      >
                        <TableCell className="px-6 font-mono font-medium">
                          {v.plateNumber}
                        </TableCell>
                        <TableCell>
                          {getViolationTypeLabel(v.violationType, locale)}
                        </TableCell>
                        <TableCell>
                          <StatusPill status={v.status} />
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate text-muted-foreground">
                          {v.cameraName}
                        </TableCell>
                        <TableCell className="px-6 text-muted-foreground">
                          {formatRelativeTime(v.timestamp, locale)}
                        </TableCell>
                      </TableRow>
                    ))}

                    {recentViolations.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="h-24 text-center text-sm text-muted-foreground"
                        >
                          {copy.noEvents}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <div className="xl:col-span-4 space-y-4">
            <Card className="rounded-xl border-border/70 bg-card shadow-none">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">{copy.needsAction}</CardTitle>
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10 text-xs font-semibold text-amber-600 dark:text-amber-400">
                    {pendingCount}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <AlertFeed
                  alerts={pendingAlertItems}
                  onItemClick={(id) => router.push(`/violations/${id}`)}
                  className="max-h-[280px]"
                />
              </CardContent>
            </Card>

            <Card className="rounded-xl border-border/70 bg-card shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{copy.cameraStatus}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {cameraSnapshot.map(({ camera, count }) => (
                  <div
                    key={camera.id}
                    className="rounded-lg border border-border/70 bg-background/40 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium">{camera.name}</p>
                      <StatusPill status={camera.status} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {copy.lastEvent}: {camera.lastEventAt
                        ? formatRelativeTime(camera.lastEventAt, locale)
                        : copy.noEvents}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {count} {copy.events}
                    </p>
                  </div>
                ))}

                {cameraSnapshot.length === 0 && (
                  <p className="text-sm text-muted-foreground">{copy.noCameras}</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
    </div>
  );
}
