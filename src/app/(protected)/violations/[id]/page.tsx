"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { StatusPill } from "@/components/shared/status-pill";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CheckCircle,
  XCircle,
  ArrowLeft,
  Download,
  Camera,
  Car,
  FileText,
  AlertCircle,
  Pencil,
  Check,
  X,
  Plus,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { jsPDF } from "jspdf";
import { useViolation } from "@/hooks/use-violation";
import { useViolations } from "@/hooks/use-violations";
import { useAuth } from "@/hooks/use-auth";
import { useLocale } from "@/hooks/use-locale";
import { updateViolationStatus, updatePlateNumber, updateViolations } from "@/services/violations.service";
import { getViolationTypeLabel, getStatusLabel, VIOLATION_TYPES } from "@/lib/constants";
import {
  formatDate,
  cn,
  translateAuditAction,
  isVerifiedAuditAction,
  isRejectedAuditAction,
} from "@/lib/utils";
import type { Violation } from "@/types";

const CONFIDENCE_STORAGE_KEY = "roadai_show_confidence";

const VIOLATION_DETAIL_COPY = {
  ar: {
    loadError: "تعذر تحميل المخالفة",
    backToViolations: "العودة إلى المخالفات",
    notFound: "لم يتم العثور على المخالفة",
    notFoundDescription: "المخالفة التي تبحث عنها غير موجودة.",
    unknownUser: "غير معروف",
    updateError: "تعذر التحديث",
    violationPrefix: "مخالفة",
    back: "رجوع",
    exportPdf: "تصدير PDF",
    evidence: "الأدلة",
    frameSnapshot: "لقطة الإطار",
    frameSnapshotMissing: "لقطة الإطار غير متوفرة",
    plateCrop: "قص اللوحة",
    plateCropMissing: "قص اللوحة غير متوفر",
    details: "التفاصيل",
    status: "الحالة",
    plateNumber: "رقم اللوحة",
    violationType: "نوع المخالفة",
    confidence: "نسبة الثقة",
    camera: "الكاميرا",
    time: "الوقت",
    reviewActions: "إجراءات المراجعة",
    notesPlaceholder: "أضف ملاحظات (اختياري)...",
    confirm: "تأكيد",
    reject: "رفض",
    auditTrail: "سجل المراجعة",
    by: "بواسطة",
    confirmViolationTitle: "تأكيد المخالفة",
    confirmViolationDescription: "هل أنت متأكد من تأكيد هذه المخالفة؟ سيتم اعتمادها كمخالفة مؤكدة.",
    rejectViolationTitle: "رفض المخالفة",
    rejectViolationDescription: "هل أنت متأكد من رفض هذه المخالفة؟ سيتم اعتبارها إنذارًا كاذبًا.",
    addViolation: "إضافة مخالفة",
    selectViolationType: "اختر نوع المخالفة",
    addViolationError: "تعذر إضافة المخالفة",
    manualLabel: "يدوي",
    prevViolation: "السابق",
    nextViolation: "التالي",
    pdf: {
      title: "تذكرة مخالفة مرورية",
      ticketNumber: "رقم التذكرة",
      issueDate: "تاريخ الإصدار",
      violationDetails: "تفاصيل المخالفة",
      cameraId: "معرف الكاميرا",
      reviewedBy: "تمت المراجعة بواسطة",
      reviewTime: "وقت المراجعة",
      notes: "الملاحظات",
      action: "الإجراء",
      user: "المستخدم",
      date: "التاريخ",
      details: "التفاصيل",
      noAuditRecords: "لا توجد سجلات مراجعة",
      footerLine1: "نظام RoadAI الذكي للكاميرات - رصد تلقائي للمخالفات",
      footerLine2: "هذه وثيقة تم إنشاؤها تلقائيًا.",
    },
  },
  en: {
    loadError: "Unable to load violation",
    backToViolations: "Back to violations",
    notFound: "Violation not found",
    notFoundDescription: "The violation you are looking for does not exist.",
    unknownUser: "Unknown",
    updateError: "Unable to update status",
    violationPrefix: "Violation",
    back: "Back",
    exportPdf: "Export PDF",
    evidence: "Evidence",
    frameSnapshot: "Frame snapshot",
    frameSnapshotMissing: "Frame snapshot is unavailable",
    plateCrop: "Plate crop",
    plateCropMissing: "Plate crop is unavailable",
    details: "Details",
    status: "Status",
    plateNumber: "Plate Number",
    violationType: "Violation Type",
    confidence: "Confidence",
    camera: "Camera",
    time: "Time",
    reviewActions: "Review Actions",
    notesPlaceholder: "Add notes (optional)...",
    confirm: "Confirm",
    reject: "Reject",
    auditTrail: "Audit Trail",
    by: "By",
    confirmViolationTitle: "Confirm violation",
    confirmViolationDescription: "Are you sure you want to confirm this violation? It will be marked as verified.",
    rejectViolationTitle: "Reject violation",
    rejectViolationDescription: "Are you sure you want to reject this violation? It will be treated as a false positive.",
    addViolation: "Add Violation",
    selectViolationType: "Select violation type",
    addViolationError: "Unable to add violation",
    manualLabel: "Manual",
    prevViolation: "Previous",
    nextViolation: "Next",
    pdf: {
      title: "Traffic Violation Ticket",
      ticketNumber: "Ticket Number",
      issueDate: "Issue Date",
      violationDetails: "Violation Details",
      cameraId: "Camera ID",
      reviewedBy: "Reviewed By",
      reviewTime: "Review Time",
      notes: "Notes",
      action: "Action",
      user: "User",
      date: "Date",
      details: "Details",
      noAuditRecords: "No audit records",
      footerLine1: "RoadAI Smart Camera System - Automated violation detection",
      footerLine2: "This document was generated automatically.",
    },
  },
} as const;

