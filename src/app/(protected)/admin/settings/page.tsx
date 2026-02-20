"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Save } from "lucide-react";
import { VIOLATION_TYPES, getViolationTypeLabel } from "@/lib/constants";
import { useLocale } from "@/hooks/use-locale";

const SETTINGS_STORAGE_KEY = "roadwatch:admin:settings";

const SETTINGS_COPY = {
  ar: {
    saveSuccess: "تم حفظ الإعدادات بنجاح",
    saveFail: "تعذر حفظ الإعدادات. حاول مرة أخرى.",
    title: "الإعدادات",
    description: "ضبط حدود الرصد وإعدادات النظام",
    saveChanges: "حفظ التغييرات",
    globalThresholdTitle: "الحد العام لنسبة الثقة",
    globalThresholdDescription: "أقل نسبة ثقة مطلوبة لتسجيل الرصد كمخالفة",
    byTypeTitle: "حدود حسب نوع المخالفة",
    byTypeDescription: "تجاوز الحد العام لأنواع مخالفات محددة",
    tintThresholdTitle: "حد رصد التظليل",
    tintThresholdDescription: "مستوى الحساسية لرصد مخالفات تظليل النوافذ",
  },
  en: {
    saveSuccess: "Settings saved successfully",
    saveFail: "Unable to save settings. Please try again.",
    title: "Settings",
    description: "Configure detection thresholds and system settings",
    saveChanges: "Save Changes",
    globalThresholdTitle: "Global Confidence Threshold",
    globalThresholdDescription: "Minimum confidence required to register a detection as a violation",
    byTypeTitle: "Thresholds by Violation Type",
    byTypeDescription: "Override the global threshold for specific violation types",
    tintThresholdTitle: "Tint Detection Threshold",
    tintThresholdDescription: "Sensitivity level for window tint violation detection",
  },
} as const;

export default function SettingsPage() {
  const { locale } = useLocale();
  const copy = SETTINGS_COPY[locale];
  const [globalThreshold, setGlobalThreshold] = useState(75);
  const [typeThresholds, setTypeThresholds] = useState<Record<string, number>>(
    Object.fromEntries(VIOLATION_TYPES.map((t) => [t.value, 75]))
  );
  const [tintThreshold, setTintThreshold] = useState(70);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return;

      const parsed = JSON.parse(raw) as {
        globalThreshold?: number;
        typeThresholds?: Record<string, number>;
        tintThreshold?: number;
      };

      if (typeof parsed.globalThreshold === "number") {
        setGlobalThreshold(parsed.globalThreshold);
      }
      if (parsed.typeThresholds && typeof parsed.typeThresholds === "object") {
        setTypeThresholds((current) => ({ ...current, ...parsed.typeThresholds }));
      }
      if (typeof parsed.tintThreshold === "number") {
        setTintThreshold(parsed.tintThreshold);
      }
    } catch {
      // Keep defaults if cached value is invalid
    }
  }, []);

  const handleSave = () => {
    try {
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({
          globalThreshold,
          typeThresholds,
          tintThreshold,
        })
      );
      setSaveMessage(copy.saveSuccess);
    } catch {
      setSaveMessage(copy.saveFail);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={copy.title}
        description={copy.description}
        actions={
          <Button onClick={handleSave}>
            <Save className="me-2 h-4 w-4" />
            {copy.saveChanges}
          </Button>
        }
      />
      {saveMessage && (
        <div className="rounded-md bg-primary/10 p-3 text-sm text-primary">
          {saveMessage}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{copy.globalThresholdTitle}</CardTitle>
          <CardDescription>
            {copy.globalThresholdDescription}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Input
              type="range"
              min={50}
              max={99}
              value={globalThreshold}
              onChange={(e) => setGlobalThreshold(Number(e.target.value))}
              className="flex-1"
            />
            <span className="min-w-[3rem] text-center font-mono font-medium">
              {globalThreshold}%
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{copy.byTypeTitle}</CardTitle>
          <CardDescription>
            {copy.byTypeDescription}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {VIOLATION_TYPES.map((type) => (
            <div key={type.value}>
              <div className="flex items-center justify-between">
                <Label className="text-sm">{getViolationTypeLabel(type.value, locale)}</Label>
                <div className="flex items-center gap-3">
                  <Input
                    type="range"
                    min={50}
                    max={99}
                    value={typeThresholds[type.value] || globalThreshold}
                    onChange={(e) =>
                      setTypeThresholds((prev) => ({
                        ...prev,
                        [type.value]: Number(e.target.value),
                      }))
                    }
                    className="w-48"
                  />
                  <span className="min-w-[3rem] text-center font-mono text-sm">
                    {typeThresholds[type.value] || globalThreshold}%
                  </span>
                </div>
              </div>
              <Separator className="mt-3" />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{copy.tintThresholdTitle}</CardTitle>
          <CardDescription>
            {copy.tintThresholdDescription}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Input
              type="range"
              min={50}
              max={99}
              value={tintThreshold}
              onChange={(e) => setTintThreshold(Number(e.target.value))}
              className="flex-1"
            />
            <span className="min-w-[3rem] text-center font-mono font-medium">
              {tintThreshold}%
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
