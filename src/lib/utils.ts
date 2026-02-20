import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { normalizeLocale, type AppLocale } from "@/lib/constants";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const DATE_TIME_FORMATTERS: Partial<Record<AppLocale, Intl.DateTimeFormat>> = {};
const RELATIVE_TIME_FORMATTERS: Partial<Record<AppLocale, Intl.RelativeTimeFormat>> = {};
const NUMBER_FORMATTERS: Partial<Record<AppLocale, Intl.NumberFormat>> = {};

const AUDIT_ACTION_TRANSLATIONS: Record<AppLocale, Record<string, string>> = {
  ar: {
    "Detection created": "تم إنشاء الرصد",
    Verified: "تم التحقق",
    Rejected: "تم الرفض",
    "Note added": "تمت إضافة ملاحظة",
    "تم إنشاء الرصد": "تم إنشاء الرصد",
    "تم التحقق": "تم التحقق",
    "تم الرفض": "تم الرفض",
    "تمت إضافة ملاحظة": "تمت إضافة ملاحظة",
  },
  en: {
    "Detection created": "Detection created",
    Verified: "Verified",
    Rejected: "Rejected",
    "Note added": "Note added",
    "تم إنشاء الرصد": "Detection created",
    "تم التحقق": "Verified",
    "تم الرفض": "Rejected",
    "تمت إضافة ملاحظة": "Note added",
  },
};

function getDateTimeFormatter(locale: AppLocale): Intl.DateTimeFormat {
  if (!DATE_TIME_FORMATTERS[locale]) {
    DATE_TIME_FORMATTERS[locale] = new Intl.DateTimeFormat(
      locale === "ar" ? "ar-AE" : "en-US",
      {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }
    );
  }
  return DATE_TIME_FORMATTERS[locale]!;
}

function getRelativeTimeFormatter(locale: AppLocale): Intl.RelativeTimeFormat {
  if (!RELATIVE_TIME_FORMATTERS[locale]) {
    RELATIVE_TIME_FORMATTERS[locale] = new Intl.RelativeTimeFormat(locale, {
      numeric: "auto",
    });
  }
  return RELATIVE_TIME_FORMATTERS[locale]!;
}

function getNumberFormatter(locale: AppLocale): Intl.NumberFormat {
  if (!NUMBER_FORMATTERS[locale]) {
    NUMBER_FORMATTERS[locale] = new Intl.NumberFormat(locale === "ar" ? "ar-AE" : "en-US");
  }
  return NUMBER_FORMATTERS[locale]!;
}

export function formatDate(date: Date, locale?: AppLocale): string {
  const safeLocale = normalizeLocale(locale);
  return getDateTimeFormatter(safeLocale).format(date);
}

export function formatRelativeTime(date: Date, locale?: AppLocale): string {
  const safeLocale = normalizeLocale(locale);
  const formatter = getRelativeTimeFormatter(safeLocale);
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSecs = Math.floor(diffMs / 1000)
  const diffMins = Math.floor(diffSecs / 60)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSecs < 60) return formatter.format(0, "second")
  if (diffMins < 60) return formatter.format(-diffMins, "minute")
  if (diffHours < 24) return formatter.format(-diffHours, "hour")
  if (diffDays < 7) return formatter.format(-diffDays, "day")
  return formatDate(date, safeLocale)
}

export function formatNumber(value: number, locale?: AppLocale): string {
  const safeLocale = normalizeLocale(locale);
  return getNumberFormatter(safeLocale).format(value);
}

export function translateAuditAction(action: string, locale?: AppLocale): string {
  const safeLocale = normalizeLocale(locale);
  return AUDIT_ACTION_TRANSLATIONS[safeLocale][action] || action;
}

export function isVerifiedAuditAction(action: string): boolean {
  const normalized = action.toLowerCase()
  return normalized.includes("verified") || action.includes("تم التحقق")
}

export function isRejectedAuditAction(action: string): boolean {
  const normalized = action.toLowerCase()
  return normalized.includes("rejected") || action.includes("تم الرفض")
}

export function formatPlate(plate: string): string {
  return plate.toUpperCase().replace(/[^A-Z0-9]/g, " ").trim()
}
