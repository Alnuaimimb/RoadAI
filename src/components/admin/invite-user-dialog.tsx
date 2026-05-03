"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Copy, Check } from "lucide-react";
import { type UserRole, getUserRoleOptions } from "@/lib/constants";
import { inviteUser } from "@/services/users.service";
import type { UserRecord } from "@/types/auth";
import { auth } from "@/lib/firebase/client";
import { useLocale } from "@/hooks/use-locale";

const INVITE_COPY = {
  ar: {
    title: "دعوة مستخدم",
    email: "البريد الإلكتروني",
    emailPlaceholder: "user@example.com",
    displayName: "الاسم",
    displayNamePlaceholder: "أحمد محمد",
    role: "الدور",
    cancel: "إلغاء",
    invite: "دعوة",
    emailRequired: "البريد الإلكتروني مطلوب",
    inviteError: "تعذر دعوة المستخدم",
    successTitle: "تم إنشاء المستخدم",
    successDescription:
      "شارك هذا الرابط مع المستخدم لتعيين كلمة المرور الخاصة به:",
    setupLink: "رابط تعيين كلمة المرور",
    copyLink: "نسخ الرابط",
    copied: "تم النسخ",
    done: "تم",
  },
  en: {
    title: "Invite User",
    email: "Email",
    emailPlaceholder: "user@example.com",
    displayName: "Display Name",
    displayNamePlaceholder: "John Doe",
    role: "Role",
    cancel: "Cancel",
    invite: "Invite",
    emailRequired: "Email is required",
    inviteError: "Unable to invite user",
    successTitle: "User Created",
    successDescription:
      "Share this link with the user to set their password:",
    setupLink: "Password Setup Link",
    copyLink: "Copy Link",
    copied: "Copied",
    done: "Done",
  },
} as const;

interface InviteUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (user: UserRecord) => void;
}

export function InviteUserDialog({
  open,
  onOpenChange,
  onSuccess,
}: InviteUserDialogProps) {
  const { locale } = useLocale();
  const copy = INVITE_COPY[locale];
  const userRoleOptions = getUserRoleOptions(locale);

  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<UserRole>("operator");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [setupLink, setSetupLink] = useState<string | null>(null);
  const [createdUser, setCreatedUser] = useState<{
    uid: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const resetForm = () => {
    setEmail("");
    setDisplayName("");
    setRole("operator");
    setError(null);
    setSubmitting(false);
    setSetupLink(null);
    setCreatedUser(null);
    setCopied(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && createdUser) {
      onSuccess({
        uid: createdUser.uid,
        email,
        displayName,
        role,
        active: true,
        lastLogin: null,
        createdAt: new Date(),
      });
    }
    if (!nextOpen) {
      resetForm();
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = async () => {
    if (!email.trim()) {
      setError(copy.emailRequired);
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const idToken = await auth.currentUser!.getIdToken();
      const result = await inviteUser(email.trim(), displayName.trim(), role, idToken);
      setCreatedUser({ uid: result.uid });
      setSetupLink(result.setupLink);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.inviteError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!setupLink) return;
    await navigator.clipboard.writeText(setupLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDone = () => {
    handleOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {setupLink ? copy.successTitle : copy.title}
          </DialogTitle>
        </DialogHeader>

        {setupLink ? (
          <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground">
              {copy.successDescription}
            </p>
            <div className="space-y-2">
              <Label>{copy.setupLink}</Label>
              <div className="flex gap-2">
                <Input
                  dir="ltr"
                  readOnly
                  value={setupLink}
                  className="font-mono text-xs"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleCopy}
                  className="shrink-0"
                >
                  {copied ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleDone}>{copy.done}</Button>
            </DialogFooter>
          </div>
        ) : (
          <>
            <div className="space-y-4 py-4">
              {error && (
                <div className="rounded-md bg-red-500/10 p-3 text-sm text-red-500">
                  {error}
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="invite-email">{copy.email}</Label>
                <Input
                  id="invite-email"
                  dir="ltr"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={copy.emailPlaceholder}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="invite-name">{copy.displayName}</Label>
                <Input
                  id="invite-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={copy.displayNamePlaceholder}
                />
              </div>
              <div className="space-y-2">
                <Label>{copy.role}</Label>
                <Select
                  value={role}
                  onValueChange={(v) => setRole(v as UserRole)}
                >
                  <SelectTrigger>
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
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => handleOpenChange(false)}
              >
                {copy.cancel}
              </Button>
              <Button onClick={handleSubmit} disabled={submitting}>
                {submitting && (
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                )}
                {copy.invite}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
