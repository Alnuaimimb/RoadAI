"use client";

import { useEffect, useState } from "react";
import { subscribeToCameras } from "@/services/cameras.service";
import type { Camera } from "@/types";

export function useCameras() {
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToCameras(
      (data) => {
        setCameras(data);
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );
    return unsubscribe;
  }, []);

  return { cameras, loading, error };
}
