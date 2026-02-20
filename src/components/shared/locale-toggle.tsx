"use client";

import { Languages } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useLocale } from "@/hooks/use-locale";

interface LocaleToggleProps {
  className?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
}

export function LocaleToggle({
  className,
  variant = "ghost",
  size = "sm",
}: LocaleToggleProps) {
  const { locale, toggleLocale } = useLocale();

  const nextLocaleLabel = locale === "ar" ? "English" : "العربية";
  const ariaLabel =
    locale === "ar" ? "Switch language to English" : "تبديل اللغة إلى العربية";

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      onClick={toggleLocale}
      aria-label={ariaLabel}
      title={ariaLabel}
    >
      <Languages className="h-4 w-4" />
      <span className="text-xs font-semibold">{nextLocaleLabel}</span>
    </Button>
  );
}
