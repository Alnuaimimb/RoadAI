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
    cameras: "الكاميرات",
    users: "المستخدمون",
    settings: "الإعدادات",
    adminSection: "الإدارة",
    collapse: "تصغير",
  },
  en: {
    dashboard: "Dashboard",
    violations: "Violations",
    analytics: "Analytics",
    cameras: "Cameras",
    users: "Users",
    settings: "Settings",
    adminSection: "Admin",
    collapse: "Collapse",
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
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
        isActive
          ? "bg-sidebar-active text-white font-semibold"
          : "text-sidebar-foreground/70 hover:bg-sidebar-active/50 hover:text-white",
        collapsed && "justify-center px-2"
      )}
    >
      <item.icon className="h-5 w-5 shrink-0" />
      {!collapsed && <span>{item.label}</span>}
    </Link>
  );
}

export function Sidebar({ isAdmin = false }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const { locale, direction } = useLocale();
  const copy = SIDEBAR_COPY[locale];
  const isRtl = direction === "rtl";

  const navItems: NavItem[] = [
    { label: copy.dashboard, href: "/dashboard", icon: LayoutDashboard },
    { label: copy.violations, href: "/violations", icon: AlertTriangle },
    { label: copy.analytics, href: "/analytics", icon: BarChart3 },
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
          "flex h-16 items-center border-b border-white/10 px-4",
          isCollapsed && "justify-center px-2"
        )}
      >
        <div className="rounded-lg bg-sidebar-accent p-1.5">
          <Shield className="h-5 w-5 text-white shrink-0" />
        </div>
        {!isCollapsed && (
          <span className="me-2 text-lg font-bold text-white">
            RoadWatch
          </span>
        )}
      </div>
      <nav className="flex-1 space-y-1 p-3">
        <div className="space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              collapsed={isCollapsed}
              pathname={pathname}
            />
          ))}
        </div>
        {isAdmin && (
          <>
            <div className="my-3 h-px bg-white/10" />
            {!isCollapsed && (
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-white/40">
                {copy.adminSection}
              </p>
            )}
            <div className="space-y-1">
              {adminItems.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  collapsed={isCollapsed}
                  pathname={pathname}
                />
              ))}
            </div>
          </>
        )}
      </nav>
      <div className="border-t border-white/10 p-3">
        <Button
          variant="ghost"
          size="sm"
          className={cn("w-full text-sidebar-foreground/70 hover:text-white hover:bg-sidebar-active/50", isCollapsed && "px-2")}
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
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden lg:flex h-screen flex-col bg-sidebar text-sidebar-foreground transition-all duration-300",
          isRtl ? "border-l border-white/10" : "border-r border-white/10",
          collapsed ? "w-16" : "w-64"
        )}
      >
        {sidebarContent(collapsed)}
      </aside>

      {/* Mobile sidebar */}
      <Sheet>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "lg:hidden fixed top-3 z-50",
              isRtl ? "right-3" : "left-3"
            )}
          >
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side={isRtl ? "right" : "left"} className="w-64 p-0 bg-sidebar text-sidebar-foreground border-0">
          {sidebarContent(false)}
        </SheetContent>
      </Sheet>
    </>
  );
}
