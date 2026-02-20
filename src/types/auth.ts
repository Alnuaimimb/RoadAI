import type { UserRole } from "@/lib/constants";

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: UserRole;
}

export interface UserRecord {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  active: boolean;
  lastLogin: Date | null;
  createdAt: Date;
}
