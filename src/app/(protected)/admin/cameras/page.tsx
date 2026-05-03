"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type Column } from "@/components/shared/data-table";
import { StatusPill } from "@/components/shared/status-pill";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { CameraFormDialog } from "@/components/admin/camera-form-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, Edit, AlertCircle, Plug } from "lucide-react";
import Link from "next/link";
import { formatRelativeTime } from "@/lib/utils";
import type { Camera } from "@/types";
import { createCamera, updateCamera, deleteCamera } from "@/services/cameras.service";
import { useCameras } from "@/hooks/use-cameras";
import { useLocale } from "@/hooks/use-locale";

const CAMERAS_COPY = {
  ar: {
    deleteError: "تعذر حذف الكاميرا",
    id: "المعرف",
    name: "الاسم",
    location: "الموقع",
    status: "الحالة",
    lastEvent: "آخر حدث",
    none: "لا يوجد",
    threshold: "الحد الأدنى",
    editCamera: "تعديل الكاميرا",
    deleteCamera: "حذف الكاميرا",
    loadError: "تعذر تحميل الكاميرات",
    title: "إدارة الكاميرات",
    description: "إضافة الكاميرات وتعديلها وإدارتها",
    addCamera: "إضافة كاميرا",
    connectCamera: "ربط كاميرا",
    emptyMessage: "لا توجد كاميرات مهيأة",
    emptyDescription: "أضف أول كاميرا لبدء المراقبة",
    deleteTitle: "حذف الكاميرا",
    deleteDescription:
      "هل أنت متأكد من حذف هذه الكاميرا؟ لا يمكن التراجع عن هذا الإجراء. سيتم الاحتفاظ بالمخالفات المرتبطة.",
    deleteConfirm: "حذف",
  },
  en: {
    deleteError: "Unable to delete camera",
    id: "ID",
    name: "Name",
    location: "Location",
    status: "Status",
    lastEvent: "Last Event",
    none: "None",
    threshold: "Minimum Threshold",
    editCamera: "Edit camera",
    deleteCamera: "Delete camera",
    loadError: "Unable to load cameras",
    title: "Camera Management",
    description: "Add, edit, and manage cameras",
    addCamera: "Add Camera",
    connectCamera: "Connect Camera",
    emptyMessage: "No cameras configured",
    emptyDescription: "Add your first camera to start monitoring",
    deleteTitle: "Delete Camera",
    deleteDescription:
      "Are you sure you want to delete this camera? This action cannot be undone. Related violations will be preserved.",
    deleteConfirm: "Delete",
  },
} as const;

export default function CamerasPage() {
  const router = useRouter();
  const { locale } = useLocale();
  const copy = CAMERAS_COPY[locale];
  const { cameras, loading, error } = useCameras();
  const [formOpen, setFormOpen] = useState(false);
  const [editingCamera, setEditingCamera] = useState<Camera | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleOpenCreate = () => {
    setEditingCamera(null);
    setActionError(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (camera: Camera) => {
    setEditingCamera(camera);
    setActionError(null);
    setFormOpen(true);
  };

  const handleFormSubmit = async (data: {
    id: string;
    name: string;
    location: string;
    status: string;
    config: {
      confidenceThreshold: number;
      enabledViolationTypes: string[];
      tintThreshold?: number;
    };
  }) => {
    setActionError(null);
    if (editingCamera) {
      await updateCamera(editingCamera.id, {
        name: data.name,
        location: data.location,
        status: data.status as Camera["status"],
        config: data.config,
      });
      return;
    }

    await createCamera({
      id: data.id,
      name: data.name,
      location: data.location,
      status: data.status as Camera["status"],
      config: data.config,
    });
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setActionError(null);
    try {
      await deleteCamera(deleteId);
      setDeleteId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : copy.deleteError);
    }
  };

  const columns: Column<Camera>[] = [
    {
      key: "id",
      header: copy.id,
      sortable: true,
      render: (c) => <span className="font-mono text-xs text-muted-foreground">{c.id}</span>,
    },
    {
      key: "name",
      header: copy.name,
      sortable: true,
      render: (c) => <span className="font-medium">{c.name}</span>,
    },
    {
      key: "location",
      header: copy.location,
      render: (c) => <span className="text-muted-foreground">{c.location}</span>,
    },
    {
      key: "status",
      header: copy.status,
      render: (c) => <StatusPill status={c.status} />,
    },
    {
      key: "lastEvent",
      header: copy.lastEvent,
      sortable: true,
      render: (c) => (
        <span className="text-muted-foreground">
          {c.lastEventAt ? formatRelativeTime(c.lastEventAt, locale) : copy.none}
        </span>
      ),
    },
    {
      key: "threshold",
      header: copy.threshold,
      render: (c) => (
        <span className="text-muted-foreground">
          {(c.config.confidenceThreshold * 100).toFixed(0)}%
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      className: "w-24",
      render: (c) => (
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenEdit(c);
            }}
            aria-label={copy.editCamera}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-red-500"
            onClick={(e) => {
              e.stopPropagation();
              setDeleteId(c.id);
            }}
            aria-label={copy.deleteCamera}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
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
        actions={
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/admin/cameras/connect">
                <Plug className="me-2 h-4 w-4" />
                {copy.connectCamera}
              </Link>
            </Button>
            <Button onClick={handleOpenCreate}>
              <Plus className="me-2 h-4 w-4" />
              {copy.addCamera}
            </Button>
          </div>
        }
      />
      {actionError && (
        <div className="rounded-md bg-red-500/10 p-3 text-sm text-red-500">
          {actionError}
        </div>
      )}
      <DataTable
        columns={columns}
        data={cameras}
        onRowClick={(camera) => router.push(`/admin/cameras/${camera.id}`)}
        keyExtractor={(c) => c.id}
        emptyMessage={copy.emptyMessage}
        emptyDescription={copy.emptyDescription}
      />

      <CameraFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) {
            setEditingCamera(null);
          }
        }}
        camera={editingCamera}
        onSubmit={handleFormSubmit}
      />

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title={copy.deleteTitle}
        description={copy.deleteDescription}
        confirmLabel={copy.deleteConfirm}
        variant="destructive"
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
