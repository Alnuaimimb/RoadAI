"use client";

import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";
import { useLocale } from "@/hooks/use-locale";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { locale } = useLocale();
  const title = locale === "ar" ? "حدث خطأ غير متوقع" : "An unexpected error occurred";
  const fallbackMessage =
    locale === "ar" ? "حدث خطأ أثناء تحميل لوحة التحكم." : "An error occurred while loading the dashboard.";
  const retry = locale === "ar" ? "إعادة المحاولة" : "Try again";

  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="mb-4 rounded-full bg-red-500/10 p-3">
        <AlertTriangle className="h-6 w-6 text-red-500" />
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        {error.message || fallbackMessage}
      </p>
      <Button onClick={reset} variant="outline" className="mt-4">
        {retry}
      </Button>
    </div>
  );
}
