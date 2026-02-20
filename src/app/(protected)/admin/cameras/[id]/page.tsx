"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, AlertCircle } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { StatusPill } from "@/components/shared/status-pill";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { getViolationTypeLabel } from "@/lib/constants";
import { formatDate, formatRelativeTime } from "@/lib/utils";
import { useCamera } from "@/hooks/use-camera";
import { useLocale } from "@/hooks/use-locale";

const CAMERA_DETAIL_COPY = {
  ar: {
    loadError: "تعذر تحميل الكاميرا",
    backToCameras: "العودة إلى الكاميرات",
    notFound: "لم يتم العثور على الكاميرا",
    notFoundDescription: "الكاميرا التي تبحث عنها غير موجودة.",
    cameraIdPrefix: "معرف الكاميرا",
    cameraData: "بيانات الكاميرا",
    name: "الاسم",
    location: "الموقع",
    status: "الحالة",
    lastEvent: "آخر حدث",
    none: "لا يوجد",
    createdAt: "تاريخ الإنشاء",
    detectionSettings: "إعدادات الرصد",
    confidenceThreshold: "حد الثقة",
    tintThreshold: "حد التظليل",
    notSet: "غير محدد",
    enabledViolationTypes: "أنواع المخالفات المفعّلة",
  },
  en: {
    loadError: "Unable to load camera",
    backToCameras: "Back to cameras",
    notFound: "Camera not found",
    notFoundDescription: "The camera you are looking for does not exist.",
    cameraIdPrefix: "Camera ID",
    cameraData: "Camera Data",
    name: "Name",
    location: "Location",
    status: "Status",
    lastEvent: "Last Event",
    none: "None",
    createdAt: "Created At",
    detectionSettings: "Detection Settings",
    confidenceThreshold: "Confidence Threshold",
    tintThreshold: "Tint Threshold",
    notSet: "Not set",
    enabledViolationTypes: "Enabled Violation Types",
  },
} as const;

export default function CameraDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();
  const { locale } = useLocale();
  const copy = CAMERA_DETAIL_COPY[locale];
  const { camera, loading, error } = useCamera(params.id);

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <EmptyState
        icon={AlertCircle}
        title={copy.loadError}
        description={error.message}
        action={{ label: copy.backToCameras, onClick: () => router.push("/admin/cameras") }}
      />
    );
  }

  if (!camera) {
    return (
      <EmptyState
        icon={AlertCircle}
        title={copy.notFound}
        description={copy.notFoundDescription}
        action={{ label: copy.backToCameras, onClick: () => router.push("/admin/cameras") }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={camera.name}
        description={`${copy.cameraIdPrefix}: ${camera.id}`}
        actions={
          <Button variant="outline" size="sm" onClick={() => router.push("/admin/cameras")}>
            <ArrowLeft className="me-2 h-4 w-4" />
            {copy.backToCameras}
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">{copy.cameraData}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{copy.cameraIdPrefix}</span>
              <span className="rounded bg-muted px-2 py-1 font-mono text-xs">{camera.id}</span>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{copy.name}</span>
              <span className="text-sm font-medium">{camera.name}</span>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{copy.location}</span>
              <span className="text-sm">{camera.location}</span>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{copy.status}</span>
              <StatusPill status={camera.status} />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{copy.lastEvent}</span>
              <span className="text-sm">
                {camera.lastEventAt ? formatRelativeTime(camera.lastEventAt, locale) : copy.none}
              </span>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{copy.createdAt}</span>
              <span className="text-sm">{formatDate(camera.createdAt, locale)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{copy.detectionSettings}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{copy.confidenceThreshold}</span>
              <span className="font-medium">
                {(camera.config.confidenceThreshold * 100).toFixed(0)}%
              </span>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{copy.tintThreshold}</span>
              <span className="font-medium">
                {typeof camera.config.tintThreshold === "number"
                  ? `${(camera.config.tintThreshold * 100).toFixed(0)}%`
                  : copy.notSet}
              </span>
            </div>
            <Separator />
            <div className="space-y-2">
              <span className="text-sm text-muted-foreground">{copy.enabledViolationTypes}</span>
              <div className="flex flex-wrap gap-2">
                {camera.config.enabledViolationTypes.length > 0 ? (
                  camera.config.enabledViolationTypes.map((type) => (
                    <Badge key={type} variant="outline">
                      {getViolationTypeLabel(type, locale)}
                    </Badge>
                  ))
                ) : (
                  <span className="text-sm text-muted-foreground">{copy.none}</span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
