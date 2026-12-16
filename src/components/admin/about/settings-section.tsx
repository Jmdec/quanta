// components/admin/about/settings-section.tsx
"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { aboutFetch } from "@/lib/about-api";
import type { FieldConfig, FormValues } from "@/types/about";
import { FieldGrid, cleanValues, pickValues, validate } from "./fields";

type Props = {
  title: string;
  description?: string;
  fields: FieldConfig[];
};

/** Edits single-record content stored at /api/admin/about/settings. */
export function SettingsSection({ title, description, fields }: Props) {
  const [saved, setSaved] = useState<FormValues | null>(null);
  const [values, setValues] = useState<FormValues>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const data = await aboutFetch<Record<string, unknown>>("settings");
        if (ignore) return;
        const picked = pickValues(fields, data ?? {});
        setSaved(picked);
        setValues(picked);
      } catch (err) {
        if (!ignore) {
          toast.error(
            err instanceof Error ? err.message : "Failed to load content",
          );
        }
      }
    })();
    return () => {
      ignore = true;
    };
  }, [fields]);

  const dirty =
    saved !== null && JSON.stringify(saved) !== JSON.stringify(values);

  async function handleSave() {
    const found = validate(fields, values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setIsSaving(true);
    try {
      const clean = cleanValues(fields, values);
      await aboutFetch("settings", {
        method: "PUT",
        body: JSON.stringify(clean),
      });
      setSaved(clean);
      setValues(clean);
      toast.success("Changes saved.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save changes",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5">
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      {description && (
        <p className="mt-1 text-sm text-gray-500">{description}</p>
      )}

      <div className="mt-5">
        {saved === null ? (
          <div className="space-y-3" aria-busy="true">
            <div className="h-10 animate-pulse rounded-lg bg-gray-100" />
            <div className="h-24 animate-pulse rounded-lg bg-gray-100" />
          </div>
        ) : (
          <FieldGrid
            fields={fields}
            values={values}
            errors={errors}
            disabled={isSaving}
            onChange={(name, value) =>
              setValues((v) => ({ ...v, [name]: value }))
            }
          />
        )}
      </div>

      <div className="mt-5 flex justify-end gap-3">
        <button
          type="button"
          disabled={!dirty || isSaving}
          onClick={() => {
            if (saved) setValues(saved);
            setErrors({});
          }}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
        >
          Discard
        </button>
        <button
          type="button"
          disabled={!dirty || isSaving}
          onClick={handleSave}
          className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-40"
        >
          {isSaving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </section>
  );
}
