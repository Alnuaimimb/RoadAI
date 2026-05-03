export const PLATE_RECOGNIZER_API_URL =
  "https://api.platerecognizer.com/v1/plate-reader/";

const SNAPSHOT_CLOUD_DEFAULT_TOKEN =
  "916febb2036f30354e3ea09a227bb2e5a76df96b";

export function resolvePlateRecognizerToken(value?: unknown): string {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }

  return (
    process.env.PLATE_RECOGNIZER_API_TOKEN?.trim() ||
    SNAPSHOT_CLOUD_DEFAULT_TOKEN
  );
}
