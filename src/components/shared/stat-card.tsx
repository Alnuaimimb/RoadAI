"use client";

import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";
import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { staggerItem } from "@/lib/animations";
import { useEffect, useRef } from "react";

type AccentColor = "red" | "amber" | "cyan" | "purple" | "blue" | "green";

const accentStyles: Record<AccentColor, { bg: string; text: string }> = {
  red:    { bg: "bg-red-50 dark:bg-red-500/10",     text: "text-red-600 dark:text-red-400" },
  amber:  { bg: "bg-amber-50 dark:bg-amber-500/10", text: "text-amber-600 dark:text-amber-400" },
  cyan:   { bg: "bg-cyan-50 dark:bg-cyan-500/10",   text: "text-cyan-600 dark:text-cyan-400" },
  purple: { bg: "bg-purple-50 dark:bg-purple-500/10", text: "text-purple-600 dark:text-purple-400" },
  blue:   { bg: "bg-blue-50 dark:bg-blue-500/10",   text: "text-blue-600 dark:text-blue-400" },
  green:  { bg: "bg-emerald-50 dark:bg-emerald-500/10", text: "text-emerald-600 dark:text-emerald-400" },
};

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
  accentColor?: AccentColor;
  sparklineData?: number[];
}

function AnimatedNumber({ value }: { value: number }) {
  const motionValue = useMotionValue(0);
  const rounded = useTransform(motionValue, (latest) => Math.round(latest));
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const controls = animate(motionValue, value, {
      duration: 1.2,
      ease: [0.25, 0.46, 0.45, 0.94],
    });
    return controls.stop;
  }, [motionValue, value]);

  useEffect(() => {
    const unsubscribe = rounded.on("change", (latest) => {
      if (ref.current) {
        ref.current.textContent = String(latest);
      }
    });
    return unsubscribe;
  }, [rounded]);

  return <span ref={ref}>0</span>;
}

function MiniSparkline({ data, id }: { data: number[]; id: string }) {
  if (data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const width = 80;
  const height = 28;
  const padding = 2;

  const points = data.map((v, i) => {
    const x = padding + (i / (data.length - 1)) * (width - padding * 2);
    const y = height - padding - ((v - min) / range) * (height - padding * 2);
    return `${x},${y}`;
  });

  const areaPoints = [
    `${padding},${height}`,
    ...points,
    `${width - padding},${height}`,
  ].join(" ");

  return (
    <svg width={width} height={height} className="mt-1 opacity-60">
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.3" />
          <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill={`url(#spark-${id})`} />
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke="hsl(var(--primary))"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  className,
  accentColor = "green",
  sparklineData,
}: StatCardProps) {
  const isNumeric = typeof value === "number";
  const style = accentStyles[accentColor] || accentStyles.green;

  return (
    <motion.div variants={staggerItem}>
      <Card
        className={cn(
          "bg-card border border-border shadow-card rounded-lg h-full",
          className
        )}
      >
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">{title}</p>
              <p className="text-2xl font-bold tracking-tight">
                {isNumeric ? <AnimatedNumber value={value} /> : value}
              </p>
              {sparklineData && sparklineData.length > 1 && (
                <MiniSparkline data={sparklineData} id={accentColor} />
              )}
              {trend && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5, duration: 0.3 }}
                  className="flex items-center gap-1 pt-1"
                >
                  <span
                    className={cn(
                      "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium",
                      trend.isPositive
                        ? "bg-green-500/10 text-green-500"
                        : "bg-red-500/10 text-red-500"
                    )}
                  >
                    {trend.isPositive ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )}
                    {trend.value}%
                  </span>
                </motion.div>
              )}
            </div>
            <div
              className={cn(
                "rounded-xl p-3",
                style.bg
              )}
            >
              <Icon className={cn("h-5 w-5", style.text)} />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
