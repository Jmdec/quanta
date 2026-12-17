// File: app/admin/feedbacks/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { DataTable, Column } from "@/components/admin/data-table";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  exportFeedbacksToExcel,
  exportFeedbacksToPdf,
} from "@/lib/export-feedbacks";
import { ApiListResponse, ApiResponse, Feedback } from "@/types/feedback";

const PAGE_SIZE = 10;
const QUOTE_MAX = 1000;

type StatusFilter = "All" | "Active" | "Hidden";

// Laravel validation errors come back as { message, errors: { field: [msg] } }.
function errorMessage(json: ApiResponse<unknown> | null, fallback: string) {
  const first = json?.errors ? Object.values(json.errors)[0]?.[0] : undefined;
  return first || json?.message || fallback;
}

function Avatar({ name }: { name: string }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#00683a] text-sm font-semibold text-white">
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

export default function AdminFeedbacksPage() {
  const [items, setItems] = useState<Feedback[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Feedback | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Feedback | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [exporting, setExporting] = useState<"excel" | "pdf" | null>(null);

  // Used by event handlers (save / delete) to refresh the list.
  async function loadFeedbacks() {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/feedbacks", { cache: "no-store" });
      const json: ApiListResponse<Feedback> = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(errorMessage(json, "Failed to load feedback"));
      }
      setItems(json.data ?? []);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load feedback",
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let ignore = false;

    // Initial mount load. isLoading already starts as `true`, so no
    // setState runs synchronously here.
    async function loadInitial() {
      try {
        const res = await fetch("/api/admin/feedbacks", { cache: "no-store" });
        const json: ApiListResponse<Feedback> = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(errorMessage(json, "Failed to load feedback"));
        }
        if (!ignore) setItems(json.data ?? []);
      } catch (err) {
        if (!ignore) {
          toast.error(
            err instanceof Error ? err.message : "Failed to load feedback",
          );
        }
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    loadInitial();
    return () => {
      ignore = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((f) => {
      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Active" && f.is_active) ||
        (statusFilter === "Hidden" && !f.is_active);
      const matchesSearch =
        q.length === 0 ||
        f.name.toLowerCase().includes(q) ||
        f.company.toLowerCase().includes(q) ||
        f.position.toLowerCase().includes(q) ||
        f.quote.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [items, statusFilter, search]);

  // Exports whatever the table is currently showing (status filter + search),
  // not just the visible page of 10.
  async function handleExport(type: "excel" | "pdf") {
    if (filtered.length === 0) {
      toast.error("There is no feedback to export.");
      return;
    }
    setExporting(type);
    try {
      if (type === "excel") {
        await exportFeedbacksToExcel(filtered);
      } else {
        await exportFeedbacksToPdf(filtered);
      }
      toast.success(`Exported ${filtered.length} feedback.`);
    } catch (err) {
      console.error(err);
      toast.error("Export failed. Please try again.");
    } finally {
      setExporting(null);
    }
  }

  const exportDisabled =
    isLoading || filtered.length === 0 || exporting !== null;

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(f: Feedback) {
    setEditing(f);
    setFormOpen(true);
  }

  async function toggleActive(f: Feedback) {
    try {
      const res = await fetch(`/api/admin/feedbacks/${f.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !f.is_active }),
      });
      const json: ApiResponse<Feedback> = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(errorMessage(json, "Failed to update status"));
      }
      setItems((prev) =>
        prev.map((x) =>
          x.id === f.id ? { ...x, is_active: !f.is_active } : x,
        ),
      );
      toast.success(f.is_active ? "Feedback hidden." : "Feedback published.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update status",
      );
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/feedbacks/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({ success: res.ok }));
      if (!res.ok || json.success === false) {
        throw new Error(errorMessage(json, "Failed to delete feedback"));
      }
      toast.success("Feedback deleted.");
      setDeleteTarget(null);
      await loadFeedbacks();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete feedback",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  const columns: Column<Feedback>[] = [
    {
      key: "name",
      header: "Customer",
      render: (f) => (
        <div className="flex items-center gap-3">
          <Avatar name={f.name} />
          <div>
            <p className="font-medium text-gray-900">{f.name}</p>
            <p className="text-xs text-gray-400">{f.position}</p>
          </div>
        </div>
      ),
    },
    {
      key: "company",
      header: "Company",
      render: (f) => (
        <div className="flex items-center gap-2">
          {f.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={f.logo_url}
              alt={`${f.company} logo`}
              className="h-8 w-14 shrink-0 object-contain"
            />
          ) : null}
          <span className="text-gray-700">{f.company}</span>
        </div>
      ),
    },
    {
      key: "quote",
      header: "Feedback",
      render: (f) => (
        <p className="line-clamp-2 max-w-sm text-sm italic text-gray-600">
          “{f.quote}”
        </p>
      ),
    },
    {
      key: "is_active",
      header: "Status",
      render: (f) => (
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            f.is_active
              ? "bg-[#e3efe5] text-[#0b5a32]"
              : "bg-gray-100 text-gray-500"
          }`}
        >
          {f.is_active ? "Active" : "Hidden"}
        </span>
      ),
    },
    {
      key: "sort_order",
      header: "Order",
      render: (f) => <span className="text-gray-500">{f.sort_order}</span>,
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="w-full">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Feedback</h1>
            <p className="mt-1 text-sm text-gray-500">
              Customer testimonials shown in the “Smart Choices, Real Value”
              section.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleExport("excel")}
              disabled={exportDisabled}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-gray-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileSpreadsheet className="h-4 w-4 text-green-600" />
              {exporting === "excel" ? "Exporting…" : "Export Excel"}
            </button>
            <button
              type="button"
              onClick={() => handleExport("pdf")}
              disabled={exportDisabled}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-gray-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileText className="h-4 w-4 text-red-600" />
              {exporting === "pdf" ? "Exporting…" : "Export PDF"}
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#00683a] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#04472a]"
            >
              <Plus className="h-4 w-4" />
              Add feedback
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, company, position, or feedback…"
              className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500 sm:w-48"
          >
            <option value="All">All feedback</option>
            <option value="Active">Active</option>
            <option value="Hidden">Hidden</option>
          </select>
        </div>

        <div className="mt-5">
          <DataTable
            columns={columns}
            data={filtered}
            rowKey={(f) => f.id}
            pageSize={PAGE_SIZE}
            isLoading={isLoading}
            emptyMessage="No feedback found."
            mobileTitle={(f) => f.name}
            renderActions={(f) => (
              <>
                <button
                  type="button"
                  onClick={() => toggleActive(f)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                  aria-label={
                    f.is_active
                      ? `Hide feedback from ${f.name}`
                      : `Publish feedback from ${f.name}`
                  }
                  title={f.is_active ? "Hide" : "Publish"}
                >
                  {f.is_active ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(f)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                  aria-label={`Edit feedback from ${f.name}`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(f)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600"
                  aria-label={`Delete feedback from ${f.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          />
        </div>
      </div>

      {/* Mounted only while open, so the form state resets on every open. */}
      {formOpen && (
        <FeedbackFormDialog
          feedback={editing}
          onClose={() => setFormOpen(false)}
          onSaved={async () => {
            setFormOpen(false);
            await loadFeedbacks();
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete feedback from "${deleteTarget?.name}"?`}
        description="This action cannot be undone. The company logo will be deleted too."
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Create / edit dialog                                                       */
/* -------------------------------------------------------------------------- */

function FeedbackFormDialog({
  feedback,
  onClose,
  onSaved,
}: {
  feedback: Feedback | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}) {
  const isEdit = feedback !== null;

  const [name, setName] = useState(feedback?.name ?? "");
  const [position, setPosition] = useState(feedback?.position ?? "");
  const [company, setCompany] = useState(feedback?.company ?? "");
  const [quote, setQuote] = useState(feedback?.quote ?? "");
  const [sortOrder, setSortOrder] = useState(String(feedback?.sort_order ?? 0));
  const [isActive, setIsActive] = useState(feedback?.is_active ?? true);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [saving, setSaving] = useState(false);

  const previewUrl = useMemo(
    () => (logoFile ? URL.createObjectURL(logoFile) : null),
    [logoFile],
  );
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const currentLogo =
    previewUrl ?? (removeLogo ? null : (feedback?.logo_url ?? null));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const form = new FormData();
      form.append("name", name.trim());
      form.append("position", position.trim());
      form.append("company", company.trim());
      form.append("quote", quote.trim());
      form.append("sort_order", sortOrder === "" ? "0" : sortOrder);
      form.append("is_active", isActive ? "1" : "0");
      if (logoFile) form.append("logo", logoFile);
      if (isEdit && removeLogo && !logoFile) form.append("remove_logo", "1");

      const res = await fetch(
        isEdit ? `/api/admin/feedbacks/${feedback.id}` : "/api/admin/feedbacks",
        { method: "POST", body: form },
      );
      const json: ApiResponse<Feedback> = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(errorMessage(json, "Failed to save feedback"));
      }
      toast.success(isEdit ? "Feedback updated." : "Feedback created.");
      await onSaved();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save feedback",
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500";
  const labelClass = "mb-1 block text-sm font-medium text-gray-700";

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto bg-white text-gray-900 [&>button]:text-gray-500">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit feedback" : "Add feedback"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="fb-name" className={labelClass}>
                Customer name
              </label>
              <input
                id="fb-name"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ron Randell De Belen"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="fb-position" className={labelClass}>
                Position
              </label>
              <input
                id="fb-position"
                required
                maxLength={160}
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder="Senior Hygiene Supervisor"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="fb-company" className={labelClass}>
              Company
            </label>
            <input
              id="fb-company"
              required
              maxLength={160}
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Okada Manila"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="fb-quote" className={labelClass}>
              Feedback
            </label>
            <textarea
              id="fb-quote"
              required
              rows={6}
              maxLength={QUOTE_MAX}
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              placeholder="What the customer said about SCPA Solutions…"
              className={inputClass}
            />
            <p className="mt-1 text-right text-xs text-gray-400">
              {quote.length}/{QUOTE_MAX}
            </p>
          </div>

          <div>
            <span className={labelClass}>Company logo</span>
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-28 items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50">
                {currentLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={currentLogo}
                    alt="Logo preview"
                    className="max-h-14 max-w-24 object-contain"
                  />
                ) : (
                  <ImagePlus className="h-5 w-5 text-gray-300" />
                )}
              </div>
              <div className="flex flex-col items-start gap-2">
                <label className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50">
                  {currentLogo ? "Replace logo" : "Upload logo"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      if (file && file.size > 2 * 1024 * 1024) {
                        toast.error("Logo must be 2 MB or smaller.");
                        return;
                      }
                      setLogoFile(file);
                      if (file) setRemoveLogo(false);
                    }}
                  />
                </label>
                {currentLogo && (
                  <button
                    type="button"
                    onClick={() => {
                      setLogoFile(null);
                      setRemoveLogo(true);
                    }}
                    className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                  >
                    <X className="h-3 w-3" />
                    Remove
                  </button>
                )}
                <p className="text-xs text-gray-400">
                  PNG, JPG, WebP or SVG · max 2 MB
                </p>
              </div>
            </div>
          </div>

          <div className="grid items-end gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="fb-order" className={labelClass}>
                Display order
              </label>
              <input
                id="fb-order"
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className={inputClass}
              />
            </div>
            <label className="flex items-center gap-2 pb-2.5 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-[#00683a] focus:ring-[#00a651]"
              />
              Show on the website
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#00683a] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#04472a] disabled:opacity-50"
            >
              {saving ? "Saving…" : isEdit ? "Save changes" : "Create"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
