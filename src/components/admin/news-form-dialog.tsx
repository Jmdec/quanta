// components/admin/news-form-dialog.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ImagePlus, Plus, X } from "lucide-react";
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
  files: File[]; // all NEW photos (in the story + at the end), uploaded in chunks
  removeIds: number[]; // existing photos to delete (edit only)
  imageOrder: number[]; // saved photos in their final order (edit only)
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

const ACCEPT = "image/jpeg,image/png,image/webp";

/* ------------------------------------------------------------------ */
/* Story model                                                         */
/* ------------------------------------------------------------------ */
/*
 * The story is saved as plain text:
 *   blank line                     -> new paragraph
 *   "## Text"                      -> big heading
 *   "> Text"                       -> highlighted quote
 *   "[[photo:N]]"                  -> the Nth photo, full size (old format)
 *   "[[photo:N|full|Caption]]"     -> the Nth photo, full size, with caption
 *   "[[photo:N|gallery|Caption]]"  -> the Nth photo, in a gallery grid
 *   "[[caption:N|Caption]]"        -> caption of a photo in the end gallery
 *
 * N is the position of the photo in the article's images, sorted by
 * sort_order. Captions are URL-encoded, so they can never break the tokens.
 * The form builds this text for you. Nobody has to type the codes.
 * Photos that are not placed under a paragraph show in the photo gallery
 * at the bottom of the story page.
 */

type ImageRow = ApiNews["images"][number];

type Layout = "full" | "gallery";
type Captions = Record<string, string>; // refKey -> caption

type Ref = { type: "existing"; id: number } | { type: "new"; key: string };
type PoolFile = { key: string; file: File; url: string };
type TextKind = "p" | "h2" | "quote";
type Part = {
  id: string;
  kind: TextKind;
  text: string;
  refs: Ref[];
  layout: Layout;
};

let uidCounter = 0;
const uid = () => `p${++uidCounter}`;
const blankPart = (): Part => ({
  id: uid(),
  kind: "p",
  text: "",
  refs: [],
  layout: "full",
});

const sameRef = (a: Ref, b: Ref) =>
  a.type === "existing"
    ? b.type === "existing" && a.id === b.id
    : b.type === "new" && a.key === b.key;

const refKey = (r: Ref) => (r.type === "new" ? `n-${r.key}` : `e-${r.id}`);

// Moves one item from index `from` to index `to`.
function moveItem<T>(arr: T[], from: number, to: number): T[] {
  const copy = [...arr];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

// encodeURIComponent never produces "]" or "|", so captions are safe in tokens.
const enc = (s: string) => encodeURIComponent(s.replace(/\s+/g, " ").trim());
const dec = (s?: string) => {
  if (!s) return "";
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

const PHOTO_RE = /^\[\[photo:(\d+)(?:\|(full|gallery))?(?:\|([^\]|]*))?\]\]$/;
const CAPTION_RE = /^\[\[caption:(\d+)\|([^\]|]*)\]\]$/;

function parseParts(
  content: string,
  images: ImageRow[],
): { parts: Part[]; captions: Captions } {
  const chunks = content
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((c) => c.trim())
    .filter(Boolean);

  const parts: Part[] = [];
  const captions: Captions = {};
  const used = new Set<number>();

  for (const c of chunks) {
    const cap = c.match(CAPTION_RE);
    if (cap) {
      const img = images[Number(cap[1]) - 1];
      if (img) captions[`e-${img.id}`] = dec(cap[2]);
      continue;
    }

    const m = c.match(PHOTO_RE);
    if (m) {
      const img = images[Number(m[1]) - 1];
      if (!img || used.has(img.id)) continue;
      used.add(img.id);
      const ref: Ref = { type: "existing", id: img.id };
      const layout = (m[2] as Layout | undefined) ?? "full";
      if (m[3]) captions[`e-${img.id}`] = dec(m[3]);
      const last = parts[parts.length - 1];
      if (last) {
        if (last.refs.length === 0) last.layout = layout;
        last.refs.push(ref);
      } else {
        parts.push({ ...blankPart(), refs: [ref], layout });
      }
      continue;
    }

    if (c.startsWith("## ")) {
      parts.push({ ...blankPart(), kind: "h2", text: c.slice(3) });
    } else if (c.startsWith("> ")) {
      parts.push({ ...blankPart(), kind: "quote", text: c.slice(2) });
    } else {
      parts.push({ ...blankPart(), text: c });
    }
  }
  return { parts, captions };
}

