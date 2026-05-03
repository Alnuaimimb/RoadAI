"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type Column } from "@/components/shared/data-table";
import { StatusPill } from "@/components/shared/status-pill";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, AlertCircle } from "lucide-react";
import { useViolations } from "@/hooks/use-violations";
import { useLocale } from "@/hooks/use-locale";
import { Badge } from "@/components/ui/badge";
import {
  getViolationTypeLabel,
  getViolationTypeOptions,
  getViolationStatusOptions,
} from "@/lib/constants";
import { formatRelativeTime } from "@/lib/utils";
import type { Violation } from "@/types";

const CONFIDENCE_STORAGE_KEY = "roadai_show_confidence";

const VIOLATIONS_COPY = {
  ar: {
    plateNumber: "رقم اللوحة",
    violationType: "نوع المخالفة",
    status: "الحالة",
    confidence: "نسبة الثقة",
    showConfidence: "إظهار نسبة الثقة",
    camera: "الكاميرا",
    time: "الوقت",
    loadError: "تعذر تحميل المخالفات",
    title: "المخالفات",
    description: "راجع المخالفات المرصودة وأدِرها",
    search: "ابحث برقم اللوحة...",
    allTypes: "كل الأنواع",
    allStatuses: "كل الحالات",
    emptyMessage: "لا توجد مخالفات",
    emptyDescription: "جرّب تعديل الفلاتر",
  },
  en: {
    plateNumber: "Plate Number",
    violationType: "Violation Type",
    status: "Status",
    confidence: "Confidence",
    showConfidence: "Show Confidence",
    camera: "Camera",
    time: "Time",
    loadError: "Unable to load violations",
    title: "Violations",
    description: "Review and manage detected violations",
    search: "Search by plate number...",
    allTypes: "All Types",
    allStatuses: "All Statuses",
    emptyMessage: "No violations found",
    emptyDescription: "Try adjusting your filters",
  },
} as const;

export default function ViolationsPage() {
  const router = useRouter();
  const { locale, direction } = useLocale();
  const copy = VIOLATIONS_COPY[locale];
  const violationTypeOptions = getViolationTypeOptions(locale);
  const violationStatusOptions = getViolationStatusOptions(locale);
  const { violations, loading, error } = useViolations();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showConfidence, setShowConfidence] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(CONFIDENCE_STORAGE_KEY);
    if (stored !== null) setShowConfidence(stored === "true");
  }, []);

  const handleConfidenceToggle = (checked: boolean) => {
    setShowConfidence(checked);
    localStorage.setItem(CONFIDENCE_STORAGE_KEY, String(checked));
  };

  const filtered = useMemo(() => {
    return violations.filter((v) => {
      if (search && !v.plateNumber.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      if (typeFilter !== "all") {
        const types = v.violations?.length
          ? v.violations.map((vi) => vi.type)
          : [v.violationType];
        if (!types.includes(typeFilter as typeof v.violationType)) return false;
      }
      if (statusFilter !== "all" && v.status !== statusFilter) return false;
      return true;
    });
  }, [violations, search, typeFilter, statusFilter]);

  const columns: Column<Violation>[] = [
    {
      key: "plate",
      header: copy.plateNumber,
      render: (v) => (
        <span className="font-mono font-medium">{v.plateNumber}</span>
      ),
    },
    {
      key: "type",
      header: copy.violationType,
      sortable: true,
      render: (v) => {
        const items = v.violations?.length
          ? v.violations
          : [{ type: v.violationType, confidence: v.confidence }];
        return (
          <div className="flex flex-wrap gap-1">
            {items.map((item, i) => (
              <Badge key={i} variant="outline">
                {getViolationTypeLabel(item.type, locale)}
              </Badge>
            ))}
          </div>
        );
      },
    },
    {
      key: "status",
      header: copy.status,
      render: (v) => <StatusPill status={v.status} />,
    },
    ...(showConfidence
      ? [
          {
            key: "confidence",
            header: copy.confidence,
            sortable: true,
            render: (v: Violation) => (
              <span
                className={
                  v.confidence >= 0.9
                    ? "text-green-500"
                    : v.confidence >= 0.7
                    ? "text-amber-500"
                    : "text-red-500"
                }
              >
                {(v.confidence * 100).toFixed(0)}%
              </span>
            ),
          } as Column<Violation>,
        ]
      : []),
    {
      key: "camera",
      header: copy.camera,
      render: (v) => (
        <span className="text-muted-foreground">{v.cameraName}</span>
      ),
    },
    {
      key: "time",
      header: copy.time,
      sortable: true,
      render: (v) => (
        <span className="text-muted-foreground">
          {formatRelativeTime(v.timestamp, locale)}
        </span>
      ),
    },
  ];

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <EmptyState
        icon={AlertCircle}
        title={copy.loadError}
        description={error.message}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={copy.title}
        description={copy.description}
      />

      <div className="flex items-center gap-2">
        <Switch
          id="show-confidence"
          checked={showConfidence}
          onCheckedChange={handleConfidenceToggle}
        />
        <Label htmlFor="show-confidence" className="text-sm cursor-pointer">
          {copy.showConfidence}
        </Label>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search
            className={`absolute top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground ${
              direction === "rtl" ? "right-3" : "left-3"
            }`}
          />
          <Input
            placeholder={copy.search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={direction === "rtl" ? "pr-9" : "pl-9"}
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder={copy.allTypes} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{copy.allTypes}</SelectItem>
            {violationTypeOptions.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder={copy.allStatuses} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{copy.allStatuses}</SelectItem>
            {violationStatusOptions.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        keyExtractor={(v) => v.id}
        onRowClick={(v) => router.push(`/violations/${v.id}`)}
        emptyMessage={copy.emptyMessage}
        emptyDescription={copy.emptyDescription}
      />
    </div>
  );
}
