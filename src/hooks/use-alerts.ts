"use client";

import { useEffect, useState } from "react";
import { subscribeToAlerts, subscribeToUnacknowledgedCount } from "@/services/alerts.service";
import type { Alert } from "@/types";

export function useAlerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [unacknowledgedCount, setUnacknowledgedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const unsubAlerts = subscribeToAlerts(
      (data) => {
        setAlerts(data);
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    const unsubCount = subscribeToUnacknowledgedCount(
      (count) => setUnacknowledgedCount(count),
      (err) => setError(err)
    );

    return () => {
      unsubAlerts();
      unsubCount();
    };
  }, []);

  return { alerts, unacknowledgedCount, loading, error };
}
