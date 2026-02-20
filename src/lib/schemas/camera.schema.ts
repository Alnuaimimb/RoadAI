import { z } from "zod";

export const cameraSchema = z.object({
  name: z.string().min(1, "اسم الكاميرا مطلوب").max(100),
  location: z.string().min(1, "الموقع مطلوب"),
  status: z.enum(["online", "offline", "maintenance"]),
  config: z.object({
    confidenceThreshold: z.number().min(0.5).max(0.99),
    enabledViolationTypes: z.array(z.string()).min(1, "يجب اختيار نوع مخالفة واحد على الأقل"),
    tintThreshold: z.number().min(0.5).max(0.99).optional(),
  }),
});

export type CameraFormData = z.infer<typeof cameraSchema>;
