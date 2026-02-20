import { NextRequest, NextResponse } from "next/server";
import { getAdminDb, getAdminStorage } from "@/lib/firebase/admin";
import { ingestSchema } from "@/lib/schemas/ingest.schema";
import { checkRateLimit } from "@/lib/rate-limiter";
import { FieldValue } from "firebase-admin/firestore";
import { getViolationTypeLabel } from "@/lib/constants";

export async function POST(request: NextRequest) {
  try {
    // 1. Auth check
    const authHeader = request.headers.get("authorization");
    const expectedSecret = process.env.INGEST_API_SECRET;

    if (!expectedSecret || !authHeader || authHeader !== `Bearer ${expectedSecret}`) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
    }

    // 2. Parse and validate body
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "صيغة JSON غير صحيحة" }, { status: 400 });
    }

    const result = ingestSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { error: "فشل التحقق من البيانات", details: result.error.issues },
        { status: 400 }
      );
    }

    const payload = result.data;

    // 3. Rate limit per camera
    const rateCheck = checkRateLimit(payload.cameraId);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "تم تجاوز الحد المسموح للطلبات" },
        { status: 429 }
      );
    }

    const db = getAdminDb();

    // 4. Verify camera exists
    const cameraDoc = await db.collection("cameras").doc(payload.cameraId).get();
    if (!cameraDoc.exists) {
      return NextResponse.json(
        { error: "الكاميرا غير موجودة" },
        { status: 404 }
      );
    }

    const cameraData = cameraDoc.data()!;
    const violationId = `v_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    // 5. Upload evidence to Storage
    let frameUrl: string | undefined;
    let plateCropUrl: string | undefined;
    let violationCropUrl: string | undefined;

    if (payload.frameBase64) {
      const bucket = getAdminStorage().bucket();
      const buffer = Buffer.from(payload.frameBase64, "base64");
      const file = bucket.file(`evidence/${violationId}/frame.jpg`);
      await file.save(buffer, { contentType: "image/jpeg" });
      await file.makePublic();
      frameUrl = file.publicUrl();
    } else if (payload.evidenceUrl) {
      frameUrl = payload.evidenceUrl;
    }

    if (payload.plateCropBase64) {
      const bucket = getAdminStorage().bucket();
      const buffer = Buffer.from(payload.plateCropBase64, "base64");
      const file = bucket.file(`evidence/${violationId}/plate-crop.jpg`);
      await file.save(buffer, { contentType: "image/jpeg" });
      await file.makePublic();
      plateCropUrl = file.publicUrl();
    }

    if (payload.violationCropBase64) {
      const bucket = getAdminStorage().bucket();
      const buffer = Buffer.from(payload.violationCropBase64, "base64");
      const file = bucket.file(`evidence/${violationId}/violation-crop.jpg`);
      await file.save(buffer, { contentType: "image/jpeg" });
      await file.makePublic();
      violationCropUrl = file.publicUrl();
    }

    const timestamp = new Date(payload.timestamp);

    // 6. Create violation document
    await db.collection("violations").doc(violationId).set({
      plateNumber: payload.plateNumber.toUpperCase(),
      violationType: payload.violationType,
      status: "pending",
      confidence: payload.confidence,
      cameraId: payload.cameraId,
      cameraName: cameraData.name || payload.cameraId,
      timestamp,
      frameUrl: frameUrl || null,
      plateCropUrl: plateCropUrl || null,
      violationCropUrl: violationCropUrl || null,
      clipUrl: payload.clipUrl || null,
      notes: "",
      auditTrail: [
        {
          id: `audit_${Date.now()}`,
          action: "Detection created",
          userId: "system",
          userName: "System",
          timestamp,
        },
      ],
    });

    // 7. Create alert
    const severity =
      payload.confidence > 0.9
        ? "critical"
        : payload.confidence > 0.8
        ? "high"
        : payload.confidence > 0.7
        ? "medium"
        : "low";

    const typeLabel = getViolationTypeLabel(payload.violationType, "en");

    const alertRef = await db.collection("alerts").add({
      violationId,
      title: `Detected ${typeLabel}`,
      description: `Plate ${payload.plateNumber.toUpperCase()} - ${cameraData.name || payload.cameraId}`,
      violationType: payload.violationType,
      plateNumber: payload.plateNumber.toUpperCase(),
      severity,
      cameraId: payload.cameraId,
      cameraName: cameraData.name || payload.cameraId,
      timestamp,
      acknowledged: false,
    });

    // 8. Update daily aggregates atomically
    const dateStr = timestamp.toISOString().split("T")[0];
    const hour = timestamp.getHours();
    const aggRef = db.collection("dailyAggregates").doc(dateStr);

    await db.runTransaction(async (tx) => {
      const aggDoc = await tx.get(aggRef);
      if (aggDoc.exists) {
        tx.update(aggRef, {
          total: FieldValue.increment(1),
          [`byType.${payload.violationType}`]: FieldValue.increment(1),
          [`byStatus.pending`]: FieldValue.increment(1),
          [`byCamera.${payload.cameraId}`]: FieldValue.increment(1),
          [`byHour.${hour}`]: FieldValue.increment(1),
        });
      } else {
        const byHour = Array(24).fill(0);
        byHour[hour] = 1;
        tx.set(aggRef, {
          date: dateStr,
          total: 1,
          byType: { [payload.violationType]: 1 },
          byStatus: { pending: 1 },
          byCamera: { [payload.cameraId]: 1 },
          byHour,
        });
      }
    });

    // 9. Update camera lastEventAt
    await db.collection("cameras").doc(payload.cameraId).update({
      lastEventAt: timestamp,
    });

    return NextResponse.json(
      { violationId, alertId: alertRef.id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Ingestion error:", error);
    return NextResponse.json(
      { error: "خطأ داخلي في الخادم" },
      { status: 500 }
    );
  }
}
