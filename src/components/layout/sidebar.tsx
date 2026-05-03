"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useLocale } from "@/hooks/use-locale";
import {
  LayoutDashboard,
  AlertTriangle,
  BarChart3,
  MessageSquareText,
  Camera,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight,
  Menu,
  Shield,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  adminOnly?: boolean;
}

const SIDEBAR_COPY = {
  ar: {
    dashboard: "لوحة التحكم",
    violations: "المخالفات",
    analytics: "التحليلات",
    assistant: "المساعد الذكي",
    cameras: "الكاميرات",
    users: "المستخدمون",
    settings: "الإعدادات",
    adminSection: "الإدارة",
    mainSection: "التنقل",
    collapse: "تصغير",
    appName: "RoadWatch",
    appSub: "Monitoring",
  },
  en: {
    dashboard: "Dashboard",
    violations: "Violations",
    analytics: "Analytics",
    assistant: "Assistant",
    cameras: "Cameras",
    users: "Users",
    settings: "Settings",
    adminSection: "Admin",
    mainSection: "Navigation",
    collapse: "Collapse",
    appName: "RoadWatch",
    appSub: "Monitoring",
  },
} as const;

interface SidebarProps {
  isAdmin?: boolean;
}

function NavLink({
  item,
  collapsed,
  pathname,
}: {
  item: NavItem;
  collapsed: boolean;
  pathname: string;
}) {
  const isActive = pathname === item.href || pathname.startsWith(item.href + "/");

  return (
    <Link
      href={item.href}
      className={cn(
        "group flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors",
        isActive
          ? "bg-white/12 text-white"
          : "text-sidebar-foreground/75 hover:bg-white/10 hover:text-white",
        collapsed && "justify-center px-1.5"
      )}
    >
      <span
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 transition-colors",
          isActive && "border-white/25 bg-white/15",
          !isActive && "group-hover:border-white/20 group-hover:bg-white/10"
        )}
      >
        <item.icon className="h-4 w-4" />
      </span>
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );
}

export function Sidebar({ isAdmin = false }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const safePathname = pathname ?? "";
  const { locale, direction } = useLocale();
  const copy = SIDEBAR_COPY[locale];
  const isRtl = direction === "rtl";

  const navItems: NavItem[] = [
    { label: copy.dashboard, href: "/dashboard", icon: LayoutDashboard },
    { label: copy.violations, href: "/violations", icon: AlertTriangle },
    { label: copy.analytics, href: "/analytics", icon: BarChart3 },
    { label: copy.assistant, href: "/assistant", icon: MessageSquareText },
  ];

  const adminItems: NavItem[] = [
    { label: copy.cameras, href: "/admin/cameras", icon: Camera, adminOnly: true },
    { label: copy.users, href: "/admin/users", icon: Users, adminOnly: true },
    { label: copy.settings, href: "/admin/settings", icon: Settings, adminOnly: true },
  ];

  const sidebarContent = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          "flex h-16 items-center gap-2 border-b border-white/10 px-3",
          isCollapsed && "justify-center px-2"
        )}
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-white/10">
          <Shield className="h-4 w-4 text-white shrink-0" />
        </span>
        {!isCollapsed && (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{copy.appName}</p>
            <p className="text-[11px] text-sidebar-foreground/60">{copy.appSub}</p>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto p-2">
        {!isCollapsed && (
          <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/45">
            {copy.mainSection}
          </p>
        )}

        <div className="space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              collapsed={isCollapsed}
              pathname={safePathname}
            />
          ))}
        </div>

        {isAdmin && (
          <>
            <div className="my-3 h-px bg-white/10" />
            {!isCollapsed && (
              <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/45">
                {copy.adminSection}
              </p>
            )}
            <div className="space-y-1">
              {adminItems.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  collapsed={isCollapsed}
                  pathname={safePathname}
                />
              ))}
            </div>
          </>
        )}
      </nav>

      <div className="border-t border-white/10 p-2">
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "h-10 w-full rounded-xl border border-white/10 text-sidebar-foreground/80 hover:bg-white/10 hover:text-white",
            isCollapsed && "px-0"
          )}
          onClick={() => setCollapsed(!collapsed)}
        >
          {isCollapsed ? (
            isRtl ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />
          ) : (
            <>
              {isRtl ? (
                <ChevronRight className="h-4 w-4 me-2" />
              ) : (
                <ChevronLeft className="h-4 w-4 me-2" />
              )}
              <span>{copy.collapse}</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          "hidden lg:flex h-screen flex-col bg-sidebar text-sidebar-foreground transition-all duration-300",
          isRtl ? "border-l border-white/10" : "border-r border-white/10",
          collapsed ? "w-20" : "w-72"
        )}
      >
        {sidebarContent(collapsed)}
      </aside>

      <Sheet>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "fixed top-3 z-50 lg:hidden rounded-lg border border-border bg-card",
              isRtl ? "right-3" : "left-3"
            )}
          >
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent
          side={isRtl ? "right" : "left"}
          className="w-72 border-white/10 bg-sidebar p-0 text-sidebar-foreground"
        >
          {sidebarContent(false)}
        </SheetContent>
      </Sheet>
    </>
  );
}