function serializeParts(
  parts: Part[],
  numberOf: (r: Ref) => number | null,
  captions: Captions,
  endRefs: Ref[],
): string {
  const out: string[] = [];
  for (const p of parts) {
    const t = p.text.trim();
    if (t) {
      out.push(p.kind === "h2" ? `## ${t}` : p.kind === "quote" ? `> ${t}` : t);
    }
    for (const r of p.refs) {
      const n = numberOf(r);
      if (!n) continue;
      const cap = captions[refKey(r)]?.trim();
      out.push(`[[photo:${n}|${p.layout}${cap ? `|${enc(cap)}` : ""}]]`);
    }
  }
  // Captions of photos that are not under a paragraph (end gallery)
  for (const r of endRefs) {
    const n = numberOf(r);
    const cap = captions[refKey(r)]?.trim();
    if (n && cap) out.push(`[[caption:${n}|${enc(cap)}]]`);
  }
  return out.join("\n\n");
}

/* ------------------------------------------------------------------ */
/* Form                                                                */
/* ------------------------------------------------------------------ */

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
  const [isFeatured, setIsFeatured] = useState(
    Boolean(initialData?.is_featured),
  );
  const [cover, setCover] = useState<File | null>(null);
  const [removeIds, setRemoveIds] = useState<number[]>([]);

  // Order of the SAVED photos (IDs). Changes when the user drags them.
  const [existingOrder, setExistingOrder] = useState<number[]>(() =>
    (initialData?.images ?? []).map((i) => i.id),
  );

  // The story: a list of parts. Each part has its text, the photos shown
  // right under it, and how those photos are laid out (full size / gallery).
  const [initial] = useState(() =>
    parseParts(initialData?.content ?? "", initialData?.images ?? []),
  );
  const [parts, setParts] = useState<Part[]>(() =>
    initial.parts.length ? initial.parts : [blankPart()],
  );

  // Short description per photo, keyed by refKey(ref).
  const [captions, setCaptions] = useState<Captions>(initial.captions);

  function setCaption(ref: Ref, text: string) {
    setCaptions((c) => ({ ...c, [refKey(ref)]: text }));
  }

  // Every NEW photo lives here, wherever it is shown. All of them are
  // uploaded with the same chunk upload.
  const [pool, setPool] = useState<PoolFile[]>([]);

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

  const poolRef = useRef<PoolFile[]>([]);
  useEffect(() => {
    poolRef.current = pool;
  }, [pool]);

  useEffect(() => {
    return () => {
      if (coverPreviewRef.current) URL.revokeObjectURL(coverPreviewRef.current);
      poolRef.current.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, []);

  const hasOwnCover = Boolean(initialData?.cover_image);
  const currentCoverUrl = getImageUrl(
    initialData?.cover_image ?? initialData?.images[0]?.image ?? null,
  );

  const canSubmit = title.trim() && category.trim() && !isSubmitting;

  /* ---------- photos ---------- */

  // Saved photos that are kept, in the order the user arranged them.
  const imageById = new Map((initialData?.images ?? []).map((i) => [i.id, i]));
  const keptExisting = existingOrder
    .filter((id) => !removeIds.includes(id))
    .map((id) => imageById.get(id))
    .filter((i): i is ImageRow => Boolean(i));

  // Photo number after saving: kept saved photos first (in their new order),
  // then new photos in the order they are uploaded. This matches the server,
  // which applies image_order first and then appends the new uploads.
  function numberOf(r: Ref): number | null {
    if (r.type === "existing") {
      const i = keptExisting.findIndex((x) => x.id === r.id);
      return i < 0 ? null : i + 1;
    }
    const i = pool.findIndex((p) => p.key === r.key);
    return i < 0 ? null : keptExisting.length + i + 1;
  }

  function urlOf(r: Ref): string | null {
    if (r.type === "new") return pool.find((p) => p.key === r.key)?.url ?? null;
    const img = imageById.get(r.id);
    return img ? getImageUrl(img.image) : null;
  }

  const captionOf = (r: Ref) => captions[refKey(r)] ?? "";

  // Validates, previews and adds files. Returns the added items.
  function addFiles(picked: File[]): PoolFile[] {
    const valid = picked.filter(isAllowedImage);
    const rejected = picked.filter((f) => !isAllowedImage(f));
    if (rejected.length > 0) {
      toast.error(`Only ${ALLOWED_LABEL} photos are allowed`, {
        description: `Skipped: ${rejected.map((f) => f.name).join(", ")}`,
      });
    }
    const items = valid.map((file) => ({
      key: uid(),
      file,
      url: URL.createObjectURL(file),
    }));
    if (items.length > 0) setPool((p) => [...p, ...items]);
    return items;
  }

  function addPhotosToPart(partId: string, picked: File[]) {
    const items = addFiles(picked);
    if (items.length === 0) return;
    const refs = items.map((p): Ref => ({ type: "new", key: p.key }));
    setParts((ps) =>
      ps.map((p) =>
        p.id === partId ? { ...p, refs: [...p.refs, ...refs] } : p,
      ),
    );
  }

  // Photos added at the end are simply not placed under any paragraph.
  function addPhotosAtEnd(picked: File[]) {
    addFiles(picked);
  }

  // Removes a photo completely. Saved photos are only deleted from the
  // server when the article is saved.
  function deletePhoto(ref: Ref) {
    if (ref.type === "existing") {
      setRemoveIds((prev) =>
        prev.includes(ref.id) ? prev : [...prev, ref.id],
      );
    } else {
      const item = pool.find((p) => p.key === ref.key);
      if (item) URL.revokeObjectURL(item.url);
      setPool((p) => p.filter((x) => x.key !== ref.key));
    }
    setParts((ps) =>
      ps.map((p) => ({ ...p, refs: p.refs.filter((r) => !sameRef(r, ref)) })),
    );
    setCaptions((c) => {
      const next = { ...c };
      delete next[refKey(ref)];
      return next;
    });
  }

  // Reorder photos shown under one paragraph.
  function reorderInPart(partId: string, from: Ref, to: Ref) {
    setParts((ps) =>
      ps.map((p) => {
        if (p.id !== partId) return p;
        const i = p.refs.findIndex((r) => sameRef(r, from));
        const j = p.refs.findIndex((r) => sameRef(r, to));
        if (i < 0 || j < 0 || i === j) return p;
        return { ...p, refs: moveItem(p.refs, i, j) };
      }),
    );
  }

  // Reorder photos at the end. Saved photos and new photos are each
  // reordered within their own group.
  function reorderEnd(from: Ref, to: Ref) {
    if (from.type === "existing" && to.type === "existing") {
      setExistingOrder((o) => {
        const i = o.indexOf(from.id);
        const j = o.indexOf(to.id);
        if (i < 0 || j < 0 || i === j) return o;
        return moveItem(o, i, j);
      });
    } else if (from.type === "new" && to.type === "new") {
      setPool((p) => {
        const i = p.findIndex((x) => x.key === from.key);
        const j = p.findIndex((x) => x.key === to.key);
        if (i < 0 || j < 0 || i === j) return p;
        return moveItem(p, i, j);
      });
    }
  }

  // Photos not placed under a paragraph -> shown in the gallery at the end.
  const placed = new Set<string>();
  parts.forEach((p) => p.refs.forEach((r) => placed.add(refKey(r))));
  const endRefs: Ref[] = [
    ...keptExisting
      .map((i): Ref => ({ type: "existing", id: i.id }))
      .filter((r) => !placed.has(refKey(r))),
    ...pool
      .map((p): Ref => ({ type: "new", key: p.key }))
      .filter((r) => !placed.has(refKey(r))),
  ];

  /* ---------- story parts ---------- */

  function addPartBelow(index: number) {
    setParts((ps) => [
      ...ps.slice(0, index + 1),
      blankPart(),
      ...ps.slice(index + 1),
    ]);
  }

  function movePart(id: string, dir: -1 | 1) {
    setParts((ps) => {
      const i = ps.findIndex((p) => p.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= ps.length) return ps;
      const copy = [...ps];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  }

  function deletePart(part: Part) {
    if (
      (part.text.trim() || part.refs.length > 0) &&
      !window.confirm(
        part.refs.length > 0
          ? "Delete this part? Its photos will move to “Photos at the end”."
          : "Delete this part?",
      )
    ) {
      return;
    }
    setParts((ps) => {
      const next = ps.filter((p) => p.id !== part.id);
      return next.length ? next : [blankPart()];
    });
  }

  function patchPart(
    id: string,
    patch: Partial<Pick<Part, "text" | "kind" | "layout">>,
  ) {
    setParts((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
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

        <div className="space-y-6 overflow-y-auto px-6 py-5">
          {/* ---------- 1. Basic info ---------- */}
          <Section step={1} title="Basic info">
            <Field
              label="Title"
              hint="The page URL (slug) follows the title automatically. Old links keep working."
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
          </Section>

          {/* ---------- 2. Cover photo ---------- */}
          <Section
            step={2}
            title="Cover photo"
            help={`The main picture of the story. ${ALLOWED_LABEL} only, up to 25MB. ${
              hasOwnCover
                ? "Leave empty to keep the current cover."
                : "Leave empty to use the first photo you add."
            }`}
          >
            <input
              type="file"
              accept={ACCEPT}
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
              <div>
                <p className="mb-2 text-xs text-gray-500">
                  {coverPreview
                    ? "New cover (not saved yet)"
                    : hasOwnCover
                      ? "Current cover"
                      : "Current cover (first photo)"}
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
          </Section>

          {/* ---------- 3. Story ---------- */}
          <Section
            step={3}
            title="Write your story"
            help="Type your paragraphs below. Want photos in the middle of the story? Press “Add photos” under the paragraph where they should appear. Choose Full size or Gallery, and add a short description to each photo. Drag a photo to rearrange the order. Visitors can click a photo to enlarge it."
          >
            <div className="space-y-3">
              {parts.map((part, i) => (
                <PartCard
                  key={part.id}
                  part={part}
                  index={i}
                  total={parts.length}
                  urlOf={urlOf}
                  captionOf={captionOf}
                  onCaption={setCaption}
                  onText={(text) => patchPart(part.id, { text })}
                  onKind={(kind) => patchPart(part.id, { kind })}
                  onLayout={(layout) => patchPart(part.id, { layout })}
                  onAddPhotos={(files) => addPhotosToPart(part.id, files)}
                  onRemovePhoto={deletePhoto}
                  onReorderPhotos={(from, to) =>
                    reorderInPart(part.id, from, to)
                  }
                  onMove={(dir) => movePart(part.id, dir)}
                  onDelete={() => deletePart(part)}
                  onAddBelow={() => addPartBelow(i)}
                />
              ))}
            </div>
          </Section>

          {/* ---------- 4. Photos at the end ---------- */}
          <Section
            step={4}
            title="Photos at the end (optional)"
            help={`These show as a photo gallery at the bottom of the story. Add a short description to each one. ${ALLOWED_LABEL} only, up to 25MB each.`}
          >
            <PhotoStrip
              refs={endRefs}
              urlOf={urlOf}
              captionOf={captionOf}
              onCaption={setCaption}
              onAdd={addPhotosAtEnd}
              onRemove={deletePhoto}
              onReorder={reorderEnd}
              canDrop={(a, b) => a.type === b.type}
            />
            <p className="text-xs text-gray-500">
              Photos are only deleted from the website when you press Save. The
              new order is also applied when you press Save.
            </p>
          </Section>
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
                content: serializeParts(parts, numberOf, captions, endRefs),
                is_featured: isFeatured,
                cover,
                files: pool.map((p) => p.file),
                removeIds,
                imageOrder: keptExisting.map((i) => i.id),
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
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

function Section({
  step,
  title,
  help,
  children,
}: {
  step: number;
  title: string;
  help?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div>
        <h3 className="flex items-center gap-2 text-base font-semibold text-gray-900">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-900 text-xs font-bold text-white">
            {step}
          </span>
          {title}
        </h3>
        {help && <p className="mt-1 text-sm text-gray-500">{help}</p>}
      </div>
      {children}
    </section>
  );
}

function PhotoStrip({
  refs,
  urlOf,
  captionOf,
  onCaption,
  onAdd,
  onRemove,
  onReorder,
  canDrop = () => true,
}: {
  refs: Ref[];
  urlOf: (r: Ref) => string | null;
  captionOf: (r: Ref) => string;
  onCaption: (r: Ref, text: string) => void;
  onAdd: (files: File[]) => void;
  onRemove: (r: Ref) => void;
  onReorder?: (from: Ref, to: Ref) => void;
  canDrop?: (from: Ref, to: Ref) => boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState<Ref | null>(null);
  const [over, setOver] = useState<string | null>(null);

  function endDrag() {
    setDragging(null);
    setOver(null);
  }

  return (
    <div>
      {onReorder && refs.length > 1 && (
        <p className="mb-2 text-xs text-gray-500">
          Drag a photo to rearrange the order.
        </p>
      )}
      <div className="flex flex-wrap items-start gap-3">
        {refs.map((r) => {
          const url = urlOf(r);
          const k = refKey(r);
          const isDragging = dragging !== null && refKey(dragging) === k;
          const droppable =
            dragging !== null && refKey(dragging) !== k && canDrop(dragging, r);
          const isOver = droppable && over === k;

          return (
            <div
              key={k}
              className="w-36"
              onDragOver={(e) => {
                if (!droppable) return;
                e.preventDefault();
                setOver(k);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragging && droppable) onReorder?.(dragging, r);
                endDrag();
              }}
            >
              {/* Only the photo is draggable, so the caption input still
                  works normally (typing / selecting text). */}
              <div
                draggable={Boolean(onReorder)}
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", k);
                  setDragging(r);
                }}
                onDragEnd={endDrag}
                className={`relative h-24 w-36 overflow-hidden rounded-lg bg-white ring-1 transition ${
                  onReorder ? "cursor-grab active:cursor-grabbing" : ""
                } ${isDragging ? "opacity-40" : ""} ${
                  isOver ? "ring-2 ring-[#0b5a32]" : "ring-black/10"
                }`}
              >
                {url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={url}
                    alt=""
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                )}
                <button
                  type="button"
                  onClick={() => onRemove(r)}
                  title="Remove this photo"
                  aria-label="Remove this photo"
                  className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white hover:bg-red-600"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <input
                type="text"
                maxLength={150}
                value={captionOf(r)}
                onChange={(e) => onCaption(r, e.target.value)}
                placeholder="Short description…"
                aria-label="Photo description"
                className="mt-1.5 w-full rounded-md border border-gray-200 bg-white px-2 py-1 text-xs text-gray-800 placeholder:text-gray-400 focus:border-gray-500 focus:outline-none"
              />
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-gray-300 bg-white text-[11px] font-medium text-gray-500 hover:border-[#0b5a32] hover:text-[#0b5a32]"
        >
          <ImagePlus className="h-5 w-5" />
          Add photos
        </button>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []);
            e.target.value = ""; // allow re-picking the same file
            if (picked.length > 0) onAdd(picked);
          }}
        />
      </div>
    </div>
  );
}

const STYLE_LABELS: Record<TextKind, string> = {
  p: "Normal text",
  h2: "Big heading",
  quote: "Highlighted quote",
};

function PartCard({
  part,
  index,
  total,
  urlOf,
  captionOf,
  onCaption,
  onText,
  onKind,
  onLayout,
  onAddPhotos,
  onRemovePhoto,
  onReorderPhotos,
  onMove,
  onDelete,
  onAddBelow,
}: {
  part: Part;
  index: number;
  total: number;
  urlOf: (r: Ref) => string | null;
  captionOf: (r: Ref) => string;
  onCaption: (r: Ref, text: string) => void;
  onText: (t: string) => void;
  onKind: (k: TextKind) => void;
  onLayout: (l: Layout) => void;
  onAddPhotos: (files: File[]) => void;
  onRemovePhoto: (r: Ref) => void;
  onReorderPhotos: (from: Ref, to: Ref) => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
  onAddBelow: () => void;
}) {
  const link =
    "rounded-md px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-gray-800">
            Part {index + 1}
          </span>
          <select
            value={part.kind}
            onChange={(e) => onKind(e.target.value as TextKind)}
            aria-label="Text style"
            className="rounded-md border border-gray-200 bg-white px-2 py-1 text-xs text-gray-700"
          >
            {(Object.keys(STYLE_LABELS) as TextKind[]).map((k) => (
              <option key={k} value={k}>
                {STYLE_LABELS[k]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center">
          <button
            type="button"
            className={link}
            disabled={index === 0}
            onClick={() => onMove(-1)}
          >
            ↑ Move up
          </button>
          <button
            type="button"
            className={link}
            disabled={index === total - 1}
            onClick={() => onMove(1)}
          >
            ↓ Move down
          </button>
          <button
            type="button"
            className={`${link} text-red-600 hover:bg-red-50`}
            onClick={onDelete}
          >
            Delete
          </button>
        </div>
      </div>

      <textarea
        rows={part.kind === "h2" ? 1 : part.kind === "quote" ? 2 : 4}
        className={`${input} ${part.kind === "h2" ? "font-semibold" : ""} ${
          part.kind === "quote" ? "italic" : ""
        }`}
        value={part.text}
        onChange={(e) => onText(e.target.value)}
        placeholder={
          part.kind === "h2"
            ? "Type the heading here"
            : part.kind === "quote"
              ? "Type the quote here"
              : "Type the paragraph here"
        }
      />

      <div className="mt-3 rounded-lg bg-gray-50 p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-gray-600">
            Photos shown under this paragraph (optional)
          </p>
          {part.refs.length > 0 && (
            <div
              role="radiogroup"
              aria-label="Photo layout"
              className="flex overflow-hidden rounded-md border border-gray-200 bg-white text-xs font-medium"
            >
              {(["full", "gallery"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  role="radio"
                  aria-checked={part.layout === l}
                  onClick={() => onLayout(l)}
                  className={`px-2.5 py-1 ${
                    part.layout === l
                      ? "bg-gray-900 text-white"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  {l === "full" ? "Full size" : "Gallery"}
                </button>
              ))}
            </div>
          )}
        </div>
        <PhotoStrip
          refs={part.refs}
          urlOf={urlOf}
          captionOf={captionOf}
          onCaption={onCaption}
          onAdd={onAddPhotos}
          onRemove={onRemovePhoto}
          onReorder={onReorderPhotos}
        />
      </div>

      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={onAddBelow}
          className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Add another paragraph below
        </button>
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
