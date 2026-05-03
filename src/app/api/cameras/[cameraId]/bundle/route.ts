import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import { requireAdminRequest } from "@/lib/server/admin-auth";
import { resolveAppUrl } from "@/lib/server/app-url";
import {
  createCameraKitStream,
  getCameraKitDownloadName,
  hasLocalCameraRuntimeBundle,
  type CameraKitPlatform,
  validateHostedCameraRuntimeBundle,
  validateCameraRuntimeBundle,
} from "@/lib/server/camera-kit";
import { verifyCameraKitDownloadToken } from "@/lib/server/camera-kit-download-token";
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

export async function GET(
  request: NextRequest,
  { params }: { params: { cameraId: string } }
) {
  try {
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

    const downloadToken = request.nextUrl.searchParams.get("downloadToken");
    if (downloadToken) {
      const tokenResult = verifyCameraKitDownloadToken(
        downloadToken,
        cameraId,
        platform
      );
      if (!tokenResult.ok) {
        return NextResponse.json({ error: tokenResult.error }, { status: 401 });
      }
    } else {
      const authResult = await requireAdminRequest(request);
      if (!authResult.ok) {
        return authResult.response;
      }
    }

    const cameraSnapshot = await getAdminDb()
      .collection("cameras")
      .doc(cameraId)
      .get();

    if (!cameraSnapshot.exists) {
      return NextResponse.json({ error: "Camera not found" }, { status: 404 });
    }

    const cameraData = cameraSnapshot.data() as Record<string, unknown>;
    const plateRecognizerToken = resolvePlateRecognizerToken(
      cameraData.plateRecognizerToken
    );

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

    const stream = createCameraKitStream({
      cameraId,
      platform,
      websiteUrl,
      secretKey,
      cameraIndex: 0,
      plateRecognizerToken,
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${getCameraKitDownloadName(
          cameraId,
          platform
        )}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Camera bundle error:", error);
    return NextResponse.json(
      { error: "Failed to build camera kit" },
      { status: 500 }
    );
  }
}
