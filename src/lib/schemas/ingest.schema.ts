import { z } from "zod";

const violationTypeEnum = z.enum([
  "illegal_tint",
  "damaged_body",
  "broken_window",
]);

export const ingestSchema = z.object({
  cameraId: z.string().min(1, "معرف الكاميرا مطلوب"),
  plateNumber: z.string().min(1, "رقم اللوحة مطلوب"),
  // Multi-violation format (new)
  violations: z.array(z.object({
    type: violationTypeEnum,
    confidence: z.number().min(0).max(1),
  })).min(1).optional(),
  // Single-violation format (legacy)
  violationType: violationTypeEnum.optional(),
  confidence: z.number().min(0).max(1).optional(),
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
).refine(
  (data) => data.violations || (data.violationType && data.confidence !== undefined),
  { message: "يجب توفير violations أو violationType مع confidence" }
);

export type IngestPayload = z.infer<typeof ingestSchema>;
