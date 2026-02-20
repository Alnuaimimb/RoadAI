"use client";

import { motion } from "framer-motion";
import { staggerContainer } from "@/lib/animations";
import { StatCard } from "@/components/shared/stat-card";
import { StatusPill } from "@/components/shared/status-pill";
import { AlertFeed, type AlertItem } from "@/components/shared/alert-feed";
import { PageHeader } from "@/components/shared/page-header";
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
import { AlertTriangle, Clock, Camera, Activity } from "lucide-react";
import { useViolations } from "@/hooks/use-violations";
import { useCameras } from "@/hooks/use-cameras";
import { useLocale } from "@/hooks/use-locale";
import { formatRelativeTime } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { getViolationTypeLabel } from "@/lib/constants";
import { useRouter } from "next/navigation";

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
    needsAction: "بحاجة إلى مراجعة",
    latestViolations: "أحدث المخالفات",
    plateNumber: "رقم اللوحة",
    violationType: "نوع المخالفة",
    status: "الحالة",
    camera: "الكاميرا",
    time: "الوقت",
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
    needsAction: "Needs Review",
    latestViolations: "Latest Violations",
    plateNumber: "Plate Number",
    violationType: "Violation Type",
    status: "Status",
    camera: "Camera",
    time: "Time",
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

  const todayViolations = violations.filter(
    (v) => v.timestamp.toDateString() === new Date().toDateString()
  );
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayViolations = violations.filter(
    (v) => v.timestamp.toDateString() === yesterday.toDateString()
  );

  const previousCount = yesterdayViolations.length;
  const todayTrend = previousCount === 0
    ? (todayViolations.length > 0 ? 100 : 0)
    : Math.round(((todayViolations.length - previousCount) / previousCount) * 100);

  const pendingCount = violations.filter((v) => v.status === "pending").length;
  const mostActiveCamera = cameras.length > 0
    ? cameras.reduce((prev, curr) => {
        const prevCount = violations.filter((v) => v.cameraId === prev.id).length;
        const currCount = violations.filter((v) => v.cameraId === curr.id).length;
        return currCount > prevCount ? curr : prev;
      })
    : null;
  const hourBuckets = Array.from({ length: 24 }, () => 0);
  violations.forEach((violation) => {
    hourBuckets[violation.timestamp.getHours()] += 1;
  });
  const peakHour = hourBuckets.reduce(
    (maxHour, count, hour, arr) => (count > arr[maxHour] ? hour : maxHour),
    0
  );

  const pendingViolations = [...violations]
    .filter((v) => v.status === "pending")
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, 10);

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

  const recentViolations = [...violations]
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, 10);

  return (
    <div className="space-y-6">
      <PageHeader
        title={copy.title}
        description={copy.description}
      />

      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="animate"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <StatCard
          title={copy.todayViolations}
          value={todayViolations.length}
          icon={AlertTriangle}
          accentColor="red"
          trend={{
            value: Math.abs(todayTrend),
            isPositive: todayTrend <= 0,
          }}
        />
        <StatCard
          title={copy.pendingReview}
          value={pendingCount}
          icon={Clock}
          accentColor="amber"
        />
        <StatCard
          title={copy.mostActiveCamera}
          value={mostActiveCamera ? mostActiveCamera.name : copy.unavailable}
          icon={Camera}
          accentColor="green"
        />
        <StatCard
          title={copy.peakHour}
          value={`${peakHour}:00 - ${peakHour + 1}:00`}
          icon={Activity}
          accentColor="green"
        />
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Camera Grid */}
        <Card className="lg:col-span-2 bg-card border border-border shadow-card rounded-lg">
          <CardHeader>
            <CardTitle className="text-lg">{copy.cameraStatus}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {cameras.map((camera) => (
                <div
                  key={camera.id}
                  className={cn(
                    "rounded-lg border p-3 transition-all duration-200 hover-lift",
                    camera.status === "online" && "border-emerald-200 dark:border-emerald-800",
                    camera.status === "offline" && "border-gray-300 dark:border-gray-700 opacity-60",
                    camera.status === "maintenance" && "border-amber-200 dark:border-amber-800"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {camera.status === "online" && (
                        <span className="relative flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
                        </span>
                      )}
                      <p className="text-sm font-medium truncate">{camera.name}</p>
                    </div>
                    <StatusPill status={camera.status} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {camera.lastEventAt
                      ? `${copy.lastEvent}: ${formatRelativeTime(camera.lastEventAt, locale)}`
                      : copy.noEvents}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Pending Violations Panel */}
        <Card className="bg-card border border-border shadow-card rounded-lg">
          <CardHeader>
            <CardTitle className="text-lg">{copy.needsAction}</CardTitle>
          </CardHeader>
          <CardContent>
            <AlertFeed
              alerts={pendingAlertItems}
              onItemClick={(id) => router.push(`/violations/${id}`)}
              className="max-h-[400px]"
            />
          </CardContent>
        </Card>
      </div>

      {/* Recent Violations */}
      <Card className="bg-card border border-border shadow-card rounded-lg">
        <CardHeader>
          <CardTitle className="text-lg">{copy.latestViolations}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{copy.plateNumber}</TableHead>
                <TableHead>{copy.violationType}</TableHead>
                <TableHead>{copy.status}</TableHead>
                <TableHead>{copy.camera}</TableHead>
                <TableHead>{copy.time}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentViolations.map((v) => (
                <TableRow
                  key={v.id}
                  className="cursor-pointer transition-all hover:bg-muted/50"
                  onClick={() => router.push(`/violations/${v.id}`)}
                >
                  <TableCell className="font-mono font-medium">
                    {v.plateNumber}
                  </TableCell>
                  <TableCell>
                    {getViolationTypeLabel(v.violationType, locale)}
                  </TableCell>
                  <TableCell>
                    <StatusPill status={v.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {v.cameraName}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatRelativeTime(v.timestamp, locale)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
