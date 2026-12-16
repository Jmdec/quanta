// types/about.ts
export type FormValues = Record<string, string | number | boolean | null>;

/** A row coming back from the backend (always has an id). */
export type Row = FormValues & { id: number };

export type FieldType =
  | "text"
  | "email"
  | "textarea"
  | "number"
  | "select"
  | "image"
  | "switch";

export type FieldConfig = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  help?: string;
  options?: { value: string; label: string }[]; // select
  suggestions?: string[]; // text input with autocomplete hints
  rows?: number; // textarea
  step?: number; // number
  full?: boolean; // span both columns
  default?: string | number | boolean | null;
};

export type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};
