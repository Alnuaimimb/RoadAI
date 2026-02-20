"use client";

import { useEffect, useState } from "react";
import { getDailyAggregates } from "@/services/analytics.service";
import type { DailyAggregate } from "@/types";

export function useAnalytics(days: number = 30) {
  const [aggregates, setAggregates] = useState<DailyAggregate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const endDate = new Date().toISOString().split("T")[0];
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0];

    getDailyAggregates(startDate, endDate)
      .then((data) => {
        setAggregates(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err);
        setLoading(false);
      });
  }, [days]);

  return { aggregates, loading, error };
}
