"use client";

import { FormEvent, useEffect, useState } from "react";
import { getRemoteImageUrl } from "@/lib/image-url";
import type { PromoBanner } from "@/types/promo-banner";

// Kept under Vercel's 4.5 MB request limit, leaving room for the other fields.
const MAX_BYTES = 4300 * 1024; // same as max:4300 in Laravel
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const RATIO = 1920 / 670;

const input =
  "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900";

// ISO (UTC) -> value for <input type="datetime-local">
function toLocal(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

type Props = {
  initialData: PromoBanner | null;
  isSubmitting: boolean;
  onCancel: () => void;
  onSubmit: (data: FormData) => void;
};

// Mounted only while open, so state starts fresh every time.
export function PromoBannerFormDialog({
  initialData,
  isSubmitting,
  onCancel,
  onSubmit,
}: Props) {
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [link, setLink] = useState(initialData?.link_url ?? "");
  const [interval, setIntervalMinutes] = useState(
    initialData?.interval_minutes ?? 5,
  );
  const [startsAt, setStartsAt] = useState(
    toLocal(initialData?.starts_at ?? null),
  );
  const [endsAt, setEndsAt] = useState(toLocal(initialData?.ends_at ?? null));
  const [active, setActive] = useState(initialData?.is_active ?? true);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [error, setError] = useState("");

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  function pick(next: File | undefined) {
    setFile(null);
    setPreview("");
    setSize(null);
    setError("");
    if (!next) return;
    if (!TYPES.includes(next.type))
      return setError("Use a JPG, PNG or WebP image.");
    if (next.size > MAX_BYTES)
      return setError(
        `File is ${(next.size / 1048576).toFixed(2)} MB. Compress it to 4.19 MB or less.`,
      );
    setFile(next);
    setPreview(URL.createObjectURL(next));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!initialData && !file) return setError("Choose a banner image.");
    if (startsAt && endsAt && endsAt <= startsAt)
      return setError("End must be after start.");
    const data = new FormData();
    data.append("title", title.trim());
    data.append("link_url", link.trim());
    data.append("interval_minutes", String(interval));
    data.append("starts_at", startsAt ? new Date(startsAt).toISOString() : "");
    data.append("ends_at", endsAt ? new Date(endsAt).toISOString() : "");
    data.append("is_active", active ? "1" : "0");
    if (file) data.append("image", file);
    onSubmit(data);
  }

  const shown =
    preview || (initialData ? getRemoteImageUrl(initialData.image) : "");
  const warn =
    size &&
    (size.w > 3000 ||
      size.w < 1200 ||
      Math.abs(size.w / size.h - RATIO) > 0.15);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={submit}
        className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 text-sm text-gray-700"
      >
        <h2 className="text-lg font-semibold text-gray-900">
          {initialData ? "Edit banner" : "New banner"}
        </h2>

        <label className="block">
          Title (also used as the image description)
          <input
            required
            maxLength={150}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={input}
          />
        </label>

        <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs">
          <p className="font-medium text-gray-900">Image guide</p>
          <ul className="mt-1 list-disc space-y-1 pl-4">
            <li>Best size: 1920 × 670 px (wide, about 2.87:1).</li>
            <li>WebP or JPG preferred, PNG accepted. Maximum 4.19 MB.</li>
            <li>
              Use large text. On phones the banner is only about 115–140 px
              tall.
            </li>
            <li>Keep the top right corner clear for the close button.</li>
          </ul>
        </div>

        <label className="block">
          Banner image {initialData && "(leave empty to keep the current one)"}
          <input
            type="file"
            accept={TYPES.join(",")}
            onChange={(e) => pick(e.target.files?.[0])}
            className={input}
          />
        </label>

        {shown && (
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={shown}
              alt="Banner preview"
              onLoad={(e) =>
                setSize({
                  w: e.currentTarget.naturalWidth,
                  h: e.currentTarget.naturalHeight,
                })
              }
              className="w-full rounded-lg border border-gray-200"
            />
            {size && (
              <p
                className={`mt-1 text-xs ${warn ? "text-amber-700" : "text-gray-500"}`}
              >
                {size.w} × {size.h} px
                {file && `, ${(file.size / 1048576).toFixed(2)} MB`}
                {warn && ". This differs from the recommended 1920 × 670."}
              </p>
            )}
          </div>
        )}
        {error && (
          <p role="alert" className="text-red-600">
            {error}
          </p>
        )}

        <label className="block">
          Link when clicked (optional)
          <input
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://www.tissuemarket.com"
            className={input}
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-3">
          <label>
            Show again after (minutes)
            <input
              type="number"
              min={1}
              max={10080}
              required
              value={interval}
              onChange={(e) => setIntervalMinutes(Number(e.target.value))}
              className={input}
            />
          </label>
          <label>
            Start (optional)
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className={input}
            />
          </label>
          <label>
            End (optional)
            <input
              type="datetime-local"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className={input}
            />
          </label>
        </div>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          Published
        </label>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-lg border border-gray-300 px-4 py-2"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-gray-900 px-4 py-2 text-white disabled:opacity-50"
          >
            {isSubmitting ? "Saving…" : "Save banner"}
          </button>
        </div>
      </form>
    </div>
  );
}
