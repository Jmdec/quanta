// components/admin/about/image-field.tsx
"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { aboutFetch } from "@/lib/about-api";
import { getImageUrl } from "@/lib/image-url";

const MAX_MB = 5;

type Props = {
  id: string;
  value: string; // stored path, e.g. "about/abc123.png" ("" = use the default image)
  disabled?: boolean;
  onChange: (path: string) => void;
};

export function ImageField({ id, value, disabled, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const url = value ? getImageUrl(value) : null;

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file (PNG, JPG or WebP).");
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      toast.error(`Image must be ${MAX_MB} MB or smaller.`);
      return;
    }

    setUploading(true);
    try {
      const form = new FormData();
      form.append("image", file);
      const data = await aboutFetch<{ path: string }>("upload", {
        method: "POST",
        body: form,
      });
      onChange(data.path);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to upload image",
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="rounded-lg border border-gray-200 p-3">
      <div className="flex h-36 items-center justify-center overflow-hidden rounded-md bg-gray-100">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="h-full w-full object-contain" />
        ) : (
          <span className="text-xs text-gray-400">Using the default image</span>
        )}
      </div>

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        disabled={disabled || uploading}
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={disabled || uploading}
          onClick={() => inputRef.current?.click()}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          {uploading ? "Uploading…" : value ? "Replace image" : "Upload image"}
        </button>
        {value && (
          <button
            type="button"
            disabled={disabled || uploading}
            onClick={() => onChange("")}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            Remove
          </button>
        )}
      </div>
    </div>
  );
}
