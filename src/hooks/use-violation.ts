"use client";

import { useEffect, useState } from "react";
import { subscribeToViolation } from "@/services/violations.service";
import type { Violation } from "@/types";

export function useViolation(id: string) {
  const [violation, setViolation] = useState<Violation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToViolation(
      id,
      (data) => {
        setViolation(data);
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [id]);

  return { violation, loading, error };
}
