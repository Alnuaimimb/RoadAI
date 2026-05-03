import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getAdminDb, getAdminStorage } from "@/lib/firebase/admin";
import { resolveAppUrl } from "@/lib/server/app-url";
import {
  getCameraKitDownloadName,
  hasLocalCameraRuntimeBundle,
  type CameraKitPlatform,
  uploadCameraKit,
  validateCameraRuntimeBundle,
  validateHostedCameraRuntimeBundle,
} from "@/lib/server/camera-kit";
import { requireAdminRequest } from "@/lib/server/admin-auth";
import { resolvePlateRecognizerToken } from "@/lib/server/plate-recognizer";

export const runtime = "nodejs";

function getPlatform(
  request: NextRequest
): CameraKitPlatform | null {
  const platform = request.nextUrl.searchParams.get("platform");
  if (platform === "windows" || platform === "macos") {
    return platform;
  }

  return null;
}

function buildFirebaseStorageDownloadUrl(
  bucketName: string,
  objectPath: string,
  token: string
): string {
  return `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(
    bucketName
  )}/o/${encodeURIComponent(objectPath)}?alt=media&token=${encodeURIComponent(
    token
  )}`;
}

export async function POST(
  request: NextRequest,
  { params }: { params: { cameraId: string } }
) {
  try {
    const authResult = await requireAdminRequest(request);
    if (!authResult.ok) {
      return authResult.response;
    }

    const platform = getPlatform(request);
    if (!platform) {
      return NextResponse.json(
        { error: "platform must be windows or macos" },
        { status: 400 }
      );
    }

    const cameraId = params.cameraId;
    if (!cameraId) {
      return NextResponse.json({ error: "Missing camera ID" }, { status: 400 });
    }

    const cameraSnapshot = await getAdminDb()
      .collection("cameras")
      .doc(cameraId)
      .get();

    if (!cameraSnapshot.exists) {
      return NextResponse.json({ error: "Camera not found" }, { status: 404 });
    }

    const websiteUrl = resolveAppUrl(request);
    const secretKey = process.env.INGEST_API_SECRET ?? "";
    if (!websiteUrl || !secretKey) {
      return NextResponse.json(
        { error: "Camera kit configuration is incomplete on the server" },
        { status: 500 }
      );
    }

    if (await hasLocalCameraRuntimeBundle()) {
      await validateCameraRuntimeBundle();
    } else {
      await validateHostedCameraRuntimeBundle(websiteUrl, platform);
    }

    const bucket = getAdminStorage().bucket();
    const fileName = getCameraKitDownloadName(cameraId, platform);
    const storagePath = `camera-kits/generated/${cameraId}/${platform}/${randomUUID()}/${fileName}`;
    const file = bucket.file(storagePath);
    const downloadToken = randomUUID();

    const cameraData = cameraSnapshot.data() as Record<string, unknown>;
    const plateRecognizerToken = resolvePlateRecognizerToken(
      cameraData.plateRecognizerToken
    );

    await uploadCameraKit(
      {
        cameraId,
        platform,
        websiteUrl,
        secretKey,
        cameraIndex: 0,
        plateRecognizerToken,
      },
      file
    );

    await file.setMetadata({
      metadata: {
        firebaseStorageDownloadTokens: downloadToken,
      },
    });

    const downloadUrl = buildFirebaseStorageDownloadUrl(
      bucket.name,
      storagePath,
      downloadToken
    );

    return NextResponse.json({
      downloadUrl,
      fileName,
    });
  } catch (error) {
    console.error("Camera bundle link error:", error);
    return NextResponse.json(
      { error: "Failed to prepare camera kit download" },
      { status: 500 }
    );
  }
}
