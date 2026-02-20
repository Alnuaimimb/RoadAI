import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  onSnapshot,
  doc,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { dailyAggregateConverter } from "@/lib/firebase/converters";
import type { DailyAggregate } from "@/types/analytics";

const aggregatesRef = collection(db, "dailyAggregates").withConverter(dailyAggregateConverter);

export async function getDailyAggregates(
  startDate: string,
  endDate: string
): Promise<DailyAggregate[]> {
  const q = query(
    aggregatesRef,
    where("date", ">=", startDate),
    where("date", "<=", endDate),
    orderBy("date")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => doc.data());
}

export function subscribeToTodayAggregate(
  callback: (aggregate: DailyAggregate | null) => void,
  onError?: (error: Error) => void
): () => void {
  const today = new Date().toISOString().split("T")[0];
  const docRef = doc(db, "dailyAggregates", today).withConverter(dailyAggregateConverter);
  return onSnapshot(
    docRef,
    (snapshot) => {
      callback(snapshot.exists() ? snapshot.data() : null);
    },
    (error) => onError?.(error)
  );
}
