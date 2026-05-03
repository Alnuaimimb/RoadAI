import { createReadStream } from "node:fs";
import { access, readdir } from "node:fs/promises";
import path from "node:path";
import { Readable, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import {
  Zip,
  ZipDeflate,
  ZipPassThrough,
  strToU8,
  type ZipDeflate as ZipDeflateFile,
  type ZipPassThrough as ZipPassThroughFile,
} from "fflate";
import { resolvePlateRecognizerToken } from "@/lib/server/plate-recognizer";

export type CameraKitPlatform = "windows" | "macos";

export type CameraKitOptions = {
  cameraId: string;
  platform: CameraKitPlatform;
  websiteUrl: string;
  secretKey: string;
  cameraIndex?: number;
  plateRecognizerToken?: string;
};

const CAMERA_RUNTIME_ROOT = path.join(process.cwd(), "camera-runtime");
const CAMERA_RUNTIME_SOURCE_DIR = path.join(CAMERA_RUNTIME_ROOT, "source");
const CAMERA_RUNTIME_MODELS_DIR = path.join(CAMERA_RUNTIME_ROOT, "models");
const CAMERA_RUNTIME_TEMPLATES_DIR = path.join(CAMERA_RUNTIME_ROOT, "templates");
const CAMERA_KIT_PUBLIC_ASSETS_ROOT = "camera-kit-assets";
const BINARY_EXTENSIONS = new Set([
  ".app",
  ".bin",
  ".dll",
  ".dylib",
  ".exe",
  ".icns",
  ".ico",
  ".jpg",
  ".jpeg",
  ".pdf",
  ".png",
  ".pt",
  ".pth",
  ".so",
  ".zip",
]);

type ZipEntry = ZipPassThroughFile | ZipDeflateFile;
type CameraKitAsset = { assetPath: string; zipPath: string };

function toZipPath(...segments: string[]): string {
  return segments.join("/").replace(/\\/g, "/");
}

function sanitizeForFileName(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]+/g, "-");
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

async function pathExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function walkFiles(
  baseDir: string,
  currentDir = baseDir
): Promise<Array<{ absolutePath: string; relativePath: string }>> {
  const entries = await readdir(currentDir, { withFileTypes: true });
  const files: Array<{ absolutePath: string; relativePath: string }> = [];

  for (const entry of entries) {
    if (entry.name === ".DS_Store" || entry.name === "__pycache__") {
      continue;
    }

    const absolutePath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkFiles(baseDir, absolutePath)));
      continue;
    }

    files.push({
      absolutePath,
      relativePath: path.relative(baseDir, absolutePath),
    });
  }

  files.sort((left, right) => left.relativePath.localeCompare(right.relativePath));
  return files;
}

function shouldStoreWithoutCompression(relativePath: string): boolean {
  const extension = path.extname(relativePath).toLowerCase();
  return BINARY_EXTENSIONS.has(extension) || relativePath.startsWith("models/");
}

function createZipEntry(relativePath: string): ZipEntry {
  if (shouldStoreWithoutCompression(relativePath)) {
    return new ZipPassThrough(relativePath);
  }

  return new ZipDeflate(relativePath, { level: 6 });
}

async function appendTextFile(
  zip: Zip,
  relativePath: string,
  content: string
): Promise<void> {
  const entry = createZipEntry(relativePath);
  zip.add(entry);
  entry.push(strToU8(content), true);
}

async function appendDiskFile(
  zip: Zip,
  absolutePath: string,
  relativePath: string
): Promise<void> {
  const entry = createZipEntry(relativePath);
  zip.add(entry);

  for await (const chunk of createReadStream(absolutePath)) {
    entry.push(new Uint8Array(chunk), false);
  }

  entry.push(new Uint8Array(0), true);
}

async function appendFetchedFile(
  zip: Zip,
  url: string,
  relativePath: string
): Promise<void> {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok || !response.body) {
    throw new Error(`Failed to fetch ${url} (${response.status})`);
  }

  const entry = createZipEntry(relativePath);
  zip.add(entry);

  const reader = response.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      if (value) {
        entry.push(value, false);
      }
    }
  } finally {
    reader.releaseLock();
  }

  entry.push(new Uint8Array(0), true);
}

function buildCameraConfig({
  cameraId,
  websiteUrl,
  secretKey,
  cameraIndex = 0,
  plateRecognizerToken,
}: Omit<CameraKitOptions, "platform">): string {
  const config: Record<string, unknown> = {
    website_url: websiteUrl,
    secret_key: secretKey,
    camera_id: cameraId,
    model_dir: "./models",
    camera_index: cameraIndex,
  };
  const resolvedPlateRecognizerToken =
    resolvePlateRecognizerToken(plateRecognizerToken);
  if (resolvedPlateRecognizerToken) {
    config.plate_recognizer_token = resolvedPlateRecognizerToken;
  }
  return `${JSON.stringify(config, null, 2)}\n`;
}

async function getTemplateFiles(platform: CameraKitPlatform) {
  const templateSources = [
    path.join(CAMERA_RUNTIME_TEMPLATES_DIR, "common"),
    path.join(CAMERA_RUNTIME_TEMPLATES_DIR, platform),
  ];

  const files: Array<{ absolutePath: string; relativePath: string }> = [];
  for (const templateSource of templateSources) {
    if (!(await pathExists(templateSource))) {
      continue;
    }

    files.push(...(await walkFiles(templateSource)));
  }

  return files;
}

function getPublicAssetUrl(websiteUrl: string, assetPath: string): string {
  return `${stripTrailingSlash(websiteUrl)}/${CAMERA_KIT_PUBLIC_ASSETS_ROOT}/${assetPath}`;
}

