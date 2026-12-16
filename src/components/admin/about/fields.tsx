// components/admin/about/fields.tsx
"use client";

import type { FieldConfig, FormValues } from "@/types/about";
import { ImageField } from "./image-field";

const inputCls =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#0b5a32] focus:outline-none focus:ring-2 focus:ring-[#0b5a32]/20 disabled:bg-gray-50 disabled:text-gray-500";

function defaultFor(f: FieldConfig): FormValues[string] {
  if (f.default !== undefined) return f.default;
  if (f.type === "switch") return false;
  if (f.type === "number") return null;
  return "";
}

/** Builds form values for the given fields from a backend record. */
export function pickValues(
  fields: FieldConfig[],
  source: Record<string, unknown>,
): FormValues {
  const out: FormValues = {};
  for (const f of fields) {
    const v = source[f.name];
    out[f.name] = v === undefined ? defaultFor(f) : (v as FormValues[string]);
  }
  return out;
}

export const buildDefaults = (fields: FieldConfig[]) => pickValues(fields, {});

export function cleanValues(fields: FieldConfig[], values: FormValues) {
  const out: FormValues = {};
  for (const f of fields) {
    const v = values[f.name];
    out[f.name] = typeof v === "string" ? v.trim() : v;
  }
  return out;
}

export function validate(fields: FieldConfig[], values: FormValues) {
  const errors: Record<string, string> = {};
  for (const f of fields) {
    const v = values[f.name];
    const empty = v === null || v === undefined || String(v).trim() === "";
    if (f.required && empty) {
      errors[f.name] = `${f.label} is required.`;
    } else if (f.type === "email" && !empty && !String(v).includes("@")) {
      errors[f.name] = "Enter a valid email address.";
    }
  }
  return errors;
}

type GridProps = {
  fields: FieldConfig[];
  values: FormValues;
  errors: Record<string, string>;
  onChange: (name: string, value: FormValues[string]) => void;
  disabled?: boolean;
};

export function FieldGrid({
  fields,
  values,
  errors,
  onChange,
  disabled,
}: GridProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => {
        const id = `about-field-${f.name}`;
        const value = values[f.name];
        const span = f.full || f.type === "textarea" ? "sm:col-span-2" : "";

        return (
          <div key={f.name} className={span}>
            {f.type === "switch" ? (
              <div className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2.5">
                <span className="text-sm font-medium text-gray-700">
                  {f.label}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(value)}
                  aria-label={f.label}
                  disabled={disabled}
                  onClick={() => onChange(f.name, !value)}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    value ? "bg-[#0b5a32]" : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      value ? "translate-x-5" : ""
                    }`}
                  />
                </button>
              </div>
            ) : (
              <>
                <label
                  htmlFor={id}
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  {f.label}
                  {f.required && <span className="text-red-500"> *</span>}
                </label>

                {f.type === "image" ? (
                  <ImageField
                    id={id}
                    value={String(value ?? "")}
                    disabled={disabled}
                    onChange={(path) => onChange(f.name, path)}
                  />
                ) : f.type === "textarea" ? (
                  <textarea
                    id={id}
                    rows={f.rows ?? 3}
                    value={String(value ?? "")}
                    placeholder={f.placeholder}
                    disabled={disabled}
                    onChange={(e) => onChange(f.name, e.target.value)}
                    className={inputCls}
                  />
                ) : f.type === "select" ? (
                  <select
                    id={id}
                    value={String(value ?? "")}
                    disabled={disabled}
                    onChange={(e) => onChange(f.name, e.target.value)}
                    className={inputCls}
                  >
                    {f.options?.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : f.type === "number" ? (
                  <input
                    id={id}
                    type="number"
                    step={f.step ?? 1}
                    value={
                      value === null || value === undefined ? "" : String(value)
                    }
                    placeholder={f.placeholder}
                    disabled={disabled}
                    onChange={(e) =>
                      onChange(
                        f.name,
                        e.target.value === "" ? null : Number(e.target.value),
                      )
                    }
                    className={inputCls}
                  />
                ) : (
                  <>
                    <input
                      id={id}
                      type={f.type === "email" ? "email" : "text"}
                      list={f.suggestions ? `${id}-list` : undefined}
                      value={String(value ?? "")}
                      placeholder={f.placeholder}
                      disabled={disabled}
                      onChange={(e) => onChange(f.name, e.target.value)}
                      className={inputCls}
                    />
                    {f.suggestions && (
                      <datalist id={`${id}-list`}>
                        {f.suggestions.map((s) => (
                          <option key={s} value={s} />
                        ))}
                      </datalist>
                    )}
                  </>
                )}
              </>
            )}

            {f.help && <p className="mt-1 text-xs text-gray-500">{f.help}</p>}
            {errors[f.name] && (
              <p className="mt-1 text-xs text-red-600">{errors[f.name]}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
