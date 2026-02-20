"use client";

import { useEffect, useState } from "react";
import { subscribeToCamera } from "@/services/cameras.service";
import type { Camera } from "@/types";

export function useCamera(id: string) {
  const [camera, setCamera] = useState<Camera | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToCamera(
      id,
      (data) => {
        setCamera(data);
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [id]);

  return { camera, loading, error };
}
