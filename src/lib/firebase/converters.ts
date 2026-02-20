import {
  type DocumentData,
  type QueryDocumentSnapshot,
  type SnapshotOptions,
  type FirestoreDataConverter,
  Timestamp,
} from "firebase/firestore";
import type { Violation } from "@/types/violation";
import type { Alert } from "@/types/alert";
import type { Camera } from "@/types/camera";
import type { DailyAggregate } from "@/types/analytics";

function toDate(value: unknown): Date {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === "string") return new Date(value);
  return new Date();
}

function toDateOrNull(value: unknown): Date | null {
  if (!value) return null;
  return toDate(value);
}

export const violationConverter: FirestoreDataConverter<Violation> = {
  toFirestore(violation: Violation): DocumentData {
    return {
      plateNumber: violation.plateNumber,
      violationType: violation.violationType,
      status: violation.status,
      confidence: violation.confidence,
      cameraId: violation.cameraId,
      cameraName: violation.cameraName,
      timestamp: Timestamp.fromDate(violation.timestamp),
      frameUrl: violation.frameUrl || null,
      plateCropUrl: violation.plateCropUrl || null,
      violationCropUrl: violation.violationCropUrl || null,
      clipUrl: violation.clipUrl || null,
      notes: violation.notes,
      verifiedBy: violation.verifiedBy || null,
      verifiedAt: violation.verifiedAt ? Timestamp.fromDate(violation.verifiedAt) : null,
      auditTrail: violation.auditTrail.map((a) => ({
        ...a,
        timestamp: Timestamp.fromDate(a.timestamp),
      })),
    };
  },
  fromFirestore(
    snapshot: QueryDocumentSnapshot<DocumentData>,
    options?: SnapshotOptions
  ): Violation {
    const data = snapshot.data(options);
    return {
      id: snapshot.id,
      plateNumber: data.plateNumber,
      violationType: data.violationType,
      status: data.status,
      confidence: data.confidence,
      cameraId: data.cameraId,
      cameraName: data.cameraName,
      timestamp: toDate(data.timestamp),
      frameUrl: data.frameUrl || undefined,
      plateCropUrl: data.plateCropUrl || undefined,
      violationCropUrl: data.violationCropUrl || undefined,
      clipUrl: data.clipUrl || undefined,
      notes: data.notes || "",
      verifiedBy: data.verifiedBy || undefined,
      verifiedAt: toDateOrNull(data.verifiedAt) || undefined,
      auditTrail: (data.auditTrail || []).map((a: Record<string, unknown>) => ({
        id: a.id as string,
        action: a.action as string,
        userId: a.userId as string,
        userName: a.userName as string,
        timestamp: toDate(a.timestamp),
        details: (a.details as string) || undefined,
      })),
    };
  },
};

export const alertConverter: FirestoreDataConverter<Alert> = {
  toFirestore(alert: Alert): DocumentData {
    return {
      violationId: alert.violationId,
      title: alert.title,
      description: alert.description,
      violationType: alert.violationType || null,
      plateNumber: alert.plateNumber || null,
      severity: alert.severity,
      cameraId: alert.cameraId,
      cameraName: alert.cameraName,
      timestamp: Timestamp.fromDate(alert.timestamp),
      acknowledged: alert.acknowledged,
      acknowledgedBy: alert.acknowledgedBy || null,
      acknowledgedAt: alert.acknowledgedAt ? Timestamp.fromDate(alert.acknowledgedAt) : null,
    };
  },
  fromFirestore(
    snapshot: QueryDocumentSnapshot<DocumentData>,
    options?: SnapshotOptions
  ): Alert {
    const data = snapshot.data(options);
    return {
      id: snapshot.id,
      violationId: data.violationId,
      title: data.title,
      description: data.description,
      violationType: data.violationType || undefined,
      plateNumber: data.plateNumber || undefined,
      severity: data.severity,
      cameraId: data.cameraId,
      cameraName: data.cameraName,
      timestamp: toDate(data.timestamp),
      acknowledged: data.acknowledged || false,
      acknowledgedBy: data.acknowledgedBy || undefined,
      acknowledgedAt: toDateOrNull(data.acknowledgedAt) || undefined,
    };
  },
};

export const cameraConverter: FirestoreDataConverter<Camera> = {
  toFirestore(camera: Camera): DocumentData {
    return {
      name: camera.name,
      location: camera.location,
      status: camera.status,
      lastEventAt: camera.lastEventAt ? Timestamp.fromDate(camera.lastEventAt) : null,
      config: camera.config,
      createdAt: Timestamp.fromDate(camera.createdAt),
    };
  },
  fromFirestore(
    snapshot: QueryDocumentSnapshot<DocumentData>,
    options?: SnapshotOptions
  ): Camera {
    const data = snapshot.data(options);
    return {
      id: snapshot.id,
      name: data.name,
      location: data.location,
      status: data.status,
      lastEventAt: toDateOrNull(data.lastEventAt),
      config: data.config || { confidenceThreshold: 0.75, enabledViolationTypes: [] },
      createdAt: toDate(data.createdAt),
    };
  },
};

export const dailyAggregateConverter: FirestoreDataConverter<DailyAggregate> = {
  toFirestore(agg: DailyAggregate): DocumentData {
    return { ...agg };
  },
  fromFirestore(
    snapshot: QueryDocumentSnapshot<DocumentData>,
    options?: SnapshotOptions
  ): DailyAggregate {
    const data = snapshot.data(options);
    return {
      date: data.date || snapshot.id,
      total: data.total || 0,
      byType: data.byType || {},
      byStatus: data.byStatus || {},
      byCamera: data.byCamera || {},
      byHour: data.byHour || Array(24).fill(0),
    };
  },
};
