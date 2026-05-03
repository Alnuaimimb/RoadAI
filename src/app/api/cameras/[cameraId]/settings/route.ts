import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import { requireAdminRequest } from "@/lib/server/admin-auth";
import { resolvePlateRecognizerToken } from "@/lib/server/plate-recognizer";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { cameraId: string } }
) {
  try {
    const authResult = await requireAdminRequest(request);
    if (!authResult.ok) return authResult.response;

    const { cameraId } = params;
    if (!cameraId) {
      return NextResponse.json({ error: "Missing camera ID" }, { status: 400 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const { plateRecognizerToken } = body as {
      plateRecognizerToken?: string;
    };

    const db = getAdminDb();
    const cameraRef = db.collection("cameras").doc(cameraId);
    const snap = await cameraRef.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Camera not found" }, { status: 404 });
    }

    const update: Record<string, unknown> = {
      plateRecognizerToken: resolvePlateRecognizerToken(plateRecognizerToken),
    };

    await cameraRef.update(update);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Camera settings update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
