import type { Alert } from "@/types/alert";

const now = new Date();
const mins = (m: number) => new Date(now.getTime() - m * 60 * 1000);

export const mockAlerts: Alert[] = [
  { id: "al001", violationId: "v001", title: "تم رصد تجاوز السرعة", description: "ABC 1234 - الطريق السريع 1 كم 45", severity: "high", cameraId: "cam001", cameraName: "الطريق السريع 1 - كم 45", timestamp: mins(5), acknowledged: false },
  { id: "al002", violationId: "v002", title: "تم رصد قطع الإشارة الحمراء", description: "XYZ 5678 - الشارع الرئيسي وتقاطع الخامسة", severity: "critical", cameraId: "cam002", cameraName: "الشارع الرئيسي وتقاطع الخامسة", timestamp: mins(12), acknowledged: false },
  { id: "al003", violationId: "v005", title: "تم رصد عدم ربط حزام الأمان", description: "JKL 7890 - منطقة المدارس شرق", severity: "medium", cameraId: "cam004", cameraName: "منطقة المدارس - شرق", timestamp: mins(30), acknowledged: false },
  { id: "al004", violationId: "v006", title: "تم رصد استخدام الهاتف", description: "MNO 2345 - الشارع الرئيسي وتقاطع الخامسة", severity: "medium", cameraId: "cam002", cameraName: "الشارع الرئيسي وتقاطع الخامسة", timestamp: mins(45), acknowledged: false },
  { id: "al005", violationId: "v008", title: "تم رصد مخالفة التظليل", description: "STU 0123 - المنطقة الصناعية", severity: "low", cameraId: "cam005", cameraName: "المنطقة الصناعية", timestamp: mins(60), acknowledged: true, acknowledgedBy: "operator1", acknowledgedAt: mins(50) },
  { id: "al006", violationId: "v010", title: "تم رصد قطع الإشارة الحمراء", description: "YZA 8901 - الشارع الرئيسي وتقاطع الخامسة", severity: "high", cameraId: "cam002", cameraName: "الشارع الرئيسي وتقاطع الخامسة", timestamp: mins(15), acknowledged: false },
  { id: "al007", violationId: "v011", title: "تم رصد تجاوز السرعة", description: "BCD 2346 - الطريق السريع 1 كم 45", severity: "critical", cameraId: "cam001", cameraName: "الطريق السريع 1 - كم 45", timestamp: mins(3), acknowledged: false },
  { id: "al008", violationId: "v015", title: "تم رصد تجاوز السرعة", description: "NOP 7891 - المنطقة الصناعية", severity: "high", cameraId: "cam005", cameraName: "المنطقة الصناعية", timestamp: mins(90), acknowledged: true, acknowledgedBy: "operator2", acknowledgedAt: mins(80) },
  { id: "al009", violationId: "v018", title: "تم رصد مخالفة التظليل", description: "WXY 8902 - منطقة المدارس شرق", severity: "low", cameraId: "cam004", cameraName: "منطقة المدارس - شرق", timestamp: mins(120), acknowledged: true },
  { id: "al010", violationId: "v019", title: "تم رصد انعطاف غير قانوني", description: "ZAB 2347 - الشارع الرئيسي وتقاطع الخامسة", severity: "medium", cameraId: "cam002", cameraName: "الشارع الرئيسي وتقاطع الخامسة", timestamp: mins(75), acknowledged: false },
];
