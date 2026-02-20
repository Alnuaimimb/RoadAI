"use client";

import { useEffect, useState } from "react";
import { subscribeToViolations } from "@/services/violations.service";
import type { Violation } from "@/types";

export function useViolations() {
  const [violations, setViolations] = useState<Violation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToViolations(
      (data) => {
        setViolations(data);
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );
    return unsubscribe;
  }, []);

  return { violations, loading, error };
}
