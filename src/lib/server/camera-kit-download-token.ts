import { createHmac, timingSafeEqual } from "node:crypto";
import type { CameraKitPlatform } from "@/lib/server/camera-kit";

type CameraKitDownloadTokenPayload = {
  cameraId: string;
  platform: CameraKitPlatform;
  exp: number;
};

type CameraKitDownloadTokenResult =
  | { ok: true; payload: CameraKitDownloadTokenPayload }
  | { ok: false; error: string };

const CAMERA_KIT_DOWNLOAD_TOKEN_VERSION = "v1";
const CAMERA_KIT_DOWNLOAD_TOKEN_TTL_MS = 5 * 60 * 1000;

function getCameraKitDownloadTokenSecret(): string {
  const secret =
    process.env.CAMERA_KIT_DOWNLOAD_SECRET ?? process.env.INGEST_API_SECRET;
  if (!secret) {
    throw new Error("Camera kit download token secret is not configured");
  }

  return secret;
}

function toBase64Url(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}

function fromBase64Url(value: string): string {
  return Buffer.from(value, "base64url").toString("utf8");
}

function createSignature(value: string): string {
  return createHmac("sha256", getCameraKitDownloadTokenSecret())
    .update(value)
    .digest("base64url");
}

function signaturesMatch(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return timingSafeEqual(leftBuffer, rightBuffer);
}

export function createCameraKitDownloadToken(
  cameraId: string,
  platform: CameraKitPlatform
): string {
  const payload: CameraKitDownloadTokenPayload = {
    cameraId,
    platform,
    exp: Date.now() + CAMERA_KIT_DOWNLOAD_TOKEN_TTL_MS,
  };

  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signedValue = `${CAMERA_KIT_DOWNLOAD_TOKEN_VERSION}.${encodedPayload}`;
  const signature = createSignature(signedValue);
  return `${signedValue}.${signature}`;
}

export function verifyCameraKitDownloadToken(
  token: string,
  expectedCameraId: string,
  expectedPlatform: CameraKitPlatform
): CameraKitDownloadTokenResult {
  const [version, encodedPayload, signature] = token.split(".");
  if (!version || !encodedPayload || !signature) {
    return { ok: false, error: "Missing download token fields" };
  }

  if (version !== CAMERA_KIT_DOWNLOAD_TOKEN_VERSION) {
    return { ok: false, error: "Unsupported download token version" };
  }

  const signedValue = `${version}.${encodedPayload}`;
  const expectedSignature = createSignature(signedValue);
  if (!signaturesMatch(signature, expectedSignature)) {
    return { ok: false, error: "Invalid download token signature" };
  }

  let payload: CameraKitDownloadTokenPayload;
  try {
    payload = JSON.parse(
      fromBase64Url(encodedPayload)
    ) as CameraKitDownloadTokenPayload;
  } catch {
    return { ok: false, error: "Invalid download token payload" };
  }

  if (payload.exp <= Date.now()) {
    return { ok: false, error: "Download token expired" };
  }

  if (payload.cameraId !== expectedCameraId) {
    return { ok: false, error: "Download token camera mismatch" };
  }

  if (payload.platform !== expectedPlatform) {
    return { ok: false, error: "Download token platform mismatch" };
  }

  return { ok: true, payload };
}
