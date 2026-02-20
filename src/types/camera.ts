import type { CameraStatus } from "@/lib/constants";

export interface Camera {
  id: string;
  name: string;
  location: string;
  status: CameraStatus;
  lastEventAt: Date | null;
  config: CameraConfig;
  createdAt: Date;
}

export interface CameraConfig {
  confidenceThreshold: number;
  enabledViolationTypes: string[];
  tintThreshold?: number;
}
