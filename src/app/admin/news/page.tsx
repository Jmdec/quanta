// app/admin/news/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Info, Pencil, Plus, Search, Trash2 } from "lucide-react";
import Image from "next/image";
import { DataTable, Column } from "@/components/admin/data-table";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import {
  NewsFormDialog,
  NewsFormValues,
  UploadProgress,
} from "@/components/admin/news-form-dialog";
import { getImageUrl } from "@/lib/image-url";
import {
  uploadInChunks,
  isAllowedImage,
  ALLOWED_LABEL,
} from "@/lib/chunk-upload";
import type { ApiListResponse, ApiNews } from "@/types/news";

const PAGE_SIZE = 10;

// Max size per uploaded image (cover and gallery photos).
// Files are sent in 3MB chunks, so this is no longer limited by Vercel.
const MAX_UPLOAD_MB = 25;
const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;

function formatMB(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

export default function AdminNewsPage() {
  const [articles, setArticles] = useState<ApiNews[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ApiNews | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ApiNews | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  async function loadArticles() {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/news", { cache: "no-store" });
      const json: ApiListResponse<ApiNews> = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load articles");
      }
      setArticles(json.data);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load articles",
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let ignore = false;
    async function loadInitial() {
      try {
        const res = await fetch("/api/admin/news", { cache: "no-store" });
        const json: ApiListResponse<ApiNews> = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.message || "Failed to load articles");
        }
        if (!ignore) setArticles(json.data);
      } catch (err) {
        if (!ignore) {
          toast.error(
            err instanceof Error ? err.message : "Failed to load articles",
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

  // Categories are whatever has been typed manually in existing articles.
  const categories = useMemo(
    () => Array.from(new Set(articles.map((a) => a.category))).sort(),
    [articles],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a) => {
      if (category !== "All" && a.category !== category) return false;
      return (
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    });
  }, [articles, category, search]);

  async function handleSave(values: NewsFormValues) {
    const allFiles: File[] = [
      ...(values.cover ? [values.cover] : []),
      ...values.files,
    ];

    // 1) Block wrong file types before uploading anything.
    const wrongType = allFiles.filter((f) => !isAllowedImage(f));
    if (wrongType.length > 0) {
      toast.error(`Only ${ALLOWED_LABEL} images are allowed`, {
        description: wrongType.map((f) => f.name).join(", "),
      });
      return;
    }

    // 2) Block files over the size limit.
    const tooBig = allFiles.filter((f) => f.size > MAX_UPLOAD_BYTES);
    if (tooBig.length > 0) {
      toast.error(`Images must be less than ${MAX_UPLOAD_MB}MB`, {
        description: tooBig
          .map((f) => `${f.name} (${formatMB(f.size)})`)
          .join(", "),
      });
      return;
    }

    setIsSaving(true);
    const names = allFiles.map((f) => f.name);
    setProgress({
      phase: names.length > 0 ? "uploading" : "saving",
      percent: 0,
      current: 0,
      names,
    });

    try {
      // 3) Upload files in chunks. Upload = 0-90%, saving = 95%, done = 100%.
      const totalBytes = allFiles.reduce((sum, f) => sum + f.size, 0);
      let doneBytes = 0;
      const ids: string[] = [];

      for (let i = 0; i < allFiles.length; i++) {
        const file = allFiles[i];

        const show = (fraction: number) => {
          const pct = Math.round(
            ((doneBytes + file.size * fraction) / totalBytes) * 90,
          );
          setProgress({ phase: "uploading", percent: pct, current: i, names });
        };

        show(0);
        ids.push(await uploadInChunks(file, show));
        doneBytes += file.size;
      }

      const coverId = values.cover ? ids[0] : null;
      const imageIds = values.cover ? ids.slice(1) : ids;

      setProgress({
        phase: "saving",
        percent: 95,
        current: names.length,
        names,
      });

      // 4) Send only text fields + upload ids (small request, no files).
      const formData = new FormData();
      formData.set("title", values.title);
      formData.set("category", values.category);
      formData.set("published_at", values.published_at);
      formData.set("excerpt", values.excerpt);
      formData.set("content", values.content);
      // FormData only holds strings; "1"/"0" passes Laravel's boolean rule.
      formData.set("is_featured", values.is_featured ? "1" : "0");
      if (coverId) formData.set("cover_upload_id", coverId);
      imageIds.forEach((id) => formData.append("image_upload_ids[]", id));
      values.removeIds.forEach((id) =>
        formData.append("remove_image_ids[]", String(id)),
      );
      // Saved photos in their final order (edit only).
      if (editing) {
        values.imageOrder.forEach((id) =>
          formData.append("image_order[]", String(id)),
        );
      }

      const url = editing ? `/api/admin/news/${editing.id}` : "/api/admin/news";
      const res = await fetch(url, { method: "POST", body: formData });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to save");
      }

      // Show "All done!" briefly before closing the form
      setProgress({
        phase: "done",
        percent: 100,
        current: names.length,
        names,
      });
      await new Promise((r) => setTimeout(r, 800));

      toast.success(editing ? "Article updated." : "Article published.");
      setFormOpen(false);
      setEditing(null);
      await loadArticles();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setIsSaving(false);
      setProgress(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/news/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({ success: res.ok }));
      if (!res.ok || json.success === false) {
        throw new Error(json.message || "Failed to delete article");
      }
      toast.success("Article deleted.");
      setDeleteTarget(null);
      await loadArticles();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete article",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  const columns: Column<ApiNews>[] = [
    {
      key: "cover",
      header: "Cover",
      render: (a) => {
        const url = getImageUrl(a.cover_image ?? a.images[0]?.image ?? null);
        return url ? (
          <Image
            src={url}
            alt=""
            width={48}
            height={48}
            className="h-12 w-12 shrink-0 rounded-lg object-cover ring-1 ring-black/5"
          />
        ) : (
          <div className="h-12 w-12 shrink-0 rounded-lg bg-gray-100 ring-1 ring-black/5" />
        );
      },
    },
    {
      key: "title",
      header: "Title",
      render: (a) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-gray-900">{a.title}</p>
          <p className="truncate text-xs text-gray-400">/news/{a.slug}</p>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      render: (a) => (
        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
          {a.category}
        </span>
      ),
    },
    {
      key: "is_featured",
      header: "Featured",
      render: (a) =>
        a.is_featured ? (
          <span className="rounded-full bg-[#e3efe5] px-2.5 py-1 text-xs font-medium text-[#0b5a32]">
            Featured
          </span>
        ) : (
          <span className="text-xs text-gray-400">—</span>
        ),
    },
    {
      key: "images",
      header: "Photos",
      render: (a) => <span className="text-gray-600">{a.images.length}</span>,
    },
    {
      key: "published_at",
      header: "Date",
      render: (a) => (
        <span className="text-gray-600">{a.published_at.slice(0, 10)}</span>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="w-full">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">News</h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage the stories shown on the public news page.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
          >
            <Plus className="h-4 w-4" />
            New Article
          </button>
        </div>

        {/* Upload rules reminder */}
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p>
              Accepted image types:{" "}
              <span className="font-semibold">{ALLOWED_LABEL}</span>. Each image
              (cover and photos) must be less than {MAX_UPLOAD_MB}MB.
            </p>
            <p className="mt-0.5 text-xs text-amber-700">
              HEIC (iPhone), GIF, SVG, and PDF files are not supported. Large
              images upload in parts, so they may take a little longer.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title or category…"
              className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500 sm:w-56"
          >
            <option value="All">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-5">
          <DataTable
            columns={columns}
            data={filtered}
            rowKey={(a) => a.id}
            pageSize={PAGE_SIZE}
            isLoading={isLoading}
            emptyMessage="No articles found."
            mobileTitle={(a) => a.title}
            renderActions={(a) => (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(a);
                    setFormOpen(true);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                  aria-label="Edit article"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(a)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600"
                  aria-label="Delete article"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          />
        </div>
      </div>

      <NewsFormDialog
        open={formOpen}
        initialData={editing}
        categories={categories}
        isSubmitting={isSaving}
        progress={progress}
        onCancel={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this article?"
        description="This action cannot be undone. The article and all its photos will be removed from the public news page."
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}