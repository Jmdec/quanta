"use client";

import { useId, useState, type FormEvent } from "react";
import { UploadCloud } from "lucide-react";
import type { Job } from "@/lib/jobs-data";

// NEXT_PUBLIC_API_URL is only the base URL of the Laravel app
// (e.g. http://localhost:8000); the route path is appended here.
const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
const APPLY_ENDPOINT = `${API_URL}/api/careers/apply`;
const MAX_CV_BYTES = 16 * 1024 * 1024;
const APPLY_TIMEOUT_MS = 120_000;
const ALLOWED_EXT = [".odf", ".pdf", ".doc", ".docx"];

type Status = "idle" | "sending" | "sent" | "error";
type ApplyResponse = {
  success?: boolean;
  message?: string;
  errors?: Record<string, string[]>;
};

export function JobApplicationForm({
  job,
}: {
  job: Pick<Job, "title" | "slug" | "location">;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);

  function handleCvChange(file: File | null) {
    setMessage("");
    if (!file) {
      setCvFile(null);
      return;
    }

    const extension = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
    if (!ALLOWED_EXT.includes(extension)) {
      setCvFile(null);
      setStatus("error");
      setMessage("Please upload your CV as .odf, .pdf, .doc, or .docx.");
      return;
    }
    if (file.size > MAX_CV_BYTES) {
      setCvFile(null);
      setStatus("error");
      setMessage("Your CV is larger than 16 MB. Please upload a smaller file.");
      return;
    }

    setCvFile(file);
    setStatus("idle");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!cvFile) {
      setStatus("error");
      setMessage("Please upload your CV before submitting.");
      return;
    }

    const formData = new FormData(form);
    formData.set("position", job.title);
    formData.set("location", job.location);
    formData.set("job_slug", job.slug);
    formData.set("cv", cvFile);

    setStatus("sending");
    setMessage("");
    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      APPLY_TIMEOUT_MS,
    );

    try {
      const response = await fetch(APPLY_ENDPOINT, {
        method: "POST",
        body: formData,
        // Makes Laravel return JSON (422 + errors) instead of a redirect.
        // Don't set Content-Type: the browser adds the multipart boundary.
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      const data: ApplyResponse | null = await response
        .json()
        .catch(() => null);

      if (!response.ok || data?.success === false) {
        const firstError = data?.errors
          ? Object.values(data.errors).flat()[0]
          : undefined;
        throw new Error(firstError || data?.message || String(response.status));
      }

      form.reset();
      setCvFile(null);
      setStatus("sent");
      setMessage(
        "Application sent. Our HR team will contact you if your profile matches the role.",
      );
    } catch (err) {
      setStatus("error");
      if (controller.signal.aborted) {
        setMessage(
          "This is taking longer than expected, and we couldn’t confirm whether your application was received. Please contact careers@quantapaper.com before trying again.",
        );
        return;
      }

      const detail =
        err instanceof Error && !/^\d+$/.test(err.message) ? err.message : "";
      setMessage(
        detail ||
          "We couldn’t send your application. Check your connection and try again, or email careers@quantapaper.com.",
      );
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  if (status === "sent") {
    return (
      <div className="rounded-2xl bg-[var(--mist)] p-8 text-center ring-1 ring-[var(--leaf)]/15">
        <h3 className="font-[var(--font-display)] text-xl italic text-[var(--forest-deep)]">
          Thank you for applying!
        </h3>
        <p className="mt-2 font-[var(--font-body)] text-sm text-[var(--ink)]/70">
          Our HR team will review your application for {job.title} and reach out
          if you&apos;re shortlisted.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="font-[var(--font-display)] text-2xl italic text-[var(--forest-deep)]">
        Job Application
      </h2>
      <p className="mt-2 font-[var(--font-body)] text-sm text-[var(--ink)]/70">
        Applying for: <span className="font-semibold">{job.title}</span>
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        <div className="grid gap-6 sm:grid-cols-3">
          <Field label="First Name" name="first_name" required />
          <Field label="Last Name" name="last_name" required />
          <Field label="Middle Name" name="middle_name" />
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Contact Number" name="phone" type="tel" required />
          <Field label="Email" name="email" type="email" required />
        </div>

        <FileField
          label="Upload your CV"
          hint="One file only. 16 MB limit. Allowed types: odf, pdf, doc, docx."
          accept=".odf,.pdf,.doc,.docx"
          fileName={cvFile?.name ?? null}
          onFileChange={handleCvChange}
        />

        <div className="rounded-lg bg-[var(--mist)] px-4 py-3 font-[var(--font-body)] text-sm text-[var(--ink)]/85">
          <p>
            Desired Position: <span className="font-semibold">{job.title}</span>
          </p>
          <p className="mt-1">
            Location: <span className="font-semibold">{job.location}</span>
          </p>
        </div>

        <button
          type="submit"
          disabled={status === "sending"}
          className="inline-flex items-center justify-center rounded-full bg-[var(--leaf)] px-8 py-3 font-[var(--font-body)] text-sm font-semibold text-[var(--forest-deep)] transition-transform hover:scale-[1.02]"
        >
          {status === "sending" ? "Sending…" : "Submit"}
        </button>
        <p
          role="status"
          aria-live="polite"
          className={`text-sm ${status === "error" ? "text-red-700" : "text-[var(--ink)]/70"}`}
        >
          {message}
        </p>
      </form>
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
}) {
  return (
    <label className="block">
      <span className="font-[var(--font-body)] text-sm font-medium text-[var(--ink)]/85">
        {label}
        {required ? <span className="text-[var(--kraft)]"> *</span> : null}
      </span>
      <input
        type={type}
        name={name}
        required={required}
        defaultValue={defaultValue}
        className="mt-2 w-full rounded-lg border border-[var(--leaf)]/25 bg-[var(--paper)] px-3 py-2 font-[var(--font-body)] text-sm text-[var(--ink)] outline-none transition-colors focus:border-[var(--forest)]"
      />
    </label>
  );
}

function FileField({
  label,
  hint,
  accept,
  fileName,
  onFileChange,
}: {
  label: string;
  hint: string;
  accept: string;
  fileName: string | null;
  onFileChange: (file: File | null) => void;
}) {
  const inputId = useId();

  return (
    <div>
      <span className="font-[var(--font-body)] text-sm font-medium text-[var(--ink)]/85">
        {label}
      </span>
      <label
        htmlFor={inputId}
        className="mt-2 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-[var(--leaf)]/40 bg-[var(--mist)] px-4 py-4 transition-colors hover:bg-[var(--leaf)]/10"
      >
        <UploadCloud className="h-5 w-5 shrink-0 text-[var(--forest)]" />
        <span className="font-[var(--font-body)] text-sm text-[var(--ink)]/70">
          {fileName ?? "Click to upload"}
        </span>
        <input
          id={inputId}
          name="cv"
          type="file"
          accept={accept}
          className="sr-only"
          onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
        />
      </label>
      <p className="mt-1.5 font-[var(--font-body)] text-xs text-[var(--ink)]/50">
        {hint}
      </p>
    </div>
  );
}
