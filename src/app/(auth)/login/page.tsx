"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useLocale } from "@/hooks/use-locale";
import type { AppLocale } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { LocaleToggle } from "@/components/shared/locale-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const AUTH_ERROR_MESSAGES: Record<AppLocale, Record<string, string>> = {
  ar: {
    "auth/invalid-credential": "بيانات تسجيل الدخول غير صحيحة.",
    "auth/invalid-email": "صيغة البريد الإلكتروني غير صحيحة.",
    "auth/user-disabled": "تم تعطيل هذا الحساب.",
    "auth/too-many-requests": "تمت محاولات كثيرة. حاول مرة أخرى لاحقًا.",
    "auth/network-request-failed": "تعذر الاتصال بالشبكة. تحقق من الاتصال وحاول مرة أخرى.",
  },
  en: {
    "auth/invalid-credential": "The login credentials are invalid.",
    "auth/invalid-email": "The email address format is invalid.",
    "auth/user-disabled": "This account has been disabled.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/network-request-failed": "Network connection failed. Check your connection and retry.",
  },
};

const LOGIN_COPY = {
  ar: {
    subtitle: "سجل الدخول للوصول إلى لوحة مراقبة المخالفات",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    submit: "تسجيل الدخول",
    submitting: "جارٍ تسجيل الدخول...",
    defaultError: "تعذر تسجيل الدخول. يرجى المحاولة مرة أخرى.",
  },
  en: {
    subtitle: "Sign in to access the violations monitoring dashboard",
    email: "Email",
    password: "Password",
    submit: "Sign in",
    submitting: "Signing in...",
    defaultError: "Unable to sign in. Please try again.",
  },
} as const;

function getLoginErrorMessage(error: unknown, locale: AppLocale): string {
  const localizedMessages = AUTH_ERROR_MESSAGES[locale];
  const fallbackMessage = LOGIN_COPY[locale].defaultError;

  if (error && typeof error === "object" && "code" in error) {
    const code = String(error.code);
    if (localizedMessages[code]) {
      return localizedMessages[code];
    }
  }

  return fallbackMessage;
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();
  const router = useRouter();
  const { locale, direction } = useLocale();
  const copy = LOGIN_COPY[locale];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await login(email, password);
      router.replace("/dashboard");
    } catch (err: unknown) {
      setError(getLoginErrorMessage(err, locale));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div
        className={cn(
          "absolute top-4 z-20",
          direction === "rtl" ? "left-4" : "right-4"
        )}
      >
        <LocaleToggle variant="outline" size="sm" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="w-full max-w-md"
      >
        <Card className="bg-card border border-border shadow-card rounded-xl">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary">
              <Shield className="h-7 w-7 text-primary-foreground" />
            </div>
            <CardTitle className="text-2xl font-bold text-primary">
              RoadWatch
            </CardTitle>
            <CardDescription>{copy.subtitle}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-sm text-red-500"
                  >
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>
              <div className="space-y-2">
                <Label htmlFor="email">{copy.email}</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="operator@roadwatch.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  className="transition-shadow focus:border-primary/50 focus:ring-1 focus:ring-primary/20"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">{copy.password}</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="transition-shadow focus:border-primary/50 focus:ring-1 focus:ring-primary/20"
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground press-effect"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="me-2 h-4 w-4 animate-spin" />
                    {copy.submitting}
                  </>
                ) : (
                  copy.submit
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
