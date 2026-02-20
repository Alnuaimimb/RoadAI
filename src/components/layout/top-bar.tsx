"use client";

import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Bell, Moon, Sun, LogOut, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getUserRoleLabel } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useLocale } from "@/hooks/use-locale";
import { LocaleToggle } from "@/components/shared/locale-toggle";

interface TopBarProps {
  userName?: string;
  userEmail?: string;
  userRole?: string;
  notificationCount?: number;
  onLogout?: () => void;
}

const TOP_BAR_COPY = {
  ar: {
    defaultUserName: "مستخدم",
    toggleTheme: "تبديل المظهر",
    viewNotifications: "عرض التنبيهات",
    profile: "الملف الشخصي",
    logout: "تسجيل الخروج",
  },
  en: {
    defaultUserName: "User",
    toggleTheme: "Toggle theme",
    viewNotifications: "View notifications",
    profile: "Profile",
    logout: "Log out",
  },
} as const;

export function TopBar({
  userName,
  userEmail = "",
  userRole = "operator",
  notificationCount = 0,
  onLogout,
}: TopBarProps) {
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const { locale } = useLocale();
  const copy = TOP_BAR_COPY[locale];
  const displayUserName = userName || copy.defaultUserName;

  const initials = displayUserName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="flex h-16 items-center justify-end gap-3 border-b border-border bg-card px-4 lg:px-6">
      <LocaleToggle />

      <Button
        variant="ghost"
        size="icon"
        className="press-effect"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        aria-label={copy.toggleTheme}
      >
        <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
        <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        <span className="sr-only">{copy.toggleTheme}</span>
      </Button>

      <Button
        variant="ghost"
        size="icon"
        className="relative press-effect"
        onClick={() => router.push("/violations")}
        aria-label={copy.viewNotifications}
      >
        <Bell
          className={cn(
            "h-5 w-5",
            notificationCount > 0 && "animate-bell-shake"
          )}
        />
        {notificationCount > 0 && (
          <Badge className="absolute -right-1 -top-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px] bg-destructive text-white border-0">
            {notificationCount > 99 ? "99+" : notificationCount}
          </Badge>
        )}
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-9 w-9 rounded-full press-effect">
            <Avatar className="h-9 w-9">
              <AvatarFallback className="bg-primary text-primary-foreground text-sm font-medium">
                {initials}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium">{displayUserName}</p>
              <p className="text-xs text-muted-foreground">{userEmail}</p>
              <Badge variant="outline" className="mt-1 w-fit text-xs">
                {getUserRoleLabel(userRole, locale)}
              </Badge>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() =>
              router.push(userRole === "admin" ? "/admin/users" : "/dashboard")
            }
          >
            <User className="me-2 h-4 w-4" />
            {copy.profile}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onLogout} className="text-red-500">
            <LogOut className="me-2 h-4 w-4" />
            {copy.logout}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
