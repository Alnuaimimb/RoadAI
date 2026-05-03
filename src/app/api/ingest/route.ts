import { NextRequest, NextResponse } from "next/server";
import { getAdminDb, getAdminStorage } from "@/lib/firebase/admin";
import { ingestSchema } from "@/lib/schemas/ingest.schema";
import { checkRateLimit } from "@/lib/rate-limiter";
import { getViolationTypeLabel } from "@/lib/constants";
import {
  PLATE_RECOGNIZER_API_URL,
  resolvePlateRecognizerToken,
} from "@/lib/server/plate-recognizer";

function normalizePlate(value: string): string | null {
  const normalized = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return normalized.length >= 4 && normalized.length <= 10 ? normalized : null;
}

async function recognizePlateWithPR(imageBase64: string, token: string): Promise<string | null> {
  try {
    const buffer = Buffer.from(imageBase64, "base64");
    const formData = new FormData();
    formData.append("upload", new Blob([buffer], { type: "image/jpeg" }), "plate.jpg");

    const response = await fetch(PLATE_RECOGNIZER_API_URL, {
      method: "POST",
      headers: { Authorization: `Token ${token}` },
      body: formData,
    });

    if (!response.ok) return null;

    const data = await response.json() as {
      results?: Array<{ plate?: string; score?: number }>;
    };
    const result = data.results?.[0];
    if (!result?.plate) return null;
    if (typeof result.score === "number" && result.score < 0.75) return null;
    return normalizePlate(result.plate);
  } catch {
    return null;
  }
}

function getCameraConfidenceThreshold(cameraData: Record<string, unknown>): number {
  const config = cameraData.config as { confidenceThreshold?: unknown } | undefined;
  return typeof config?.confidenceThreshold === "number"
    ? config.confidenceThreshold
    : 0.75;
}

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

    // Use Plate Recognizer as the source of truth. Do not store fallback local OCR text.
    let finalPlateNumber: string | null = null;
    const prToken = resolvePlateRecognizerToken(cameraData.plateRecognizerToken);
    if (prToken && payload.plateCropBase64) {
      finalPlateNumber = await recognizePlateWithPR(payload.plateCropBase64, prToken);
    }
    if (!finalPlateNumber) {
      return NextResponse.json(
        { ignored: true, reason: "Plate Recognizer could not read the plate crop" },
        { status: 202 }
      );
    }

    const violationId = `v_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    // Normalize to violations array (support both old single and new multi format)
    const normalizedViolations = payload.violations ?? [
      { type: payload.violationType!, confidence: payload.confidence! },
    ];
    const confidenceThreshold = getCameraConfidenceThreshold(cameraData);
    const acceptedViolations = normalizedViolations.filter(
      (violation) => violation.confidence >= confidenceThreshold
    );
    if (!acceptedViolations.length) {
      return NextResponse.json(
        { ignored: true, reason: "Violation confidence is below the camera threshold" },
        { status: 202 }
      );
    }
    const primaryViolation = acceptedViolations.reduce((a, b) =>
      a.confidence >= b.confidence ? a : b
    );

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
      plateNumber: finalPlateNumber,
      violationType: primaryViolation.type,
      violations: acceptedViolations,
      status: "pending",
      confidence: primaryViolation.confidence,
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
      primaryViolation.confidence > 0.9
        ? "critical"
        : primaryViolation.confidence > 0.8
        ? "high"
        : primaryViolation.confidence > 0.7
        ? "medium"
        : "low";

    const typeLabels = acceptedViolations
      .map((v) => getViolationTypeLabel(v.type, "en"))
      .join(", ");

    const alertRef = await db.collection("alerts").add({
      violationId,
      title: `Detected ${typeLabels}`,
      description: `Plate ${finalPlateNumber} - ${cameraData.name || payload.cameraId}`,
      violationType: primaryViolation.type,
      plateNumber: finalPlateNumber,
      severity,
      cameraId: payload.cameraId,
      cameraName: cameraData.name || payload.cameraId,
      timestamp,
      acknowledged: false,
    });

    // 8. Update camera lastEventAt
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
