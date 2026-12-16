// components/admin/about/config.ts
import type { FieldConfig } from "@/types/about";

/**
 * Every About section is described here. To add or rename a field,
 * edit it in one place: the form, the table and validation follow.
 * Field names are the column names the Laravel backend should use.
 */

const common: FieldConfig[] = [
  {
    name: "sort_order",
    label: "Display order",
    type: "number",
    default: 0,
    help: "Lower numbers appear first.",
  },
  { name: "is_active", label: "Published", type: "switch", default: true },
];

/* ---------- Single-record content (settings) ---------- */

export const heroTextFields: FieldConfig[] = [
  {
    name: "hero_title",
    label: "Headline",
    type: "textarea",
    required: true,
    rows: 3,
    placeholder:
      "A closer look at the people, purpose, and progress behind Quanta.",
  },
  {
    name: "hero_copy",
    label: "Intro text",
    type: "textarea",
    required: true,
    rows: 3,
  },
];

export const heroImageFields: FieldConfig[] = [
  {
    name: "hero_image",
    label: "Photo (in the card)",
    type: "image",
    help: "Landscape works best, at least 1400px wide. Remove it to use the default photo.",
  },
  {
    name: "hero_image_alt",
    label: "Photo description",
    type: "text",
    placeholder: "Quanta Paper technicians operating a converting line",
    help: "Read by screen readers and search engines.",
    full: true,
  },
];



export const missionFields: FieldConfig[] = [
  {
    name: "vision",
    label: "Our vision",
    type: "textarea",
    required: true,
    rows: 4,
  },
  {
    name: "mission",
    label: "Our mission",
    type: "textarea",
    required: true,
    rows: 4,
  },
];

export const mainEmailFields: FieldConfig[] = [
  {
    name: "general_email",
    label: "Main customer email",
    type: "email",
    required: true,
    placeholder: "wecare@quantapaper.com",
    full: true,
  },
];

/* ---------- Collections ---------- */

export const milestoneFields: FieldConfig[] = [
  {
    name: "tag",
    label: "Label",
    type: "text",
    required: true,
    placeholder: "2003 / Our beginning",
    full: true,
  },
  { name: "title", label: "Title", type: "text", required: true, full: true },
  {
    name: "copy",
    label: "Description",
    type: "textarea",
    required: true,
    rows: 4,
  },
  ...common,
];

export const specFields: FieldConfig[] = [
  {
    name: "value",
    label: "Value",
    type: "text",
    required: true,
    placeholder: "1,000+",
  },
  {
    name: "label",
    label: "Label",
    type: "text",
    required: true,
    placeholder: "Workforce",
  },
  ...common,
];

export const valueFields: FieldConfig[] = [
  {
    name: "name",
    label: "Value name",
    type: "text",
    required: true,
    placeholder: "Integrity",
  },
  {
    name: "caption",
    label: "Short caption",
    type: "text",
    required: true,
    placeholder: "Responsibility & Accountability",
  },
  {
    name: "description",
    label: "Hover description",
    type: "textarea",
    required: true,
    rows: 4,
    help: "Shown when a visitor hovers the value.",
  },
  ...common,
];

export const placeFields: FieldConfig[] = [
  {
    name: "tag",
    label: "Type",
    type: "text",
    required: true,
    placeholder: "Paper Mill",
  },
  {
    name: "title",
    label: "Place name",
    type: "text",
    required: true,
    placeholder: "Mabalacat, Pampanga",
  },
  {
    name: "address",
    label: "Address",
    type: "textarea",
    required: true,
    rows: 3,
    help: "One line per row.",
  },
  {
    name: "note",
    label: "Short note",
    type: "text",
    placeholder: "Where the paper is made",
    full: true,
  },
  ...common,
];

export const phoneFields: FieldConfig[] = [
  {
    name: "type",
    label: "Group",
    type: "select",
    required: true,
    default: "landline",
    options: [
      { value: "landline", label: "Landline" },
      { value: "mobile", label: "Mobile / Fax" },
    ],
  },
  {
    name: "label",
    label: "Label (optional)",
    type: "text",
    placeholder: "Globe, Sun, Fax…",
    suggestions: ["Globe", "Sun", "Mobile", "Fax"],
  },
  {
    name: "number",
    label: "Number",
    type: "text",
    required: true,
    placeholder: "(02) 533-9250",
    full: true,
  },
  ...common,
];

export const contactFields: FieldConfig[] = [
  {
    name: "label",
    label: "Department",
    type: "text",
    required: true,
    placeholder: "Consumer Sales",
  },
  { name: "email", label: "Email", type: "email", required: true },
  ...common,
];

export const centerFields: FieldConfig[] = [
  {
    name: "group",
    label: "Group",
    type: "text",
    required: true,
    suggestions: [
      "Visayas / Distribution Centers",
      "Mindanao / Branches",
      "Luzon / Distribution Centers",
    ],
    help: "Centers with the same group name are listed together.",
    full: true,
  },
  {
    name: "name",
    label: "Name",
    type: "text",
    required: true,
    placeholder: "Cebu Distribution Center",
    full: true,
  },
  {
    name: "address",
    label: "Address",
    type: "textarea",
    required: true,
    rows: 3,
  },
  {
    name: "pin_x",
    label: "Map pin: left (%)",
    type: "number",
    step: 0.1,
    placeholder: "69.9",
    help: "0–100. Leave blank for no pin.",
  },
  {
    name: "pin_y",
    label: "Map pin: top (%)",
    type: "number",
    step: 0.1,
    placeholder: "42.5",
  },
  ...common,
];
