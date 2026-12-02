"use client";

import { useState } from "react";
import { Loader2, Plus, X } from "lucide-react";
import {
  DEPARTMENTS,
  JobListing,
  JobListingFormValues,
  JobListingSection,
} from "@/types/job-listing";
import { BulletListField } from "@/components/admin/bullet-list-field";

interface JobListingFormDialogProps {
  open: boolean;
  initialData?: JobListing | null;
  isSubmitting?: boolean;
  onCancel: () => void;
  onSubmit: (values: JobListingFormValues) => void;
}

const emptyValues: JobListingFormValues = {
  title: "",
  slug: "",
  location: "",
  department: DEPARTMENTS[0],
  job_summary: "",
  sections: [],
  is_active: true,
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

// Strips fully-blank rows before saving so empty bullets don't get persisted.
function cleanList(items: string[]): string[] {
  return items.map((i) => i.trim()).filter((i) => i.length > 0);
}

function legacySectionsFrom(initialData: JobListing): JobListingSection[] {
  const legacyFields: [string, string[] | undefined][] = [
    ["Key Responsibilities", initialData.key_responsibilities],
    ["Education", initialData.education],
    ["Work Experience", initialData.work_experience],
    ["Competencies and Skills", initialData.competencies_skills],
  ];

  return legacyFields.flatMap(([title, items]) =>
    items?.length ? [{ title, items: [...items] }] : [],
  );
}

function initialValuesFrom(
  initialData: JobListing | null | undefined,
): JobListingFormValues {
  if (!initialData) return emptyValues;
  return {
    title: initialData.title,
    slug: initialData.slug,
    location: initialData.location,
    department: initialData.department,
    job_summary: initialData.job_summary ?? "",
    sections:
      initialData.sections?.length > 0
        ? initialData.sections.map((section) => ({
            title: section.title,
            items: [...section.items],
          }))
        : legacySectionsFrom(initialData),
    is_active: initialData.is_active ?? true,
  };
}

function cleanSections(sections: JobListingSection[]): JobListingSection[] {
  return sections
    .map((section) => ({
      title: section.title.trim(),
      items: cleanList(section.items),
    }))
    .filter((section) => section.title !== "" || section.items.length > 0);
}

const fieldClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500";

export function JobListingFormDialog({
  open,
  initialData,
  isSubmitting = false,
  onCancel,
  onSubmit,
}: JobListingFormDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white text-gray-900 shadow-xl">
        {/* Keying by which listing is being edited (or "new") means this
            inner form always mounts with state derived fresh from
            initialData — no effect is needed to "reset" it afterwards,
            which is what was tripping the set-state-in-effect rule. */}
        <JobListingForm
          key={initialData?.id ?? initialData?.slug ?? "new"}
          initialData={initialData}
          isSubmitting={isSubmitting}
          onCancel={onCancel}
          onSubmit={onSubmit}
        />
      </div>
    </div>
  );
}

function JobListingForm({
  initialData,
  isSubmitting,
  onCancel,
  onSubmit,
}: Omit<JobListingFormDialogProps, "open">) {
  const [values, setValues] = useState<JobListingFormValues>(() =>
    initialValuesFrom(initialData),
  );
  const [slugTouched, setSlugTouched] = useState(Boolean(initialData));

  const isEditing = Boolean(initialData);

  function handleTitleChange(title: string) {
    setValues((prev) => ({
      ...prev,
      title,
      slug: slugTouched ? prev.slug : slugify(title),
    }));
  }

  function updateSection(index: number, patch: Partial<JobListingSection>) {
    setValues((prev) => ({
      ...prev,
      sections: prev.sections.map((section, i) =>
        i === index ? { ...section, ...patch } : section,
      ),
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      ...values,
      sections: cleanSections(values.sections),
    });
  }

  return (
    <>
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-4">
        <h2 className="text-lg font-semibold text-gray-900">
          {isEditing ? "Edit Job Listing" : "New Job Listing"}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          className="text-gray-500 hover:text-gray-700"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-800">
            Title
          </label>
          <input
            required
            type="text"
            value={values.title}
            onChange={(e) => handleTitleChange(e.target.value)}
            className={fieldClass}
            placeholder="e.g. Business Control"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-800">
            Slug
          </label>
          <input
            required
            type="text"
            value={values.slug}
            onChange={(e) => {
              setSlugTouched(true);
              setValues((prev) => ({
                ...prev,
                slug: slugify(e.target.value),
              }));
            }}
            className={`${fieldClass} font-mono`}
            placeholder="business-control"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-800">
              Location
            </label>
            <input
              required
              type="text"
              value={values.location}
              onChange={(e) =>
                setValues((prev) => ({ ...prev, location: e.target.value }))
              }
              className={fieldClass}
              placeholder="e.g. Cebu"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-800">
              Department
            </label>
            <select
              value={values.department}
              onChange={(e) =>
                setValues((prev) => ({
                  ...prev,
                  department: e.target
                    .value as JobListingFormValues["department"],
                }))
              }
              className={fieldClass}
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-800">
            Job Summary
          </label>
          <textarea
            rows={4}
            value={values.job_summary}
            onChange={(e) =>
              setValues((prev) => ({ ...prev, job_summary: e.target.value }))
            }
            className={`${fieldClass} leading-relaxed`}
            placeholder="Responsible for monitoring and improving the company's financial and operational performance…"
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-gray-800">
              Job details sections
            </h3>
            <button
              type="button"
              onClick={() =>
                setValues((prev) => ({
                  ...prev,
                  sections: [...prev.sections, { title: "", items: [""] }],
                }))
              }
              className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100"
            >
              <Plus className="h-3.5 w-3.5" />
              Add section
            </button>
          </div>
          {values.sections.map((section, index) => (
            <div
              key={index}
              className="space-y-3 rounded-xl border border-gray-200 p-4"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required={section.items.some((item) => item.trim() !== "")}
                  value={section.title}
                  onChange={(e) =>
                    updateSection(index, { title: e.target.value })
                  }
                  className={fieldClass}
                  placeholder="Section title, e.g. Responsibilities"
                  aria-label={`Section ${index + 1} title`}
                />
                <button
                  type="button"
                  onClick={() =>
                    setValues((prev) => ({
                      ...prev,
                      sections: prev.sections.filter((_, i) => i !== index),
                    }))
                  }
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-red-600"
                  aria-label={`Remove section ${index + 1}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <BulletListField
                label="Items"
                items={section.items}
                onChange={(items) => updateSection(index, { items })}
                placeholder="Add a job detail…"
              />
            </div>
          ))}
        </div>

        <label className="flex items-center gap-2 text-sm text-gray-800">
          <input
            type="checkbox"
            checked={values.is_active}
            onChange={(e) =>
              setValues((prev) => ({ ...prev, is_active: e.target.checked }))
            }
            className="h-4 w-4 rounded border-gray-300"
          />
          Published (visible on the careers page)
        </label>

        <div className="sticky bottom-0 flex justify-end gap-2 border-t border-gray-100 bg-white pt-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? "Save changes" : "Create listing"}
          </button>
        </div>
      </form>
    </>
  );
}
