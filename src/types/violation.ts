import type { ViolationType, ViolationStatus } from "@/lib/constants";

export interface ViolationItem {
  type: ViolationType;
  confidence: number;
}

export interface Violation {
  id: string;
  plateNumber: string;
  violationType: ViolationType;
  status: ViolationStatus;
  confidence: number;
  violations?: ViolationItem[];
  cameraId: string;
  cameraName: string;
  timestamp: Date;
  frameUrl?: string;
  plateCropUrl?: string;
  violationCropUrl?: string;
  clipUrl?: string;
  notes: string;
  verifiedBy?: string;
  verifiedAt?: Date;
  auditTrail: AuditEntry[];
}

export interface AuditEntry {
  id: string;
  action: string;
  userId: string;
  userName: string;
  timestamp: Date;
  details?: string;
}
