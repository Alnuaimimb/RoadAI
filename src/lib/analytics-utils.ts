import type { Violation } from "@/types";

export interface DateCount {
  date: string;
  count: number;
}

export interface NameValue {
  name: string;
  value: number;
}

export interface HourCount {
  hour: string;
  count: number;
}

export interface AnalyticsSummary {
  total: number;
  verifiedRate: number;
  avgConfidence: number;
  peakHour: string;
}

/**
 * Group violations by date, filling in zero-count days within the range.
 */
export function groupViolationsByDate(
  violations: Violation[],
  startDate: string,
  endDate: string
): DateCount[] {
  const counts = new Map<string, number>();

  // Fill all dates in range with 0
  const start = new Date(startDate);
  const end = new Date(endDate);
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    counts.set(d.toISOString().split("T")[0], 0);
  }

  // Count violations per date
  for (const v of violations) {
    const key = v.timestamp.toISOString().split("T")[0];
    if (counts.has(key)) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));
}

/**
 * Count violations by a given field (e.g. violationType, status).
 */
export function countByField(
  violations: Violation[],
  field: keyof Violation
): NameValue[] {
  const counts = new Map<string, number>();
  for (const v of violations) {
    const key = String(v[field]);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([name, value]) => ({ name, value }));
}

/**
 * Compute hourly distribution (24 buckets: "00" through "23").
 */
export function computeHourlyDistribution(violations: Violation[]): HourCount[] {
  const buckets = Array.from({ length: 24 }, () => 0);
  for (const v of violations) {
    buckets[v.timestamp.getHours()] += 1;
  }
  return buckets.map((count, i) => ({
    hour: i.toString().padStart(2, "0"),
    count,
  }));
}

/**
 * Compute summary metrics from a set of violations.
 */
export function computeAnalyticsSummary(violations: Violation[]): AnalyticsSummary {
  const total = violations.length;

  const verifiedCount = violations.filter((v) => v.status === "verified").length;
  const verifiedRate = total > 0 ? Math.round((verifiedCount / total) * 100) : 0;

  const avgConfidence =
    total > 0
      ? Math.round(
          (violations.reduce((sum, v) => sum + v.confidence, 0) / total) * 100
        ) / 100
      : 0;

  // Peak hour
  const buckets = Array.from({ length: 24 }, () => 0);
  for (const v of violations) {
    buckets[v.timestamp.getHours()] += 1;
  }
  const peakHourIndex = buckets.reduce(
    (maxH, count, h, arr) => (count > arr[maxH] ? h : maxH),
    0
  );
  const peakHourEnd = (peakHourIndex + 1) % 24;
  const peakHour =
    total > 0
      ? `${peakHourIndex.toString().padStart(2, "0")}:00 - ${peakHourEnd
          .toString()
          .padStart(2, "0")}:00`
      : "--";

  return { total, verifiedRate, avgConfidence, peakHour };
}
