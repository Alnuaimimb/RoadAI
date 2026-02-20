import type { AlertSeverity } from "@/lib/constants";

export interface Alert {
  id: string;
  violationId: string;
  title: string;
  description: string;
  violationType?: string;
  plateNumber?: string;
  severity: AlertSeverity;
  cameraId: string;
  cameraName: string;
  timestamp: Date;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
}
