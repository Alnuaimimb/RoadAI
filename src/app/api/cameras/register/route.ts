import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";
import { resolveAppUrl } from "@/lib/server/app-url";
import { requireAdminRequest } from "@/lib/server/admin-auth";
import { resolvePlateRecognizerToken } from "@/lib/server/plate-recognizer";

const ALL_VIOLATION_TYPES = ["illegal_tint", "damaged_body", "broken_window"];

export async function POST(request: NextRequest) {
  try {
    const authResult = await requireAdminRequest(request);
    if (!authResult.ok) {
      return authResult.response;
    }

    // 2. Parse request body
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const { name, location, plateRecognizerToken } = body as {
      name?: string;
      location?: string;
      plateRecognizerToken?: string;
    };
    if (!name?.trim()) {
      return NextResponse.json({ error: "Camera name is required" }, { status: 400 });
    }

    // 3. Generate a unique camera ID
    const db = getAdminDb();
    let cameraId = "";

    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate =
        "cam_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const existing = await db.collection("cameras").doc(candidate).get();
      if (!existing.exists) {
        cameraId = candidate;
        break;
      }
    }

    if (!cameraId) {
      return NextResponse.json({ error: "Failed to generate unique camera ID" }, { status: 500 });
    }

    const resolvedPlateRecognizerToken =
      resolvePlateRecognizerToken(plateRecognizerToken);

    // 4. Create the camera document in Firestore
    await db.collection("cameras").doc(cameraId).set({
      name: name.trim(),
      location: location?.trim() || "Not specified",
      status: "online",
      ocrMode: "plate_recognizer_api",
      plateRecognizerToken: resolvedPlateRecognizerToken,
      config: {
        confidenceThreshold: 0.75,
        enabledViolationTypes: ALL_VIOLATION_TYPES,
        tintThreshold: 0.7,
      },
      lastEventAt: null,
      createdAt: FieldValue.serverTimestamp(),
    });

    // 5. Build the pre-filled camera.config for download
    const appUrl = resolveAppUrl(request);
    const config = {
      website_url: appUrl,
      secret_key: process.env.INGEST_API_SECRET ?? "",
      camera_id: cameraId,
      model_dir: "./models",
      camera_index: 0,
      plate_recognizer_token: resolvedPlateRecognizerToken,
    };

    return NextResponse.json({ cameraId, config }, { status: 201 });
  } catch (error) {
    console.error("Camera register error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
