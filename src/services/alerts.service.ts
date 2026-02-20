import {
  collection,
  query,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  where,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { alertConverter } from "@/lib/firebase/converters";
import type { Alert } from "@/types/alert";

const alertsRef = collection(db, "alerts").withConverter(alertConverter);

export function subscribeToAlerts(
  callback: (alerts: Alert[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(alertsRef, orderBy("timestamp", "desc"));
  return onSnapshot(
    q,
    (snapshot) => {
      callback(snapshot.docs.map((doc) => doc.data()));
    },
    (error) => onError?.(error)
  );
}

export function subscribeToUnacknowledgedCount(
  callback: (count: number) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(alertsRef, where("acknowledged", "==", false));
  return onSnapshot(
    q,
    (snapshot) => {
      callback(snapshot.size);
    },
    (error) => onError?.(error)
  );
}

export async function acknowledgeAlert(
  id: string,
  userId: string
): Promise<void> {
  const docRef = doc(db, "alerts", id);
  await updateDoc(docRef, {
    acknowledged: true,
    acknowledgedBy: userId,
    acknowledgedAt: Timestamp.now(),
  });
}
