"use client";

import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { useAlerts } from "@/hooks/use-alerts";
import { AuthGuard } from "@/components/auth/auth-guard";
import { AppShell } from "@/components/layout/app-shell";

function ProtectedContent({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, logout } = useAuth();
  const { unacknowledgedCount } = useAlerts();

  return (
    <AuthGuard>
      <AppShell
        isAdmin={isAdmin}
        userName={user?.displayName || user?.email || undefined}
        userEmail={user?.email || ""}
        userRole={user?.role}
        notificationCount={unacknowledgedCount}
        onLogout={logout}
      >
        {children}
      </AppShell>
    </AuthGuard>
  );
}

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <ProtectedContent>{children}</ProtectedContent>
    </AuthProvider>
  );
}