function getCameraKitAssets(platform: CameraKitPlatform): CameraKitAsset[] {
  const sharedAssets: CameraKitAsset[] = [
    { assetPath: "source/setup_wizard.py", zipPath: "setup_wizard.py" },
    { assetPath: "models/best_plate.pt", zipPath: "models/best_plate.pt" },
    { assetPath: "models/best_damage.pt", zipPath: "models/best_damage.pt" },
    { assetPath: "models/best_lamp.pt", zipPath: "models/best_lamp.pt" },
    { assetPath: "models/best_tint.pt", zipPath: "models/best_tint.pt" },
    { assetPath: "models/best_glass.pt", zipPath: "models/best_glass.pt" },
    { assetPath: "templates/common/README.txt", zipPath: "README.txt" },
  ];

  const platformAsset: CameraKitAsset =
    platform === "windows"
      ? {
          assetPath: "templates/windows/START_HERE.bat",
          zipPath: "START_HERE.bat",
        }
      : {
          assetPath: "templates/macos/START_HERE.command",
          zipPath: "START_HERE.command",
        };

  return [...sharedAssets, platformAsset];
}

export async function validateCameraRuntimeBundle(): Promise<void> {
  const requiredPaths = [
    CAMERA_RUNTIME_SOURCE_DIR,
    CAMERA_RUNTIME_MODELS_DIR,
    path.join(CAMERA_RUNTIME_SOURCE_DIR, "setup_wizard.py"),
    path.join(CAMERA_RUNTIME_MODELS_DIR, "best_plate.pt"),
    path.join(CAMERA_RUNTIME_MODELS_DIR, "best_damage.pt"),
    path.join(CAMERA_RUNTIME_MODELS_DIR, "best_lamp.pt"),
    path.join(CAMERA_RUNTIME_MODELS_DIR, "best_tint.pt"),
    path.join(CAMERA_RUNTIME_MODELS_DIR, "best_glass.pt"),
  ];

  for (const requiredPath of requiredPaths) {
    if (!(await pathExists(requiredPath))) {
      throw new Error(`Camera runtime bundle is missing ${requiredPath}`);
    }
  }
}

export async function hasLocalCameraRuntimeBundle(): Promise<boolean> {
  try {
    await validateCameraRuntimeBundle();
    return true;
  } catch {
    return false;
  }
}

export async function validateHostedCameraRuntimeBundle(
  websiteUrl: string,
  platform: CameraKitPlatform
): Promise<void> {
  for (const asset of getCameraKitAssets(platform)) {
    const response = await fetch(getPublicAssetUrl(websiteUrl, asset.assetPath), {
      method: "HEAD",
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(
        `Camera runtime asset is unavailable: ${asset.assetPath} (${response.status})`
      );
    }
  }
}

export function getCameraKitDownloadName(
  cameraId: string,
  platform: CameraKitPlatform
): string {
  return `roadwatch-camera-kit-${sanitizeForFileName(cameraId)}-${platform}.zip`;
}

export function createCameraKitStream(
  options: CameraKitOptions
): ReadableStream<Uint8Array> {
  const rootDir = `roadwatch-camera-kit-${sanitizeForFileName(options.cameraId)}`;

  return new ReadableStream<Uint8Array>({
    start(controller) {
      const zip = new Zip((error, chunk, final) => {
        if (error) {
          controller.error(error);
          return;
        }

        controller.enqueue(chunk);
        if (final) {
          controller.close();
        }
      });

      void (async () => {
        try {
          await appendTextFile(
            zip,
            toZipPath(rootDir, "camera.config"),
            buildCameraConfig(options)
          );

          if (await hasLocalCameraRuntimeBundle()) {
            const filesToAppend = [
              ...(await walkFiles(CAMERA_RUNTIME_SOURCE_DIR)).map((file) => ({
                absolutePath: file.absolutePath,
                zipPath: toZipPath(rootDir, file.relativePath),
              })),
              ...(await walkFiles(CAMERA_RUNTIME_MODELS_DIR))
                .filter((file) => !file.relativePath.startsWith("easyocr"))
                .map((file) => ({
                  absolutePath: file.absolutePath,
                  zipPath: toZipPath(rootDir, "models", file.relativePath),
                })),
              ...(await getTemplateFiles(options.platform)).map((file) => ({
                absolutePath: file.absolutePath,
                zipPath: toZipPath(rootDir, file.relativePath),
              })),
            ];

            for (const file of filesToAppend) {
              await appendDiskFile(zip, file.absolutePath, file.zipPath);
            }
          } else {
            for (const asset of getCameraKitAssets(options.platform)) {
              await appendFetchedFile(
                zip,
                getPublicAssetUrl(options.websiteUrl, asset.assetPath),
                toZipPath(rootDir, asset.zipPath)
              );
            }
          }

          zip.end();
        } catch (error) {
          controller.error(error);
        }
      })();
    },
  });
}

export async function uploadCameraKit(
  options: CameraKitOptions,
  destination: {
    createWriteStream: (options?: {
      resumable?: boolean;
      metadata?: {
        cacheControl?: string;
        contentDisposition?: string;
        contentType?: string;
      };
    }) => Writable;
  }
): Promise<void> {
  const stream = createCameraKitStream(options);
  const nodeStream = Readable.fromWeb(stream as NodeReadableStream);
  const writeStream = destination.createWriteStream({
    resumable: false,
    metadata: {
      contentType: "application/zip",
      contentDisposition: `attachment; filename="${getCameraKitDownloadName(
        options.cameraId,
        options.platform
      )}"`,
      cacheControl: "private, max-age=0, no-store",
    },
  });

  await pipeline(nodeStream, writeStream);
}
