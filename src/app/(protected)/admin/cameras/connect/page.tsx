"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle, Circle, Download, Loader2, MonitorCheck, Wifi, WifiOff } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import { useLocale } from "@/hooks/use-locale";
import { subscribeToCamera } from "@/services/cameras.service";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Camera } from "@/types";

type CameraKitPlatform = "windows" | "macos";

type RegisteredCamera = {
  cameraId: string;
};

const COPY = {
  ar: {
    back: "العودة إلى الكاميرات",
    title: "ربط كاميرا جديدة",
    subtitle: "سجّل الكاميرا ثم حمّل الحزمة الكاملة المناسبة لجهازك وشغّلها محليًا.",
    steps: ["تسجيل الكاميرا", "تحميل الحزمة", "انتظار أول كشف"],
    step1: {
      heading: "سمِّ الكاميرا",
      nameLabel: "اسمك أو اسم الكاميرا",
      namePlaceholder: "مثال: كاميرا أحمد",
      locationLabel: "الموقع (اختياري)",
      locationPlaceholder: "مثال: مكتب أبوظبي",
      prTokenLabel: "رمز API من Plate Recognizer (اختياري)",
      prTokenPlaceholder: "اتركه فارغًا لاستخدام الرمز الافتراضي",
      next: "تسجيل الكاميرا",
      creating: "جارٍ الإنشاء...",
      errorEmpty: "يرجى إدخال اسم للكاميرا",
    },
    step2: {
      heading: "حمّل حزمة الكاميرا",
      registered: "تم تسجيل الكاميرا",
      cameraId: "معرّف الكاميرا",
      prTokenLabel: "رمز API من Plate Recognizer (اختياري)",
      prTokenPlaceholder: "اتركه فارغًا لاستخدام الرمز الافتراضي",
      info: "كل ملف ZIP يحتوي على camera.config والـ models والـ wizard ورمز Plate Recognizer المجهز.",
      windows: "تحميل Windows",
      macos: "تحميل macOS",
      instructions: "بعد التحميل: فك الضغط ثم شغّل START_HERE داخل المجلد المستخرج.",
      note: "إذا كنت تستخدم نفس الكاميرا على جهاز آخر، أعد تنزيل الحزمة من هذه الصفحة بدل تعديل الملفات يدويًا.",
      continue: "انتقال إلى انتظار الاتصال",
      downloading: "جارٍ التحميل...",
    },
    step3: {
      heading: "انتظار أول كشف",
      waiting: "بانتظار أول مخالفة تصل من هذه الكاميرا...",
      checking: "تتم المتابعة مباشرة من قاعدة البيانات",
      connected: "تم الاتصال! وصلت أول مخالفة من الكاميرا",
      viewViolations: "عرض المخالفات",
      finish: "إنهاء",
    },
  },
  en: {
    back: "Back to Cameras",
    title: "Connect a New Camera",
    subtitle: "Register the camera, download the full kit for the computer, then run it locally.",
    steps: ["Register Camera", "Download Kit", "Wait for First Detection"],
    step1: {
      heading: "Name the Camera",
      nameLabel: "Your name or camera label",
      namePlaceholder: "e.g. Ahmed's Laptop",
      locationLabel: "Location (optional)",
      locationPlaceholder: "e.g. Abu Dhabi Office",
      prTokenLabel: "Plate Recognizer API Token (optional)",
      prTokenPlaceholder: "Leave blank to use the default token",
      next: "Register Camera",
      creating: "Creating...",
      errorEmpty: "Please enter a camera name",
    },
    step2: {
      heading: "Download the Camera Kit",
      registered: "Camera registered",
      cameraId: "Camera ID",
      prTokenLabel: "Plate Recognizer API Token (optional)",
      prTokenPlaceholder: "Leave blank to use the default token",
      info: "Each ZIP includes camera.config, the wizard, all YOLO models, and the configured Plate Recognizer token.",
      windows: "Download for Windows",
      macos: "Download for macOS",
      instructions: "After the download finishes: extract the ZIP and open START_HERE inside the extracted folder.",
      note: "If you move this camera to another computer later, download a fresh kit from this page instead of editing files by hand.",
      continue: "Continue to Connection Status",
      downloading: "Downloading...",
    },
    step3: {
      heading: "Wait for the First Detection",
      waiting: "Waiting for this camera to send its first violation...",
      checking: "Watching the live camera record in Firestore",
      connected: "Connected! First violation received",
      viewViolations: "View Violations",
      finish: "Finish",
    },
  },
} as const;

