"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import {
  VIOLATION_TYPES,
  getCameraStatusOptions,
} from "@/lib/constants";
import type { Camera } from "@/types/camera";
import { normalizeCameraId, validateCameraId } from "@/lib/camera-id";
import { useLocale } from "@/hooks/use-locale";

const CAMERA_FORM_COPY = {
  ar: {
    requiredFields: "معرف الكاميرا والاسم والموقع مطلوبة",
    saveError: "تعذر حفظ الكاميرا",
    duplicateId: "معرف الكاميرا مستخدم بالفعل",
    editTitle: "تعديل الكاميرا",
    addTitle: "إضافة كاميرا",
    cameraId: "معرف الكاميرا",
    immutableId: "لا يمكن تعديل معرف الكاميرا بعد إنشائها.",
    idHint: "يستخدم هذا المعرف في أجهزة Raspberry Pi وواجهة ingest API.",
    name: "الاسم",
    namePlaceholder: "شارع الشيخ زايد - كم 45",
    location: "الموقع",
    status: "الحالة",
    confidenceThreshold: "حد الثقة",
    cancel: "إلغاء",
    saveChanges: "حفظ التغييرات",
    addCamera: "إضافة كاميرا",
  },
  en: {
    requiredFields: "Camera ID, name, and location are required",
    saveError: "Unable to save camera",
    duplicateId: "Camera ID is already in use",
    editTitle: "Edit Camera",
    addTitle: "Add Camera",
    cameraId: "Camera ID",
    immutableId: "Camera ID cannot be changed after creation.",
    idHint: "This ID is used by Raspberry Pi devices and the ingest API.",
    name: "Name",
    namePlaceholder: "Sheikh Zayed Road - KM 45",
    location: "Location",
    status: "Status",
    confidenceThreshold: "Confidence Threshold",
    cancel: "Cancel",
    saveChanges: "Save Changes",
    addCamera: "Add Camera",
  },
} as const;

interface CameraFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  camera?: Camera | null;
  onSubmit: (data: {
    id: string;
    name: string;
    location: string;
    status: string;
    config: {
      confidenceThreshold: number;
      enabledViolationTypes: string[];
      tintThreshold?: number;
    };
  }) => Promise<void>;
}

export function CameraFormDialog({
  open,
  onOpenChange,
  camera,
  onSubmit,
}: CameraFormDialogProps) {
  const { locale } = useLocale();
  const copy = CAMERA_FORM_COPY[locale];
  const cameraStatusOptions = getCameraStatusOptions(locale);
  const [cameraId, setCameraId] = useState(camera?.id || "");
  const [name, setName] = useState(camera?.name || "");
  const [location, setLocation] = useState(camera?.location || "");
  const [status, setStatus] = useState(camera?.status || "online");
  const [threshold, setThreshold] = useState(
    camera?.config.confidenceThreshold || 0.75
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCameraId(camera?.id || "");
    setName(camera?.name || "");
    setLocation(camera?.location || "");
    setStatus(camera?.status || "online");
    setThreshold(camera?.config.confidenceThreshold || 0.75);
    setError(null);
  }, [camera, open]);

  const handleSubmit = async () => {
    const normalizedId = normalizeCameraId(cameraId);

    if (!camera) {
      const idError = validateCameraId(normalizedId, locale);
      if (idError) {
        setError(idError);
        return;
      }
    }

    if (!name.trim() || !location.trim()) {
      setError(copy.requiredFields);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        id: camera?.id || normalizedId,
        name: name.trim(),
        location: location.trim(),
        status,
        config: {
          confidenceThreshold: threshold,
          enabledViolationTypes: VIOLATION_TYPES.map((t) => t.value),
          tintThreshold: 0.7,
        },
      });
      onOpenChange(false);
    } catch (err) {
      if (err instanceof Error && err.message === "camera_id_already_used") {
        setError(copy.duplicateId);
      } else {
        setError(err instanceof Error ? err.message : copy.saveError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{camera ? copy.editTitle : copy.addTitle}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {error && (
            <div className="rounded-md bg-red-500/10 p-3 text-sm text-red-500">
              {error}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="cam-id">{copy.cameraId}</Label>
            <Input
              id="cam-id"
              dir="ltr"
              value={cameraId}
              onChange={(e) => setCameraId(e.target.value)}
              placeholder="cam001"
              disabled={!!camera}
            />
            <p className="text-xs text-muted-foreground">
              {camera
                ? copy.immutableId
                : copy.idHint}
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="cam-name">{copy.name}</Label>
            <Input
              id="cam-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={copy.namePlaceholder}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cam-location">{copy.location}</Label>
            <Input
              id="cam-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="25.2048, 55.2708"
            />
          </div>
          <div className="space-y-2">
            <Label>{copy.status}</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {cameraStatusOptions.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>
              {copy.confidenceThreshold}: {(threshold * 100).toFixed(0)}%
            </Label>
            <Input
              type="range"
              min={50}
              max={99}
              value={threshold * 100}
              onChange={(e) => setThreshold(Number(e.target.value) / 100)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {copy.cancel}
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
            {camera ? copy.saveChanges : copy.addCamera}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
