import type { DailyAggregate } from "@/types/analytics";
import { getViolationTypeLabel, type AppLocale } from "@/lib/constants";

export function computeTotalViolations(data: DailyAggregate[]): number {
  return data.reduce((sum, d) => sum + d.total, 0);
}

export function computeTopViolationType(data: DailyAggregate[], locale?: AppLocale): string {
  const totals: Record<string, number> = {};
  data.forEach((d) => {
    Object.entries(d.byType).forEach(([type, count]) => {
      totals[type] = (totals[type] || 0) + count;
    });
  });

  const topEntry = Object.entries(totals).sort(([, a], [, b]) => b - a)[0];
  if (!topEntry) return locale === "en" ? "Unavailable" : "غير متاح";
  return getViolationTypeLabel(topEntry[0], locale);
}

export function computeTrendPercentage(data: DailyAggregate[]): number {
  if (data.length < 2) return 0;

  const mid = Math.floor(data.length / 2);
  const firstHalf = data.slice(0, mid);
  const secondHalf = data.slice(mid);

  const firstTotal = firstHalf.reduce((sum, d) => sum + d.total, 0);
  const secondTotal = secondHalf.reduce((sum, d) => sum + d.total, 0);

  if (firstTotal === 0) return secondTotal > 0 ? 100 : 0;
  return Math.round(((secondTotal - firstTotal) / firstTotal) * 100);
}

export function computePeakHour(data: DailyAggregate[]): number {
  const hourlyTotals = Array.from({ length: 24 }, () => 0);
  data.forEach((d) => {
    d.byHour.forEach((count, hour) => {
      hourlyTotals[hour] += count;
    });
  });

  let peakHour = 0;
  let maxCount = 0;
  hourlyTotals.forEach((count, hour) => {
    if (count > maxCount) {
      maxCount = count;
      peakHour = hour;
    }
  });

  return peakHour;
}

export function computeCameraRanking(
  data: DailyAggregate[]
): { cameraId: string; count: number }[] {
  const totals: Record<string, number> = {};
  data.forEach((d) => {
    Object.entries(d.byCamera).forEach(([cam, count]) => {
      totals[cam] = (totals[cam] || 0) + count;
    });
  });

  return Object.entries(totals)
    .map(([cameraId, count]) => ({ cameraId, count }))
    .sort((a, b) => b.count - a.count);
}
