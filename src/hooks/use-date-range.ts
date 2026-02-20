"use client";

import { useState, useCallback } from "react";

export type DateRangePreset = "7d" | "30d" | "90d" | "custom";

interface DateRange {
  startDate: string;
  endDate: string;
  preset: DateRangePreset;
  days: number;
}

export function useDateRange(initialPreset: DateRangePreset = "30d") {
  const computeRange = useCallback(
    (preset: DateRangePreset, customDays?: number): DateRange => {
      const presetToDays: Record<DateRangePreset, number> = { "7d": 7, "30d": 30, "90d": 90, custom: 30 };
      const days = customDays || presetToDays[preset];
      const endDate = new Date().toISOString().split("T")[0];
      const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0];
      return { startDate, endDate, preset, days };
    },
    []
  );

  const [range, setRange] = useState<DateRange>(() =>
    computeRange(initialPreset)
  );

  const setPreset = useCallback(
    (preset: DateRangePreset) => {
      setRange(computeRange(preset));
    },
    [computeRange]
  );

  const setCustomRange = useCallback(
    (startDate: string, endDate: string) => {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const days = Math.ceil(
        (end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)
      );
      setRange({ startDate, endDate, preset: "custom", days });
    },
    []
  );

  return { ...range, setPreset, setCustomRange };
}
