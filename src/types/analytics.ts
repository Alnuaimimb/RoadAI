export interface DailyAggregate {
  date: string;
  total: number;
  byType: Record<string, number>;
  byStatus: Record<string, number>;
  byCamera: Record<string, number>;
  byHour: number[];
}

export interface AnalyticsSummary {
  totalViolations: number;
  pendingCount: number;
  verifiedCount: number;
  rejectedCount: number;
  topViolationType: string;
  peakHour: number;
  trendPercentage: number;
}
