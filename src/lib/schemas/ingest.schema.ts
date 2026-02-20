import { z } from "zod";

export const ingestSchema = z.object({
  cameraId: z.string().min(1, "معرف الكاميرا مطلوب"),
  plateNumber: z.string().min(1, "رقم اللوحة مطلوب"),
  violationType: z.enum([
    "speeding",
    "red_light",
    "illegal_parking",
    "wrong_way",
    "no_seatbelt",
    "phone_usage",
    "illegal_turn",
    "tint_violation",
  ]),
  confidence: z.number().min(0).max(1),
  timestamp: z.string().datetime(),
  frameBase64: z.string().optional(),
  evidenceUrl: z.string().url().optional(),
  plateCropBase64: z.string().optional(),
  violationCropBase64: z.string().optional(),
  clipUrl: z.string().url().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
}).refine(
  (data) => data.frameBase64 || data.evidenceUrl,
  { message: "يجب توفير frameBase64 أو evidenceUrl" }
);

export type IngestPayload = z.infer<typeof ingestSchema>;
