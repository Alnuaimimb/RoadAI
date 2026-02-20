"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AppLocale } from "@/lib/constants";

const STORAGE_KEY = "roadwatch-locale";
const DEFAULT_LOCALE: AppLocale = "ar";

interface LocaleContextType {
  locale: AppLocale;
  direction: "rtl" | "ltr";
  setLocale: (locale: AppLocale) => void;
  toggleLocale: () => void;
}

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

function isLocale(value: string | null): value is AppLocale {
  return value === "ar" || value === "en";
}

function getStoredLocale(): AppLocale | null {
  if (typeof window === "undefined") {
    return null;
  }

  const storedLocale = window.localStorage.getItem(STORAGE_KEY);
  if (isLocale(storedLocale)) {
    return storedLocale;
  }

  return null;
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<AppLocale>(DEFAULT_LOCALE);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const storedLocale = getStoredLocale();
    if (storedLocale) {
      setLocaleState(storedLocale);
    }
    setInitialized(true);
  }, []);

  useEffect(() => {
    const direction = locale === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = locale;
    document.documentElement.dir = direction;
    if (initialized) {
      window.localStorage.setItem(STORAGE_KEY, locale);
    }
  }, [locale, initialized]);

  const setLocale = useCallback((nextLocale: AppLocale) => {
    setLocaleState(nextLocale);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((currentLocale) => (currentLocale === "ar" ? "en" : "ar"));
  }, []);

  const direction: LocaleContextType["direction"] = locale === "ar" ? "rtl" : "ltr";
  const value = useMemo(
    () => ({
      locale,
      direction,
      setLocale,
      toggleLocale,
    }),
    [direction, locale, setLocale, toggleLocale]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextType {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used within a LocaleProvider");
  }
  return context;
}
