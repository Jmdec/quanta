// components/admin/news-form-dialog.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import type { ApiNews } from "@/types/news";
import { getImageUrl } from "@/lib/image-url";
import { isAllowedImage, ALLOWED_LABEL } from "@/lib/chunk-upload";

export type NewsFormValues = {
  title: string;
  category: string;
  published_at: string;
  excerpt: string;
  content: string;
  is_featured: boolean;
  cover: File | null;
  files: File[]; // gallery images (multi upload)
  removeIds: number[]; // existing gallery images to delete (edit only)
};

export type UploadProgress = {
  phase: "uploading" | "saving" | "done";
  percent: number; // 0-100
  current: number; // index ng file na ina-upload ngayon
  names: string[]; // pangalan ng lahat ng files (cover muna)
};

type Props = {
  open: boolean;
  initialData: ApiNews | null;
  categories: string[]; // suggestions only; any text is allowed
  isSubmitting: boolean;
  progress: UploadProgress | null;
  onCancel: () => void;
  onSubmit: (values: NewsFormValues) => void;
};

export function NewsFormDialog(props: Props) {
  if (!props.open) return null;
  // key remounts the form so state resets for each article / new item
  return <FormBody key={props.initialData?.id ?? "new"} {...props} />;
}

const input =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500";

const fileInput =
  "block w-full text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-gray-200";

