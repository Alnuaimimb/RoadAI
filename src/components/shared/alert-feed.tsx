"use client";

import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/utils";
import { StatusPill } from "./status-pill";
import { AnimatePresence, motion } from "framer-motion";
import { alertSlideIn } from "@/lib/animations";
import { AlertTriangle, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AlertSeverity } from "@/lib/constants";
import { getViolationTypeLabel } from "@/lib/constants";
import { useLocale } from "@/hooks/use-locale";

export interface AlertItem {
  id: string;
  title: string;
  description: string;
  violationType?: string;
  plateNumber?: string;
  cameraName?: string;
  severity: AlertSeverity;
  timestamp: Date;
  acknowledged: boolean;
}

interface AlertFeedProps {
  alerts: AlertItem[];
  onAcknowledge?: (id: string) => void;
  onItemClick?: (id: string) => void;
  className?: string;
}

const ALERT_FEED_COPY = {
  ar: {
    acknowledge: "تأكيد التنبيه",
    detected: "تم رصد",
    plate: "لوحة",
  },
  en: {
    acknowledge: "Acknowledge alert",
    detected: "Detected",
    plate: "Plate",
  },
} as const;

export function AlertFeed({ alerts, onAcknowledge, onItemClick, className }: AlertFeedProps) {
  const { locale, direction } = useLocale();
  const copy = ALERT_FEED_COPY[locale];
  const severityBorderClass =
    direction === "rtl"
      ? {
          critical: "border-r-4 border-r-red-500",
          high: "border-r-4 border-r-red-400",
          medium: "border-r-4 border-r-amber-500",
          low: "border-r-4 border-r-blue-400",
        }
      : {
          critical: "border-l-4 border-l-red-500",
          high: "border-l-4 border-l-red-400",
          medium: "border-l-4 border-l-amber-500",
          low: "border-l-4 border-l-blue-400",
        };

  return (
    <div className={cn("space-y-2 overflow-y-auto", className)}>
      <AnimatePresence mode="popLayout">
        {alerts.map((alert) => {
          const typeLabel = alert.violationType
            ? getViolationTypeLabel(alert.violationType, locale)
            : null;
          const title = typeLabel ? `${copy.detected} ${typeLabel}` : alert.title;
          const description = alert.plateNumber
            ? `${copy.plate} ${alert.plateNumber} - ${alert.cameraName || ""}`.trim()
            : alert.description;

          return (
          <motion.div
            key={alert.id}
            variants={alertSlideIn}
            initial="initial"
            animate="animate"
            exit="exit"
            layout
            onClick={() => onItemClick?.(alert.id)}
            className={cn(
              "rounded-lg border p-3 transition-all",
              onItemClick && "cursor-pointer hover:bg-muted/50",
              alert.severity === "critical" &&
                cn(severityBorderClass.critical, "border-red-500/30 bg-red-500/5"),
              alert.severity === "high" &&
                cn(severityBorderClass.high, "border-red-500/20 bg-red-500/5"),
              alert.severity === "medium" &&
                cn(severityBorderClass.medium, "border-amber-500/20 bg-amber-500/5"),
              alert.severity === "low" &&
                cn(severityBorderClass.low, "border-blue-500/20 bg-blue-500/5"),
              alert.acknowledged && "opacity-60"
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className={cn(
                    "mt-0.5 h-4 w-4 shrink-0",
                    alert.severity === "critical" && "text-red-500",
                    alert.severity === "high" && "text-red-400",
                    alert.severity === "medium" && "text-amber-500",
                    alert.severity === "low" && "text-blue-400"
                  )}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium truncate">{title}</p>
                    <StatusPill status={alert.severity} />
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground truncate">
                    {description}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatRelativeTime(alert.timestamp, locale)}
                  </p>
                </div>
              </div>
              {!alert.acknowledged && onAcknowledge && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="shrink-0 h-7 px-2"
                  onClick={(e) => { e.stopPropagation(); onAcknowledge(alert.id); }}
                  aria-label={copy.acknowledge}
                >
                  <Bell className="h-3 w-3" />
                </Button>
              )}
            </div>
          </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
