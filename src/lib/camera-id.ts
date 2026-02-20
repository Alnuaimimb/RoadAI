import { normalizeLocale, type AppLocale } from "@/lib/constants";

const CAMERA_ID_PATTERN = /^[A-Za-z0-9_-]{3,64}$/;

export function normalizeCameraId(value: string): string {
  return value.trim();
}

export function validateCameraId(value: string, locale?: AppLocale): string | null {
  const safeLocale = normalizeLocale(locale);

  if (!value) {
    return safeLocale === "ar" ? "معرف الكاميرا مطلوب" : "Camera ID is required";
  }

  if (!CAMERA_ID_PATTERN.test(value)) {
    return safeLocale === "ar"
      ? "معرف الكاميرا يجب أن يكون 3-64 حرفًا ويحتوي فقط على أحرف أو أرقام أو - أو _"
      : "Camera ID must be 3-64 characters and contain only letters, numbers, - or _";
  }

  return null;
}
