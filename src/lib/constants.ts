export const VIOLATION_TYPES = [
  { value: "speeding", label: "تجاوز السرعة" },
  { value: "red_light", label: "قطع الإشارة الحمراء" },
  { value: "illegal_parking", label: "وقوف غير قانوني" },
  { value: "wrong_way", label: "السير عكس الاتجاه" },
  { value: "no_seatbelt", label: "عدم ربط حزام الأمان" },
  { value: "phone_usage", label: "استخدام الهاتف" },
  { value: "illegal_turn", label: "انعطاف غير قانوني" },
  { value: "tint_violation", label: "مخالفة التظليل" },
] as const;

export type ViolationType = (typeof VIOLATION_TYPES)[number]["value"];
export type AppLocale = "ar" | "en";

export const VIOLATION_STATUSES = [
  { value: "pending", label: "قيد المراجعة", color: "amber" },
  { value: "verified", label: "تم التحقق", color: "green" },
  { value: "rejected", label: "مرفوض", color: "red" },
] as const;

export type ViolationStatus = (typeof VIOLATION_STATUSES)[number]["value"];

export const ALERT_SEVERITIES = [
  { value: "low", label: "منخفض", color: "blue" },
  { value: "medium", label: "متوسط", color: "amber" },
  { value: "high", label: "مرتفع", color: "red" },
  { value: "critical", label: "حرج", color: "red" },
] as const;

export type AlertSeverity = (typeof ALERT_SEVERITIES)[number]["value"];

export const USER_ROLES = [
  { value: "operator", label: "مشغل" },
  { value: "admin", label: "مدير النظام" },
] as const;

export type UserRole = (typeof USER_ROLES)[number]["value"];

export const CAMERA_STATUSES = [
  { value: "online", label: "متصل", color: "green" },
  { value: "offline", label: "غير متصل", color: "gray" },
  { value: "maintenance", label: "تحت الصيانة", color: "amber" },
] as const;

export type CameraStatus = (typeof CAMERA_STATUSES)[number]["value"];

type LabeledValue = { value: string; label: string };
type Option<T extends string> = { value: T; label: string };

const createLabelMap = <T extends ReadonlyArray<LabeledValue>>(items: T) =>
  new Map(items.map((item) => [item.value, item.label]));

export const DEFAULT_LOCALE: AppLocale = "ar";
const EN_LABELS = {
  violationTypes: {
    speeding: "Speeding",
    red_light: "Red Light",
    illegal_parking: "Illegal Parking",
    wrong_way: "Wrong Way",
    no_seatbelt: "No Seatbelt",
    phone_usage: "Phone Usage",
    illegal_turn: "Illegal Turn",
    tint_violation: "Tint Violation",
  } as Record<ViolationType, string>,
  violationStatuses: {
    pending: "Pending",
    verified: "Verified",
    rejected: "Rejected",
  } as Record<ViolationStatus, string>,
  alertSeverities: {
    low: "Low",
    medium: "Medium",
    high: "High",
    critical: "Critical",
  } as Record<AlertSeverity, string>,
  userRoles: {
    operator: "Operator",
    admin: "Admin",
  } as Record<UserRole, string>,
  cameraStatuses: {
    online: "Online",
    offline: "Offline",
    maintenance: "Maintenance",
  } as Record<CameraStatus, string>,
};

const AR_LABELS = {
  violationTypes: createLabelMap(VIOLATION_TYPES),
  violationStatuses: createLabelMap(VIOLATION_STATUSES),
  alertSeverities: createLabelMap(ALERT_SEVERITIES),
  userRoles: createLabelMap(USER_ROLES),
  cameraStatuses: createLabelMap(CAMERA_STATUSES),
};

const violationStatusValues = new Set(VIOLATION_STATUSES.map((status) => status.value));
const alertSeverityValues = new Set(ALERT_SEVERITIES.map((severity) => severity.value));
const cameraStatusValues = new Set(CAMERA_STATUSES.map((status) => status.value));

function getRuntimeLocale(): AppLocale {
  if (typeof document !== "undefined") {
    const lang = document.documentElement.lang.toLowerCase();
    if (lang.startsWith("en")) {
      return "en";
    }
    if (lang.startsWith("ar")) {
      return "ar";
    }
  }

  return DEFAULT_LOCALE;
}

export function normalizeLocale(locale?: AppLocale): AppLocale {
  if (locale === "ar" || locale === "en") {
    return locale;
  }
  return getRuntimeLocale();
}

export function getLocaleDirection(locale?: AppLocale): "rtl" | "ltr" {
  return normalizeLocale(locale) === "ar" ? "rtl" : "ltr";
}

export function getViolationTypeLabel(type: string, locale?: AppLocale): string {
  const safeLocale = normalizeLocale(locale);
  if (safeLocale === "en") {
    return EN_LABELS.violationTypes[type as ViolationType] ?? type;
  }
  return AR_LABELS.violationTypes.get(type) ?? type;
}

export function getViolationStatusLabel(status: string, locale?: AppLocale): string {
  const safeLocale = normalizeLocale(locale);
  if (safeLocale === "en") {
    return EN_LABELS.violationStatuses[status as ViolationStatus] ?? status;
  }
  return AR_LABELS.violationStatuses.get(status) ?? status;
}

export function getAlertSeverityLabel(
  severity: string,
  locale?: AppLocale
): string {
  const safeLocale = normalizeLocale(locale);
  if (safeLocale === "en") {
    return EN_LABELS.alertSeverities[severity as AlertSeverity] ?? severity;
  }
  return AR_LABELS.alertSeverities.get(severity) ?? severity;
}

export function getUserRoleLabel(role: string, locale?: AppLocale): string {
  const safeLocale = normalizeLocale(locale);
  if (safeLocale === "en") {
    return EN_LABELS.userRoles[role as UserRole] ?? role;
  }
  return AR_LABELS.userRoles.get(role) ?? role;
}

export function getCameraStatusLabel(
  status: string,
  locale?: AppLocale
): string {
  const safeLocale = normalizeLocale(locale);
  if (safeLocale === "en") {
    return EN_LABELS.cameraStatuses[status as CameraStatus] ?? status;
  }
  return AR_LABELS.cameraStatuses.get(status) ?? status;
}

export function getStatusLabel(status: string, locale?: AppLocale): string {
  if (violationStatusValues.has(status as ViolationStatus)) {
    return getViolationStatusLabel(status, locale);
  }
  if (alertSeverityValues.has(status as AlertSeverity)) {
    return getAlertSeverityLabel(status, locale);
  }
  if (cameraStatusValues.has(status as CameraStatus)) {
    return getCameraStatusLabel(status, locale);
  }
  return status;
}

export function getViolationTypeOptions(locale?: AppLocale): Option<ViolationType>[] {
  return VIOLATION_TYPES.map((item) => ({
    value: item.value,
    label: getViolationTypeLabel(item.value, locale),
  }));
}

export function getViolationStatusOptions(locale?: AppLocale): Option<ViolationStatus>[] {
  return VIOLATION_STATUSES.map((item) => ({
    value: item.value,
    label: getViolationStatusLabel(item.value, locale),
  }));
}

export function getUserRoleOptions(locale?: AppLocale): Option<UserRole>[] {
  return USER_ROLES.map((item) => ({
    value: item.value,
    label: getUserRoleLabel(item.value, locale),
  }));
}

export function getCameraStatusOptions(locale?: AppLocale): Option<CameraStatus>[] {
  return CAMERA_STATUSES.map((item) => ({
    value: item.value,
    label: getCameraStatusLabel(item.value, locale),
  }));
}