function FormBody({
  initialData,
  categories,
  isSubmitting,
  progress,
  onCancel,
  onSubmit,
}: Props) {
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [category, setCategory] = useState(initialData?.category ?? "");
  const [publishedAt, setPublishedAt] = useState(
    initialData?.published_at.slice(0, 10) ??
      new Date().toISOString().slice(0, 10),
  );
  const [excerpt, setExcerpt] = useState(initialData?.excerpt ?? "");
  const [content, setContent] = useState(initialData?.content ?? "");
  const [isFeatured, setIsFeatured] = useState(
    Boolean(initialData?.is_featured),
  );
  const [cover, setCover] = useState<File | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [removeIds, setRemoveIds] = useState<number[]>([]);

  // Preview ng bagong piniling cover.
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const coverPreviewRef = useRef<string | null>(null);

  function updateCover(file: File | null) {
    if (coverPreviewRef.current) URL.revokeObjectURL(coverPreviewRef.current);
    const url = file ? URL.createObjectURL(file) : null;
    coverPreviewRef.current = url;
    setCover(file);
    setCoverPreview(url);
  }

  useEffect(() => {
    return () => {
      if (coverPreviewRef.current) URL.revokeObjectURL(coverPreviewRef.current);
    };
  }, []);

  const hasOwnCover = Boolean(initialData?.cover_image);
  const currentCoverUrl = getImageUrl(
    initialData?.cover_image ?? initialData?.images[0]?.image ?? null,
  );

  const canSubmit = title.trim() && category.trim() && !isSubmitting;

  function toggleRemove(id: number) {
    setRemoveIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-900">
            {initialData ? "Edit article" : "New article"}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            aria-label="Close"
            className="rounded-lg p-1 text-gray-500 hover:bg-gray-100 disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-5">
          <Field
            label="Title"
            hint="The page URL (slug) is generated from this automatically."
          >
            <input
              className={input}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Category"
              hint="Type any category, or pick an existing one."
            >
              <input
                className={input}
                list="news-categories"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Company Milestone"
              />
              <datalist id="news-categories">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </Field>
            <Field label="Date">
              <input
                type="date"
                className={input}
                value={publishedAt}
                onChange={(e) => setPublishedAt(e.target.value)}
              />
            </Field>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-3">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300"
            />
            <span>
              <span className="block text-sm font-medium text-gray-800">
                Featured article
              </span>
              <span className="block text-xs text-gray-500">
                Shows the “Featured” badge on the homepage newsroom.
              </span>
            </span>
          </label>

          <Field
            label="Short summary"
            hint="Shown on cards and under the article title."
          >
            <textarea
              rows={2}
              maxLength={500}
              className={input}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
            />
          </Field>

          <Field
            label="Article body"
            hint="Blank line = new paragraph. Start a line with “## ” for a heading, or “> ” for a pull quote."
          >
            <textarea
              rows={9}
              className={input}
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </Field>

          {/* ---------- Cover image ---------- */}
          <Field
            label="Cover image"
            hint={`${ALLOWED_LABEL} only, max 25MB. ${
              hasOwnCover
                ? "Leave empty to keep the current cover."
                : "Leave empty to use the first gallery image."
            }`}
          >
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                if (f && !isAllowedImage(f)) {
                  toast.error(
                    `${f.name} is not allowed. Use ${ALLOWED_LABEL}.`,
                  );
                  e.target.value = "";
                  updateCover(null);
                  return;
                }
                updateCover(f);
              }}
              className={fileInput}
            />

            {(coverPreview || currentCoverUrl) && (
              <div className="mt-3">
                <p className="mb-2 text-xs text-gray-500">
                  {coverPreview
                    ? "New cover (not saved yet)"
                    : hasOwnCover
                      ? "Current cover"
                      : "Current cover (first gallery image)"}
                </p>
                <div className="relative h-32 w-48 overflow-hidden rounded-lg ring-1 ring-black/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverPreview ?? currentCoverUrl ?? ""}
                    alt="Cover preview"
                    className="h-full w-full object-cover"
                  />
                </div>
                {coverPreview && (
                  <button
                    type="button"
                    onClick={() => updateCover(null)}
                    className="mt-2 text-xs font-medium text-gray-500 hover:text-red-600"
                  >
                    Remove new cover
                  </button>
                )}
              </div>
            )}
          </Field>

          {/* ---------- Gallery images ---------- */}
          <Field
            label="Gallery images"
            hint={`${ALLOWED_LABEL} only, max 25MB each. Select as many as you like. You can add more than once.`}
          >
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const picked = Array.from(e.target.files ?? []);
                const valid = picked.filter(isAllowedImage);
                const rejected = picked.filter((f) => !isAllowedImage(f));

                if (rejected.length > 0) {
                  toast.error(`Only ${ALLOWED_LABEL} are allowed`, {
                    description: `Skipped: ${rejected.map((f) => f.name).join(", ")}`,
                  });
                }

                setFiles((prev) => [...prev, ...valid]);
                e.target.value = ""; // allow re-picking the same file
              }}
              className={fileInput}
            />

            {files.length > 0 && (
              <ul className="mt-3 space-y-1">
                {files.map((f, i) => (
                  <li
                    key={`${f.name}-${i}`}
                    className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-1.5 text-xs text-gray-700"
                  >
                    <span className="truncate">{f.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setFiles((p) => p.filter((_, j) => j !== i))
                      }
                      className="ml-3 text-gray-400 hover:text-red-600"
                      aria-label={`Remove ${f.name}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {initialData && initialData.images.length > 0 && (
              <div className="mt-3">
                <p className="mb-2 text-xs text-gray-500">
                  Current gallery. Click an image to mark it for removal.
                </p>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                  {initialData.images.map((img) => {
                    const marked = removeIds.includes(img.id);
                    const url = getImageUrl(img.image);
                    return (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => toggleRemove(img.id)}
                        className={`relative aspect-square overflow-hidden rounded-lg ring-2 ${
                          marked
                            ? "opacity-40 ring-red-500"
                            : "ring-transparent"
                        }`}
                      >
                        {url && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={url}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        )}
                        {marked && (
                          <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-red-700">
                            REMOVE
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </Field>
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-200 px-6 py-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() =>
              onSubmit({
                title: title.trim(),
                category: category.trim(),
                published_at: publishedAt,
                excerpt: excerpt.trim(),
                content,
                is_featured: isFeatured,
                cover,
                files,
                removeIds,
              })
            }
            className="rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {isSubmitting
              ? "Saving…"
              : initialData
                ? "Save changes"
                : "Publish article"}
          </button>
        </div>

        {/* Progress overlay: nasa loob ng form card */}
        {progress && <ProgressOverlay progress={progress} />}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Progress overlay                                                    */
/* ------------------------------------------------------------------ */

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function ProgressOverlay({ progress }: { progress: UploadProgress }) {
  const { phase, percent, current, names } = progress;
  const done = phase === "done";

  const title = done
    ? "All done!"
    : phase === "saving"
      ? "Saving article…"
      : "Uploading images…";

  const subtitle = done
    ? "Your article is ready."
    : phase === "saving"
      ? "Almost there, finishing up."
      : `Image ${Math.min(current + 1, names.length)} of ${names.length}. Please keep this window open.`;

  return (
    <div className="news-overlay absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/90 px-6 py-8 backdrop-blur-sm">
      {/* Ring */}
      <div className={`relative h-36 w-36 ${done ? "news-pop" : ""}`}>
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle
            cx="60"
            cy="60"
            r={RADIUS}
            fill="none"
            strokeWidth="9"
            className="stroke-gray-200"
          />
          <circle
            cx="60"
            cy="60"
            r={RADIUS}
            fill="none"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - percent / 100)}
            className={`transition-all duration-500 ease-out ${
              done ? "stroke-[#0b5a32]" : "stroke-gray-900"
            }`}
          />
        </svg>

        <div className="absolute inset-0 flex items-center justify-center">
          {done ? (
            <Check className="h-12 w-12 text-[#0b5a32]" strokeWidth={3} />
          ) : (
            <span className="text-3xl font-semibold tabular-nums text-gray-900">
              {percent}
              <span className="text-lg text-gray-400">%</span>
            </span>
          )}
        </div>
      </div>

      <h3 className="mt-5 text-lg font-semibold text-gray-900">{title}</h3>
      <p className="mt-1 text-center text-sm text-gray-500">{subtitle}</p>

      {/* Linear bar with shimmer */}
      <div className="mt-5 h-2 w-full max-w-xs overflow-hidden rounded-full bg-gray-200">
        <div
          className={`news-shimmer h-full rounded-full transition-all duration-500 ease-out ${
            done ? "bg-[#0b5a32]" : "bg-gray-900"
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>

      {/* File checklist */}
      {names.length > 0 && (
        <ul className="mt-5 max-h-36 w-full max-w-xs space-y-1.5 overflow-y-auto">
          {names.map((name, i) => {
            const status =
              phase !== "uploading" || i < current
                ? "done"
                : i === current
                  ? "active"
                  : "waiting";
            return (
              <li
                key={`${name}-${i}`}
                className="flex items-center gap-2 text-xs text-gray-600"
              >
                <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                  {status === "done" && (
                    <Check className="h-4 w-4 text-[#0b5a32]" strokeWidth={3} />
                  )}
                  {status === "active" && (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />
                  )}
                  {status === "waiting" && (
                    <span className="h-2 w-2 rounded-full bg-gray-300" />
                  )}
                </span>
                <span
                  className={`truncate ${
                    status === "active" ? "font-medium text-gray-900" : ""
                  } ${status === "waiting" ? "text-gray-400" : ""}`}
                >
                  {name}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <style>{`
        @keyframes news-fade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes news-pop {
          0% { transform: scale(0.85); }
          60% { transform: scale(1.08); }
          100% { transform: scale(1); }
        }
        @keyframes news-shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .news-overlay { animation: news-fade 200ms ease-out; }
        .news-pop { animation: news-pop 450ms ease-out; }
        .news-shimmer {
          background-image: linear-gradient(
            90deg,
            rgba(255,255,255,0) 0%,
            rgba(255,255,255,0.35) 50%,
            rgba(255,255,255,0) 100%
          );
          background-size: 200% 100%;
          animation: news-shimmer 1.6s linear infinite;
        }
      `}</style>
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-gray-800">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}
