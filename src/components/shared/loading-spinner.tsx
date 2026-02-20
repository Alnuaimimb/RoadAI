"use client";

import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import { normalizeLocale, type AppLocale } from "@/lib/constants";
import { useLocale } from "@/hooks/use-locale";

interface LoadingSpinnerProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  locale?: AppLocale;
}

const sizeClasses = {
  sm: "h-4 w-4",
  md: "h-8 w-8",
  lg: "h-12 w-12",
};

export function LoadingSpinner({ className, size = "md", locale }: LoadingSpinnerProps) {
  const { locale: currentLocale } = useLocale();
  const safeLocale = normalizeLocale(locale || currentLocale);
  const loadingText = safeLocale === "ar" ? "جارٍ التحميل..." : "Loading...";

  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 p-8", className)}>
      <Loader2 className={cn("animate-spin text-muted-foreground", sizeClasses[size])} />
      <p className="text-sm text-muted-foreground animate-pulse">{loadingText}</p>
    </div>
  );
}