function StepDots({
  current,
  labels,
}: {
  current: number;
  labels: readonly string[];
}) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {labels.map((label, index) => (
        <div key={label} className="flex items-center gap-2">
          <div className="flex flex-col items-center gap-1">
            {index < current ? (
              <CheckCircle className="h-6 w-6 text-green-500" />
            ) : index === current ? (
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary">
                <span className="text-xs font-bold text-primary-foreground">
                  {index + 1}
                </span>
              </div>
            ) : (
              <Circle className="h-6 w-6 text-muted-foreground" />
            )}
            <span
              className={`text-xs ${
                index === current
                  ? "font-medium text-foreground"
                  : index < current
                    ? "text-green-500"
                    : "text-muted-foreground"
              }`}
            >
              {label}
            </span>
          </div>
          {index < labels.length - 1 && (
            <div
              className={`mb-5 h-px w-8 ${
                index < current ? "bg-green-500" : "bg-border"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function triggerBrowserDownload(downloadUrl: string) {
  const link = document.createElement("a");
  link.href = downloadUrl;
  document.body.appendChild(link);
  link.click();

  window.setTimeout(() => {
    link.remove();
  }, 5_000);
}

async function readErrorMessage(response: Response): Promise<string> {
  const text = await response.text();
  if (!text) {
    return "Download failed";
  }

  try {
    const data = JSON.parse(text) as { error?: string };
    if (data.error) {
      return data.error;
    }
  } catch {
    // The backend can return plain text if the platform fails before JSON serialization.
  }

  return text;
}

export default function ConnectCameraPage() {
  const router = useRouter();
  const { locale } = useLocale();
  const c = COPY[locale];
  const isRtl = locale === "ar";

  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [plateRecognizerToken, setPlateRecognizerToken] = useState("");
  const [error, setError] = useState("");
  const [registering, setRegistering] = useState(false);
  const [downloading, setDownloading] = useState<CameraKitPlatform | null>(null);
  const [registered, setRegistered] = useState<RegisteredCamera | null>(null);
  const [camera, setCamera] = useState<Camera | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (step !== 2 || !registered) {
      return;
    }

    const unsubscribe = subscribeToCamera(registered.cameraId, (nextCamera) => {
      setCamera(nextCamera);
      if (nextCamera?.lastEventAt) {
        setConnected(true);
      }
    });

    return unsubscribe;
  }, [registered, step]);

  const handleRegister = async () => {
    if (!name.trim()) {
      setError(c.step1.errorEmpty);
      return;
    }

    setError("");
    setRegistering(true);

    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error("Not authenticated");
      }

      const idToken = await user.getIdToken();
      const trimmedPlateRecognizerToken = plateRecognizerToken.trim();
      const response = await fetch("/api/cameras/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          location: location.trim(),
          ...(trimmedPlateRecognizerToken
            ? { plateRecognizerToken: trimmedPlateRecognizerToken }
            : {}),
        }),
      });

      const data = (await response.json()) as
        | RegisteredCamera
        | { error?: string };

      if (!response.ok) {
        throw new Error(
          "error" in data && data.error ? data.error : "Registration failed"
        );
      }

      setRegistered(data as RegisteredCamera);
      setStep(1);
    } catch (nextError) {
      setError(
        nextError instanceof Error ? nextError.message : "Something went wrong"
      );
    } finally {
      setRegistering(false);
    }
  };

  const handleDownload = async (platform: CameraKitPlatform) => {
    if (!registered) return;

    setError("");
    setDownloading(platform);

    try {
      const user = auth.currentUser;
      if (!user) throw new Error("Not authenticated");

      const idToken = await user.getIdToken();
      const trimmedPlateRecognizerToken = plateRecognizerToken.trim();

      // Update token before generating the kit (in case user changed it in step 2)
      if (trimmedPlateRecognizerToken) {
        await fetch(`/api/cameras/${registered.cameraId}/settings`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
          body: JSON.stringify({ plateRecognizerToken: trimmedPlateRecognizerToken }),
        });
      }
      const response = await fetch(
        `/api/cameras/${registered.cameraId}/bundle-link?platform=${platform}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(await readErrorMessage(response));
      }

      const data = (await response.json()) as
        | { downloadUrl: string; fileName?: string }
        | { error?: string };

      if (!("downloadUrl" in data) || !data.downloadUrl) {
        throw new Error(
          "error" in data && data.error ? data.error : "Download failed"
        );
      }

      triggerBrowserDownload(data.downloadUrl);
    } catch (nextError) {
      setError(
        nextError instanceof Error ? nextError.message : "Something went wrong"
      );
      return;
    } finally {
      setDownloading(null);
    }

    setStep(2);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8 py-6">
      <Link
        href="/admin/cameras"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        {isRtl ? (
          <ArrowRight className="h-4 w-4" />
        ) : (
          <ArrowLeft className="h-4 w-4" />
        )}
        {c.back}
      </Link>

      <div className="space-y-1">
        <h1 className="text-2xl font-bold">{c.title}</h1>
        <p className="text-muted-foreground">{c.subtitle}</p>
      </div>

      <StepDots current={step} labels={c.steps} />

      <Card>
        <CardContent className="space-y-6 p-6">
          {step === 0 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold">{c.step1.heading}</h2>

              <div className="space-y-2">
                <Label htmlFor="cam-name">{c.step1.nameLabel}</Label>
                <Input
                  id="cam-name"
                  placeholder={c.step1.namePlaceholder}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      void handleRegister();
                    }
                  }}
                  disabled={registering}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="cam-location">{c.step1.locationLabel}</Label>
                <Input
                  id="cam-location"
                  placeholder={c.step1.locationPlaceholder}
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  disabled={registering}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="pr-token">{c.step1.prTokenLabel}</Label>
                <Input
                  id="pr-token"
                  type="password"
                  placeholder={c.step1.prTokenPlaceholder}
                  value={plateRecognizerToken}
                  onChange={(event) => setPlateRecognizerToken(event.target.value)}
                  disabled={registering}
                />
              </div>

              {error && <p className="text-sm text-red-500">{error}</p>}

              <Button
                onClick={() => void handleRegister()}
                disabled={registering}
                className="w-full"
              >
                {registering ? (
                  <>
                    <Loader2 className="me-2 h-4 w-4 animate-spin" />
                    {c.step1.creating}
                  </>
                ) : (
                  c.step1.next
                )}
              </Button>
            </div>
          )}

          {step === 1 && registered && (
            <div className="space-y-5">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 shrink-0 text-green-500" />
                <h2 className="text-lg font-semibold">{c.step2.heading}</h2>
              </div>

              <div className="space-y-1 rounded-lg bg-muted p-4">
                <p className="text-xs text-muted-foreground">{c.step2.cameraId}</p>
                <p className="font-mono text-base font-semibold">
                  {registered.cameraId}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pr-token-step2">{c.step2.prTokenLabel}</Label>
                <Input
                  id="pr-token-step2"
                  type="password"
                  placeholder={c.step2.prTokenPlaceholder}
                  value={plateRecognizerToken}
                  onChange={(e) => setPlateRecognizerToken(e.target.value)}
                  disabled={downloading !== null}
                />
              </div>

              <p className="text-sm text-muted-foreground">{c.step2.info}</p>

              <div className="grid gap-3 sm:grid-cols-2">
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={() => void handleDownload("windows")}
                  disabled={downloading !== null}
                >
                  {downloading === "windows" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  {downloading === "windows"
                    ? c.step2.downloading
                    : c.step2.windows}
                </Button>
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={() => void handleDownload("macos")}
                  disabled={downloading !== null}
                >
                  {downloading === "macos" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  {downloading === "macos"
                    ? c.step2.downloading
                    : c.step2.macos}
                </Button>
              </div>

              <div className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
                <p>{c.step2.instructions}</p>
                <p className="mt-2">{c.step2.note}</p>
              </div>

              {error && <p className="text-sm text-red-500">{error}</p>}

              <Button className="w-full" onClick={() => setStep(2)}>
                {c.step2.continue}
              </Button>
            </div>
          )}

          {step === 2 && registered && (
            <div className="space-y-6">
              <div className="flex items-center gap-2">
                <MonitorCheck className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">{c.step3.heading}</h2>
              </div>

              <div
                className={`flex flex-col items-center gap-3 rounded-xl border-2 p-6 text-center transition-all duration-500 ${
                  connected
                    ? "border-green-500 bg-green-500/10"
                    : "border-border bg-muted/30"
                }`}
              >
                {connected ? (
                  <>
                    <Wifi className="h-10 w-10 text-green-500" />
                    <p className="text-base font-semibold text-green-600 dark:text-green-400">
                      {c.step3.connected}
                    </p>
                    {camera?.lastEventAt && (
                      <p className="font-mono text-xs text-muted-foreground">
                        {camera.lastEventAt.toLocaleString()}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <WifiOff className="h-10 w-10 text-muted-foreground" />
                    <p className="text-sm font-medium">{c.step3.waiting}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      {c.step3.checking}
                    </div>
                  </>
                )}
              </div>

              <div className="flex gap-3">
                {connected && (
                  <Button variant="outline" className="flex-1" asChild>
                    <Link href="/violations">{c.step3.viewViolations}</Link>
                  </Button>
                )}
                <Button
                  className="flex-1"
                  onClick={() => router.push("/admin/cameras")}
                >
                  {c.step3.finish}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
