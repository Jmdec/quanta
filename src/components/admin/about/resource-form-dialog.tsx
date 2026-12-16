// components/admin/about/resource-form-dialog.tsx
"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { FieldConfig, FormValues } from "@/types/about";
import { FieldGrid, cleanValues, validate } from "./fields";

type Props = {
  title: string;
  fields: FieldConfig[];
  initialValues: FormValues;
  isSubmitting: boolean;
  onSubmit: (values: FormValues) => void;
  onCancel: () => void;
};

// Mount this only while open and give it a `key` per record,
// so state starts fresh each time.
export function ResourceFormDialog({
  title,
  fields,
  initialValues,
  isSubmitting,
  onSubmit,
  onCancel,
}: Props) {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isSubmitting, onCancel]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const found = validate(fields, values);
    setErrors(found);
    if (Object.keys(found).length === 0) onSubmit(cleanValues(fields, values));
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[90vh] w-full max-w-xl flex-col rounded-2xl bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            aria-label="Close"
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5">
          <FieldGrid
            fields={fields}
            values={values}
            errors={errors}
            disabled={isSubmitting}
            onChange={(name, value) =>
              setValues((v) => ({ ...v, [name]: value }))
            }
          />
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-100 px-6 py-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60"
          >
            {isSubmitting ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
