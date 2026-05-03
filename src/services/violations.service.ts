import {
  collection,
  query,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  arrayUnion,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { violationConverter } from "@/lib/firebase/converters";
import type { Violation } from "@/types/violation";
import type { ViolationStatus } from "@/lib/constants";

const violationsRef = collection(db, "violations").withConverter(violationConverter);

export function subscribeToViolations(
  callback: (violations: Violation[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(violationsRef, orderBy("timestamp", "desc"));
  return onSnapshot(
    q,
    (snapshot) => {
      const violations = snapshot.docs.map((doc) => doc.data());
      callback(violations);
    },
    (error) => onError?.(error)
  );
}

export function subscribeToViolation(
  id: string,
  callback: (violation: Violation | null) => void,
  onError?: (error: Error) => void
): () => void {
  const docRef = doc(db, "violations", id).withConverter(violationConverter);
  return onSnapshot(
    docRef,
    (snapshot) => {
      callback(snapshot.exists() ? snapshot.data() : null);
    },
    (error) => onError?.(error)
  );
}

export async function updateViolationStatus(
  id: string,
  status: ViolationStatus,
  userId: string,
  userName: string,
  notes?: string
): Promise<void> {
  const docRef = doc(db, "violations", id);
  const auditEntry: Record<string, unknown> = {
    id: `audit_${Date.now()}`,
    action: status === "verified" ? "Verified" : "Rejected",
    userId,
    userName,
    timestamp: Timestamp.now(),
  };
  if (notes) {
    auditEntry.details = notes;
  }

  await updateDoc(docRef, {
    status,
    verifiedBy: userId,
    verifiedAt: Timestamp.now(),
    notes: notes || "",
    auditTrail: arrayUnion(auditEntry),
  });
}

export async function updatePlateNumber(
  id: string,
  plateNumber: string,
  userId: string,
  userName: string,
  oldPlateNumber: string
): Promise<void> {
  const docRef = doc(db, "violations", id);
  const auditEntry = {
    id: `audit_${Date.now()}`,
    action: "Plate number updated",
    userId,
    userName,
    timestamp: Timestamp.now(),
    details: `${oldPlateNumber} → ${plateNumber}`,
  };

  await updateDoc(docRef, {
    plateNumber,
    auditTrail: arrayUnion(auditEntry),
  });
}

export async function updateViolations(
  id: string,
  violations: Array<{ type: string; confidence: number }>,
  userId: string,
  userName: string,
  addedTypes: string[]
): Promise<void> {
  const docRef = doc(db, "violations", id);
  const primaryViolation = violations.reduce((a, b) =>
    a.confidence >= b.confidence ? a : b
  );
  const auditEntry = {
    id: `audit_${Date.now()}`,
    action: "Violations updated",
    userId,
    userName,
    timestamp: Timestamp.now(),
    details: `Added: ${addedTypes.join(", ")}`,
  };

  await updateDoc(docRef, {
    violations,
    violationType: primaryViolation.type,
    confidence: primaryViolation.confidence,
    auditTrail: arrayUnion(auditEntry),
  });
}

export async function addNote(
  id: string,
  userId: string,
  userName: string,
  note: string
): Promise<void> {
  const docRef = doc(db, "violations", id);
  const auditEntry = {
    id: `audit_${Date.now()}`,
    action: "Note added",
    userId,
    userName,
    timestamp: Timestamp.now(),
    details: note,
  };

  await updateDoc(docRef, {
    notes: note,
    auditTrail: arrayUnion(auditEntry),
  });
}
