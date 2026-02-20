import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { getStatusLabel } from "@/lib/constants";

const statusVariants = {
  pending: "bg-amber-500/15 text-amber-500 border-amber-500/20",
  verified: "bg-green-500/15 text-green-500 border-green-500/20",
  rejected: "bg-red-500/15 text-red-500 border-red-500/20",
  online: "bg-green-500/15 text-green-500 border-green-500/20",
  offline: "bg-gray-500/15 text-gray-400 border-gray-500/20",
  maintenance: "bg-amber-500/15 text-amber-500 border-amber-500/20",
  low: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  medium: "bg-amber-500/15 text-amber-500 border-amber-500/20",
  high: "bg-red-500/15 text-red-500 border-red-500/20",
  critical: "bg-red-500/15 text-red-400 border-red-500/20 animate-pulse",
} as const;

type StatusVariant = keyof typeof statusVariants;

interface StatusPillProps {
  status: StatusVariant;
  label?: string;
  className?: string;
}

export function StatusPill({ status, label, className }: StatusPillProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "text-xs font-medium",
        statusVariants[status],
        className
      )}
    >
      {label || getStatusLabel(status)}
    </Badge>
  );
}
