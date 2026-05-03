"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type Column } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type UserRole, getUserRoleOptions } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { getUsers, toggleUserActive, updateUserRole } from "@/services/users.service";
import type { UserRecord } from "@/types";
import { AlertCircle, UserPlus } from "lucide-react";
import { useLocale } from "@/hooks/use-locale";
import { Button } from "@/components/ui/button";
import { InviteUserDialog } from "@/components/admin/invite-user-dialog";

const USERS_COPY = {
  ar: {
    loadError: "تعذر تحميل المستخدمين",
    roleUpdateError: "تعذر تحديث دور المستخدم",
    statusUpdateError: "تعذر تحديث حالة المستخدم",
    name: "الاسم",
    role: "الدور",
    active: "نشط",
    lastLogin: "آخر دخول",
    neverLoggedIn: "لم يسجل دخول",
    title: "إدارة المستخدمين",
    description: "إدارة الأدوار وصلاحيات الوصول",
    emptyMessage: "لا يوجد مستخدمون",
    addUser: "إضافة مستخدم",
  },
  en: {
    loadError: "Unable to load users",
    roleUpdateError: "Unable to update user role",
    statusUpdateError: "Unable to update user status",
    name: "Name",
    role: "Role",
    active: "Active",
    lastLogin: "Last Login",
    neverLoggedIn: "Never logged in",
    title: "User Management",
    description: "Manage roles and access permissions",
    emptyMessage: "No users found",
    addUser: "Add User",
  },
} as const;

export default function UsersPage() {
  const { locale } = useLocale();
  const copy = USERS_COPY[locale];
  const userRoleOptions = getUserRoleOptions(locale);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);

  useEffect(() => {
    getUsers()
      .then((data) => {
        setUsers(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : copy.loadError);
        setLoading(false);
      });
  }, [copy.loadError]);

  const handleRoleChange = async (uid: string, role: UserRole) => {
    const previous = users;
    setSavingId(uid);
    setError(null);
    setUsers((current) =>
      current.map((user) => (user.uid === uid ? { ...user, role } : user))
    );

    try {
      await updateUserRole(uid, role);
    } catch (err) {
      setUsers(previous);
      setError(err instanceof Error ? err.message : copy.roleUpdateError);
    } finally {
      setSavingId(null);
    }
  };

  const handleActiveChange = async (uid: string, active: boolean) => {
    const previous = users;
    setSavingId(uid);
    setError(null);
    setUsers((current) =>
      current.map((user) => (user.uid === uid ? { ...user, active } : user))
    );

    try {
      await toggleUserActive(uid, active);
    } catch (err) {
      setUsers(previous);
      setError(err instanceof Error ? err.message : copy.statusUpdateError);
    } finally {
      setSavingId(null);
    }
  };

  const columns: Column<UserRecord>[] = [
    {
      key: "name",
      header: copy.name,
      render: (u) => (
        <div>
          <p className="font-medium">{u.displayName}</p>
          <p className="text-xs text-muted-foreground">{u.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: copy.role,
      render: (u) => (
        <Select
          value={u.role}
          onValueChange={(value) => void handleRoleChange(u.uid, value as UserRole)}
          disabled={savingId === u.uid}
        >
          <SelectTrigger className="w-[130px] h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {userRoleOptions.map((r) => (
              <SelectItem key={r.value} value={r.value}>
                {r.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
    },
    {
      key: "status",
      header: copy.active,
      render: (u) => (
        <Switch
          checked={u.active}
          onCheckedChange={(checked) => void handleActiveChange(u.uid, checked)}
          disabled={savingId === u.uid}
        />
      ),
    },
    {
      key: "lastLogin",
      header: copy.lastLogin,
      render: (u) => (
        <span className="text-muted-foreground">
          {u.lastLogin ? formatDate(u.lastLogin, locale) : copy.neverLoggedIn}
        </span>
      ),
    },
  ];

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error && users.length === 0) {
    return (
      <EmptyState
        icon={AlertCircle}
        title={copy.loadError}
        description={error}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={copy.title}
        description={copy.description}
        actions={
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus className="me-2 h-4 w-4" />
            {copy.addUser}
          </Button>
        }
      />
      <InviteUserDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        onSuccess={(user) => setUsers((prev) => [user, ...prev])}
      />
      {error && (
        <div className="rounded-md bg-red-500/10 p-3 text-sm text-red-500">
          {error}
        </div>
      )}
      <DataTable
        columns={columns}
        data={users}
        keyExtractor={(u) => u.uid}
        emptyMessage={copy.emptyMessage}
      />
    </div>
  );
}
