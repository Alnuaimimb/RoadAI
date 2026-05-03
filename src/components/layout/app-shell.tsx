"use client";

import { Sidebar } from "./sidebar";
import { TopBar } from "./top-bar";
import { FloatingViolationChat } from "@/components/chat/floating-violation-chat";

interface AppShellProps {
  children: React.ReactNode;
  isAdmin?: boolean;
  userName?: string;
  userEmail?: string;
  userRole?: string;
  notificationCount?: number;
  onLogout?: () => void;
}

export function AppShell({
  children,
  isAdmin = false,
  userName,
  userEmail,
  userRole,
  notificationCount,
  onLogout,
}: AppShellProps) {
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar isAdmin={isAdmin} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar
          userName={userName}
          userEmail={userEmail}
          userRole={userRole}
          notificationCount={notificationCount}
          onLogout={onLogout}
        />
        <main className="flex-1 overflow-y-auto bg-background p-4 lg:p-6">
          {children}
        </main>
        <FloatingViolationChat />
      </div>
    </div>
  );
}