export default function ViolationDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();
  const { locale } = useLocale();
  const copy = VIOLATION_DETAIL_COPY[locale];
  const { user } = useAuth();
  const { violation, loading, error } = useViolation(params.id);
  const { violations: allViolationsList } = useViolations();
  const currentIndex = allViolationsList.findIndex((v) => v.id === params.id);
  const prevId = currentIndex > 0 ? allViolationsList[currentIndex - 1].id : null;
  const nextId = currentIndex !== -1 && currentIndex < allViolationsList.length - 1 ? allViolationsList[currentIndex + 1].id : null;
  const [notes, setNotes] = useState("");
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editingPlate, setEditingPlate] = useState(false);
  const [plateValue, setPlateValue] = useState("");
  const [plateLoading, setPlateLoading] = useState(false);
  const [plateError, setPlateError] = useState<string | null>(null);
  const [addingViolation, setAddingViolation] = useState(false);
  const [newViolationType, setNewViolationType] = useState("");
  const [addViolationLoading, setAddViolationLoading] = useState(false);
  const [addViolationError, setAddViolationError] = useState<string | null>(null);
  const [showConfidence, setShowConfidence] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(CONFIDENCE_STORAGE_KEY);
    if (stored !== null) setShowConfidence(stored === "true");
  }, []);

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <EmptyState
        icon={AlertCircle}
        title={copy.loadError}
        description={error.message}
        action={{ label: copy.backToViolations, onClick: () => router.push("/violations") }}
      />
    );
  }

  if (!violation) {
    return (
      <EmptyState
        icon={AlertCircle}
        title={copy.notFound}
        description={copy.notFoundDescription}
        action={{ label: copy.backToViolations, onClick: () => router.push("/violations") }}
      />
    );
  }

  const allViolations = violation.violations?.length
    ? violation.violations
    : [{ type: violation.violationType, confidence: violation.confidence }];

  const handleStatusUpdate = async (newStatus: "verified" | "rejected") => {
    if (!user) return;
    setActionLoading(true);
    setActionError(null);
    try {
      await updateViolationStatus(
        violation.id,
        newStatus,
        user.uid,
        user.displayName || user.email || copy.unknownUser,
        notes || undefined
      );
      setVerifyOpen(false);
      setRejectOpen(false);
      setNotes("");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : copy.updateError);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSavePlate = async () => {
    if (!user || !violation) return;
    const trimmed = plateValue.trim().toUpperCase();
    if (!trimmed || trimmed === violation.plateNumber) {
      setEditingPlate(false);
      return;
    }
    setPlateLoading(true);
    setPlateError(null);
    try {
      await updatePlateNumber(
        violation.id,
        trimmed,
        user.uid,
        user.displayName || user.email || copy.unknownUser,
        violation.plateNumber
      );
      setEditingPlate(false);
    } catch (err) {
      setPlateError(err instanceof Error ? err.message : copy.updateError);
    } finally {
      setPlateLoading(false);
    }
  };

  const handleAddViolation = async () => {
    if (!user || !violation || !newViolationType) return;
    const existing = violation.violations?.length
      ? violation.violations
      : [{ type: violation.violationType, confidence: violation.confidence }];
    setAddViolationLoading(true);
    setAddViolationError(null);
    try {
      const updated = [...existing, { type: newViolationType, confidence: 1.0 }];
      await updateViolations(
        violation.id,
        updated,
        user.uid,
        user.displayName || user.email || copy.unknownUser,
        [getViolationTypeLabel(newViolationType, locale)]
      );
      setAddingViolation(false);
      setNewViolationType("");
    } catch (err) {
      setAddViolationError(err instanceof Error ? err.message : copy.addViolationError);
    } finally {
      setAddViolationLoading(false);
    }
  };

  const handleExportPDF = (v: Violation) => {
    const pdfViolations = v.violations?.length
      ? v.violations
      : [{ type: v.violationType, confidence: v.confidence }];
    const label = pdfViolations
      .map((vi) => `${getViolationTypeLabel(vi.type, locale)} (${(vi.confidence * 100).toFixed(0)}%)`)
      .join(", ");
    const pdfCopy = copy.pdf;
    const pdf = new jsPDF({ unit: "mm", format: "a4" });
    const pw = pdf.internal.pageSize.getWidth();
    const margin = 20;
    const contentW = pw - margin * 2;
    let y = 20;

    // --- Header band ---
    pdf.setFillColor(15, 23, 42); // navy
    pdf.rect(0, 0, pw, 40, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(22);
    pdf.setFont("helvetica", "bold");
    pdf.text(pdfCopy.title, pw / 2, 18, { align: "center" });
    pdf.setFontSize(10);
    pdf.setFont("helvetica", "normal");
    pdf.text(`${pdfCopy.ticketNumber}: ${v.id}`, pw / 2, 28, { align: "center" });
    pdf.text(`${pdfCopy.issueDate}: ${formatDate(new Date(), locale)}`, pw / 2, 34, {
      align: "center",
    });
    y = 50;

    // --- Status badge ---
    pdf.setTextColor(0, 0, 0);
    const statusLabel = getStatusLabel(v.status);
    const statusColors: Record<string, [number, number, number]> = {
      pending: [245, 158, 11],
      verified: [34, 197, 94],
      rejected: [239, 68, 68],
    };
    const [r, g, b] = statusColors[v.status] || [100, 100, 100];
    pdf.setFillColor(r, g, b);
    const badgeW = pdf.getTextWidth(statusLabel) * 1.8 + 10;
    pdf.roundedRect(pw / 2 - badgeW / 2, y - 5, badgeW, 10, 3, 3, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(11);
    pdf.setFont("helvetica", "bold");
    pdf.text(statusLabel, pw / 2, y + 2, { align: "center" });
    y += 16;

    // --- Details section ---
    pdf.setTextColor(0, 0, 0);
    pdf.setFontSize(14);
    pdf.setFont("helvetica", "bold");
    pdf.text(pdfCopy.violationDetails, margin, y);
    y += 2;
    pdf.setDrawColor(200, 200, 200);
    pdf.line(margin, y, pw - margin, y);
    y += 8;

    const addRow = (label: string, value: string) => {
      pdf.setFontSize(10);
      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(100, 100, 100);
      pdf.text(label, margin, y);
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(0, 0, 0);
      pdf.text(value, margin + 55, y);
      y += 7;
    };

    addRow(copy.plateNumber, v.plateNumber);
    addRow(copy.violationType, label);
    addRow(copy.confidence, `${(v.confidence * 100).toFixed(0)}%`);
    addRow(copy.camera, v.cameraName);
    addRow(pdfCopy.cameraId, v.cameraId);
    addRow(copy.time, formatDate(v.timestamp, locale));
    if (v.verifiedBy) addRow(pdfCopy.reviewedBy, v.verifiedBy);
    if (v.verifiedAt) addRow(pdfCopy.reviewTime, formatDate(v.verifiedAt, locale));
    if (v.notes) addRow(pdfCopy.notes, v.notes);

    // --- Audit Trail ---
    y += 6;
    pdf.setFontSize(14);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(0, 0, 0);
    pdf.text(copy.auditTrail, margin, y);
    y += 2;
    pdf.line(margin, y, pw - margin, y);
    y += 8;

    if (v.auditTrail.length > 0) {
      // Table header
      pdf.setFillColor(240, 240, 240);
      pdf.rect(margin, y - 4, contentW, 8, "F");
      pdf.setFontSize(9);
      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(60, 60, 60);
      pdf.text(pdfCopy.action, margin + 3, y);
      pdf.text(pdfCopy.user, margin + 45, y);
      pdf.text(pdfCopy.date, margin + 95, y);
      pdf.text(pdfCopy.details, margin + 135, y);
      y += 7;

      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(0, 0, 0);
      for (const entry of v.auditTrail) {
        if (y > 270) {
          pdf.addPage();
          y = 20;
        }
        pdf.setFontSize(9);
        pdf.text(translateAuditAction(entry.action, locale), margin + 3, y);
        pdf.text(entry.userName, margin + 45, y);
        pdf.text(formatDate(entry.timestamp, locale), margin + 95, y);
        pdf.text(entry.details || "-", margin + 135, y);
        y += 6;
      }
    } else {
      pdf.setFontSize(10);
      pdf.setTextColor(150, 150, 150);
      pdf.text(pdfCopy.noAuditRecords, margin, y);
      y += 8;
    }

    // --- Footer ---
    const footerY = pdf.internal.pageSize.getHeight() - 15;
    pdf.setDrawColor(200, 200, 200);
    pdf.line(margin, footerY - 5, pw - margin, footerY - 5);
    pdf.setFontSize(8);
    pdf.setTextColor(150, 150, 150);
    pdf.text(pdfCopy.footerLine1, pw / 2, footerY, { align: "center" });
    pdf.text(pdfCopy.footerLine2, pw / 2, footerY + 4, { align: "center" });

    pdf.save(`violation-ticket-${v.id}.pdf`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${copy.violationPrefix} ${violation.id.slice(0, 8).toUpperCase()}`}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push("/violations")}>
              <ArrowLeft className="me-2 h-4 w-4" />
              {copy.back}
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleExportPDF(violation)}>
              <Download className="me-2 h-4 w-4" />
              {copy.exportPdf}
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Evidence */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">{copy.evidence}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="aspect-video overflow-hidden rounded-lg border bg-muted">
                {violation.frameUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={violation.frameUrl}
                    alt={copy.frameSnapshot}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <Camera className="h-8 w-8 text-muted-foreground" />
                    <span className="ms-2 text-sm text-muted-foreground">{copy.frameSnapshotMissing}</span>
                  </div>
                )}
              </div>
              <div className="aspect-video overflow-hidden rounded-lg border bg-muted">
                {violation.plateCropUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={violation.plateCropUrl}
                    alt={copy.plateCrop}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <Car className="h-8 w-8 text-muted-foreground" />
                    <span className="ms-2 text-sm text-muted-foreground">{copy.plateCropMissing}</span>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Metadata */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{copy.details}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{copy.status}</span>
              <StatusPill status={violation.status} />
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground shrink-0">{copy.plateNumber}</span>
              {editingPlate ? (
                <div className="flex items-center gap-1">
                  <Input
                    value={plateValue}
                    onChange={(e) => setPlateValue(e.target.value.toUpperCase())}
                    className="h-7 w-32 font-mono text-sm"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSavePlate();
                      if (e.key === "Escape") setEditingPlate(false);
                    }}
                    disabled={plateLoading}
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-green-500 hover:text-green-600"
                    onClick={handleSavePlate}
                    disabled={plateLoading}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-muted-foreground"
                    onClick={() => setEditingPlate(false)}
                    disabled={plateLoading}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-1">
                  <span className="font-mono font-medium">{violation.plateNumber}</span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-6 w-6 text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      setPlateValue(violation.plateNumber);
                      setPlateError(null);
                      setEditingPlate(true);
                    }}
                  >
                    <Pencil className="h-3 w-3" />
                  </Button>
                </div>
              )}
            </div>
            {plateError && (
              <p className="text-xs text-red-500">{plateError}</p>
            )}
            <Separator />
            <div className="flex items-start justify-between gap-2">
              <span className="text-sm text-muted-foreground shrink-0">{copy.violationType}</span>
              <div className="flex flex-col items-end gap-1.5">
                {allViolations.map((item, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Badge variant="outline">
                      {getViolationTypeLabel(item.type, locale)}
                    </Badge>
                    {showConfidence && (
                      <span
                        className={cn(
                          "text-xs font-medium",
                          item.confidence >= 0.9
                            ? "text-green-500"
                            : item.confidence >= 0.7
                            ? "text-amber-500"
                            : "text-red-500"
                        )}
                      >
                        {item.confidence >= 1.0
                          ? copy.manualLabel
                          : `${(item.confidence * 100).toFixed(0)}%`}
                      </span>
                    )}
                  </div>
                ))}
                {addingViolation ? (
                  <div className="flex items-center gap-1 mt-1">
                    <Select
                      value={newViolationType}
                      onValueChange={setNewViolationType}
                    >
                      <SelectTrigger className="h-7 w-40 text-xs">
                        <SelectValue placeholder={copy.selectViolationType} />
                      </SelectTrigger>
                      <SelectContent>
                        {VIOLATION_TYPES.filter(
                          (t) => !allViolations.some((v) => v.type === t.value)
                        ).map((t) => (
                          <SelectItem key={t.value} value={t.value} className="text-xs">
                            {getViolationTypeLabel(t.value, locale)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-green-500 hover:text-green-600"
                      onClick={handleAddViolation}
                      disabled={addViolationLoading || !newViolationType}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-muted-foreground"
                      onClick={() => { setAddingViolation(false); setNewViolationType(""); }}
                      disabled={addViolationLoading}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : (
                  allViolations.length < VIOLATION_TYPES.length && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground mt-0.5"
                      onClick={() => setAddingViolation(true)}
                    >
                      <Plus className="h-3 w-3 me-1" />
                      {copy.addViolation}
                    </Button>
                  )
                )}
                {addViolationError && (
                  <p className="text-xs text-red-500">{addViolationError}</p>
                )}
              </div>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{copy.camera}</span>
              <span className="text-sm">{violation.cameraName}</span>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{copy.time}</span>
              <span className="text-sm">{formatDate(violation.timestamp, locale)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      {violation.status === "pending" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{copy.reviewActions}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {actionError && (
              <div className="rounded-md bg-red-500/10 p-3 text-sm text-red-500">
                {actionError}
              </div>
            )}
            <Textarea
              placeholder={copy.notesPlaceholder}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
            <div className="flex gap-3">
              <Button
                onClick={() => setVerifyOpen(true)}
                className="bg-green-600 text-white hover:bg-green-700"
                disabled={actionLoading}
              >
                <CheckCircle className="me-2 h-4 w-4" />
                {copy.confirm}
              </Button>
              <Button
                variant="destructive"
                onClick={() => setRejectOpen(true)}
                disabled={actionLoading}
              >
                <XCircle className="me-2 h-4 w-4" />
                {copy.reject}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Audit Trail */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{copy.auditTrail}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {violation.auditTrail.map((entry, i) => (
              <div key={entry.id} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                    {isVerifiedAuditAction(entry.action) ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : isRejectedAuditAction(entry.action) ? (
                      <XCircle className="h-4 w-4 text-red-500" />
                    ) : (
                      <FileText className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                  {i < violation.auditTrail.length - 1 && (
                    <div className="w-px flex-1 bg-border" />
                  )}
                </div>
                <div className="pb-4">
                  <p className="text-sm font-medium">{translateAuditAction(entry.action, locale)}</p>
                  <p className="text-xs text-muted-foreground">
                    {copy.by} {entry.userName} &middot; {formatDate(entry.timestamp, locale)}
                  </p>
                  {entry.details && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {entry.details}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Bottom navigation */}
      <div className="flex items-center justify-center">
        <div className="flex items-center border rounded-md overflow-hidden">
          <Button
            variant="ghost"
            size="sm"
            className="rounded-none border-e h-9 px-4"
            disabled={!prevId}
            onClick={() => prevId && router.push(`/violations/${prevId}`)}
          >
            <ChevronLeft className="h-4 w-4 me-1" />
            {copy.prevViolation}
          </Button>
          <span className="px-3 text-xs text-muted-foreground tabular-nums">
            {currentIndex !== -1 ? `${currentIndex + 1} / ${allViolationsList.length}` : "—"}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="rounded-none border-s h-9 px-4"
            disabled={!nextId}
            onClick={() => nextId && router.push(`/violations/${nextId}`)}
          >
            {copy.nextViolation}
            <ChevronRight className="h-4 w-4 ms-1" />
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={verifyOpen}
        onOpenChange={setVerifyOpen}
        title={copy.confirmViolationTitle}
        description={copy.confirmViolationDescription}
        confirmLabel={copy.confirm}
        onConfirm={() => handleStatusUpdate("verified")}
      />

      <ConfirmDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        title={copy.rejectViolationTitle}
        description={copy.rejectViolationDescription}
        confirmLabel={copy.reject}
        variant="destructive"
        onConfirm={() => handleStatusUpdate("rejected")}
      />
    </div>
  );
}
