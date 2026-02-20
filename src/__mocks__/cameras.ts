import type { Camera } from "@/types/camera";

const now = new Date();
const mins = (m: number) => new Date(now.getTime() - m * 60 * 1000);

export const mockCameras: Camera[] = [
  { id: "cam001", name: "الطريق السريع 1 - كم 45", location: "25.2048, 55.2708", status: "online", lastEventAt: mins(5), config: { confidenceThreshold: 0.75, enabledViolationTypes: ["speeding", "wrong_way"], tintThreshold: 0.7 }, createdAt: new Date("2024-01-15") },
  { id: "cam002", name: "الشارع الرئيسي وتقاطع الخامسة", location: "25.1972, 55.2744", status: "online", lastEventAt: mins(3), config: { confidenceThreshold: 0.8, enabledViolationTypes: ["red_light", "phone_usage", "illegal_turn"] }, createdAt: new Date("2024-02-01") },
  { id: "cam003", name: "ساحة وسط المدينة", location: "25.2040, 55.2686", status: "online", lastEventAt: mins(30), config: { confidenceThreshold: 0.75, enabledViolationTypes: ["illegal_parking", "illegal_turn", "red_light"] }, createdAt: new Date("2024-02-15") },
  { id: "cam004", name: "منطقة المدارس - شرق", location: "25.2100, 55.2800", status: "offline", lastEventAt: mins(180), config: { confidenceThreshold: 0.7, enabledViolationTypes: ["speeding", "no_seatbelt"] }, createdAt: new Date("2024-03-01") },
  { id: "cam005", name: "المنطقة الصناعية", location: "25.1900, 55.2650", status: "maintenance", lastEventAt: mins(120), config: { confidenceThreshold: 0.8, enabledViolationTypes: ["speeding", "tint_violation"] }, createdAt: new Date("2024-03-15") },
];
