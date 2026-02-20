import { describe, it, expect } from "vitest";
import {
  computeTotalViolations,
  computeTopViolationType,
  computeTrendPercentage,
  computePeakHour,
  computeCameraRanking,
} from "@/lib/analytics-utils";
import type { DailyAggregate } from "@/types/analytics";

const mockData: DailyAggregate[] = [
  {
    date: "2024-01-01",
    total: 10,
    byType: { speeding: 5, red_light: 3, illegal_parking: 2 },
    byStatus: { pending: 4, verified: 5, rejected: 1 },
    byCamera: { cam001: 6, cam002: 4 },
    byHour: [0, 0, 0, 0, 0, 0, 0, 2, 3, 1, 0, 1, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 0, 0],
  },
  {
    date: "2024-01-02",
    total: 15,
    byType: { speeding: 7, red_light: 4, illegal_parking: 4 },
    byStatus: { pending: 6, verified: 7, rejected: 2 },
    byCamera: { cam001: 8, cam002: 7 },
    byHour: [0, 0, 0, 0, 0, 0, 0, 3, 5, 2, 0, 1, 0, 0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0],
  },
];

describe("analytics-utils", () => {
  it("computeTotalViolations sums correctly", () => {
    expect(computeTotalViolations(mockData)).toBe(25);
  });

  it("computeTotalViolations returns 0 for empty array", () => {
    expect(computeTotalViolations([])).toBe(0);
  });

  it("computeTopViolationType returns correct type", () => {
    expect(computeTopViolationType(mockData)).toBe("تجاوز السرعة");
  });

  it("computeTopViolationType returns N/A for empty array", () => {
    expect(computeTopViolationType([])).toBe("غير متاح");
  });

  it("computeTrendPercentage calculates correctly", () => {
    const result = computeTrendPercentage(mockData);
    expect(result).toBe(50); // (15-10)/10 * 100
  });

  it("computeTrendPercentage returns 0 for single day", () => {
    expect(computeTrendPercentage([mockData[0]])).toBe(0);
  });

  it("computePeakHour finds correct hour", () => {
    expect(computePeakHour(mockData)).toBe(8); // hour 8 has 3+5=8 total
  });

  it("computeCameraRanking sorts correctly", () => {
    const ranking = computeCameraRanking(mockData);
    expect(ranking[0].cameraId).toBe("cam001");
    expect(ranking[0].count).toBe(14);
    expect(ranking[1].cameraId).toBe("cam002");
    expect(ranking[1].count).toBe(11);
  });
});
