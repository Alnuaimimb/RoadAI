import {
  collection,
  getDocs,
  doc,
  updateDoc,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { UserRecord } from "@/types/auth";
import type { UserRole } from "@/lib/constants";

export async function getUsers(): Promise<UserRecord[]> {
  const q = query(collection(db, "users"), orderBy("displayName"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      uid: doc.id,
      email: data.email,
      displayName: data.displayName,
      role: data.role as UserRole,
      active: data.active ?? true,
      lastLogin: data.lastLogin?.toDate() || null,
      createdAt: data.createdAt?.toDate() || new Date(),
    };
  });
}

export async function updateUserRole(uid: string, role: UserRole): Promise<void> {
  const docRef = doc(db, "users", uid);
  await updateDoc(docRef, { role });
}

export async function toggleUserActive(uid: string, active: boolean): Promise<void> {
  const docRef = doc(db, "users", uid);
  await updateDoc(docRef, { active });
}

export async function inviteUser(
  email: string,
  displayName: string,
  role: UserRole,
  idToken: string
): Promise<{ uid: string; setupLink: string }> {
  const res = await fetch("/api/admin/users", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ email, displayName, role }),
  });

  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || "Failed to invite user");
  }

  return res.json();
}
