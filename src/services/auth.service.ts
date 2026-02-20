import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  getIdTokenResult,
  type User,
} from "firebase/auth";
import { auth } from "@/lib/firebase/client";
import type { AuthUser } from "@/types/auth";
import type { UserRole } from "@/lib/constants";

export async function login(email: string, password: string): Promise<AuthUser> {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  const tokenResult = await getIdTokenResult(credential.user, true);
  const role = (tokenResult.claims.role as UserRole) || "operator";

  return {
    uid: credential.user.uid,
    email: credential.user.email,
    displayName: credential.user.displayName,
    role,
  };
}

export async function logout(): Promise<void> {
  await signOut(auth);
}

export function onAuthChange(
  callback: (user: AuthUser | null) => void
): () => void {
  return onAuthStateChanged(auth, async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      callback(null);
      return;
    }

    try {
      const tokenResult = await getIdTokenResult(firebaseUser, false);
      const role = (tokenResult.claims.role as UserRole) || "operator";

      callback({
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName,
        role,
      });
    } catch {
      callback(null);
    }
  });
}

export async function getUserClaims(user: User) {
  const tokenResult = await getIdTokenResult(user, true);
  return tokenResult.claims;
}
