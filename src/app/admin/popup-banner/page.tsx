"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { DataTable, Column } from "@/components/admin/data-table";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { PromoBannerFormDialog } from "@/components/admin/promo-banner-form-dialog";
import { getRemoteImageUrl } from "@/lib/image-url";
import type { PromoBanner } from "@/types/promo-banner";

const API = "/api/admin/promo-banners";

async function request(url: string, init?: RequestInit) {
  const res = await fetch(url, { cache: "no-store", ...init });
  const json = await res.json().catch(() => ({ success: false }));
  if (!res.ok || !json.success)
    throw new Error(json.message || "Request failed");
  return json;
}

const message = (e: unknown) =>
  e instanceof Error ? e.message : "Request failed";

function statusOf(b: PromoBanner) {
  if (!b.is_active) return "Draft";
  if (b.starts_at && Date.parse(b.starts_at) > Date.now()) return "Scheduled";
  if (b.ends_at && Date.parse(b.ends_at) < Date.now()) return "Expired";
  return "Published";
}

export default function AdminPromoBannersPage() {
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PromoBanner | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PromoBanner | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const load = useCallback(
    () =>
      request(API)
        .then((json) => setBanners(json.data))
        .catch((e) => toast.error(message(e)))
        .finally(() => setIsLoading(false)),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  async function save(data: FormData) {
    setIsSaving(true);
    try {
      await request(editing ? `${API}/${editing.id}` : API, {
        method: "POST",
        body: data,
      });
      toast.success("Banner saved.");
      setFormOpen(false);
      await load();
    } catch (e) {
      toast.error(message(e));
    } finally {
      setIsSaving(false);
    }
  }

  async function remove() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await request(`${API}/${deleteTarget.id}`, { method: "DELETE" });
      toast.success("Banner deleted.");
      setDeleteTarget(null);
      await load();
    } catch (e) {
      toast.error(message(e));
    } finally {
      setIsDeleting(false);
    }
  }

  const columns: Column<PromoBanner>[] = [
    {
      key: "title",
      header: "Banner",
      render: (b) => (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getRemoteImageUrl(b.image) || undefined}
            alt=""
            className="h-10 w-28 rounded-lg object-cover"
          />
          <p className="font-medium text-gray-900">{b.title}</p>
        </div>
      ),
    },
    {
      key: "interval",
      header: "Shows every",
      render: (b) => (
        <span className="text-gray-600">{b.interval_minutes} min</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (b) => (
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            statusOf(b) === "Published"
              ? "bg-[#e3efe5] text-[#0b5a32]"
              : "bg-gray-100 text-gray-600"
          }`}
        >
          {statusOf(b)}
        </span>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Promo banners
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            The website shows one pop-up: the most recently updated published
            banner.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white"
        >
          <Plus className="h-4 w-4" />
          New banner
        </button>
      </div>

      <div className="mt-5">
        <DataTable
          columns={columns}
          data={banners}
          rowKey={(b) => b.id}
          pageSize={10}
          isLoading={isLoading}
          emptyMessage="No banners yet. Add one to show a pop-up."
          mobileTitle={(b) => b.title}
          renderActions={(b) => (
            <>
              <button
                type="button"
                aria-label={`Edit ${b.title}`}
                onClick={() => {
                  setEditing(b);
                  setFormOpen(true);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={`Delete ${b.title}`}
                onClick={() => setDeleteTarget(b)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        />
      </div>

      {formOpen && (
        <PromoBannerFormDialog
          initialData={editing}
          isSubmitting={isSaving}
          onCancel={() => setFormOpen(false)}
          onSubmit={save}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title}"?`}
        description="This action cannot be undone."
        isLoading={isDeleting}
        onConfirm={remove}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
