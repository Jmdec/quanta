"use client";

import { useEffect, useState, type FormEvent } from "react";

// Laravel route: POST /api/v1/contact-submissions
// Base URL comes from NEXT_PUBLIC_API_URL (same variable used by the rest of the site).
const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

const CONTACT_ENDPOINT = `${API_URL}/api/v1/contact-submissions`;

const CONTACT_TIMEOUT_MS = 20_000;

// Shown in the dropdown and saved as the submission's "subject".
const TOPICS = [
  "General inquiry",
  "Product or customer support",
  "Business quotation",
  "Distribution opportunity",
  "Institutional sales",
  "Credit and collection",
  "Careers and HR",
];

const inputCls =
  "w-full rounded-lg border border-black/10 bg-[#fdfdf9] px-4 py-3.5 text-xs text-[#1f2623] outline-none placeholder:text-[#7a847f] focus:border-[#00a651] focus:ring-2 focus:ring-[#00a651]/20";
const labelCls = "mb-2 block text-xs font-bold text-[#12392a]";

type Status = "idle" | "sending" | "sent" | "error";

export function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [toastOpen, setToastOpen] = useState(false);

  // Auto-hide the toast after 6 seconds
  useEffect(() => {
    if (!toastOpen) return;
    const id = window.setTimeout(() => setToastOpen(false), 6000);
    return () => window.clearTimeout(id);
  }, [toastOpen]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);

    const topic = String(fd.get("topic") ?? TOPICS[0]);
    const company = String(fd.get("company") ?? "").trim();
    const phone = String(fd.get("phone") ?? "").trim();
    const body = String(fd.get("message") ?? "").trim();

    // contact_submissions has no company/phone columns, so they go at the top
    // of the message where the admin can still read them.
    const details = [
      company && `Company: ${company}`,
      phone && `Phone: ${phone}`,
    ]
      .filter(Boolean)
      .join("\n");

    const payload = {
      name: String(fd.get("name") ?? "").trim(),
      email: String(fd.get("email") ?? "").trim(),
      subject: topic,
      message: details ? `${details}\n\n${body}` : body,
    };

    setStatus("sending");
    setMessage("");
    setToastOpen(false);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      CONTACT_TIMEOUT_MS,
    );

    try {
      const res = await fetch(CONTACT_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!res.ok) {
        // Surface Laravel's first validation message when there is one
        const data = await res.json().catch(() => null);
        const first = data?.errors
          ? (Object.values(data.errors).flat()[0] as string | undefined)
          : data?.message;
        throw new Error(typeof first === "string" ? first : String(res.status));
      }

      form.reset();
      setStatus("sent");
      setMessage(
        "Inquiry sent. Our team will reply within one to two business days.",
      );
      setToastOpen(true);
    } catch (err) {
      setStatus("error");
      setToastOpen(true);
      if (controller.signal.aborted) {
        setMessage(
          "This is taking longer than expected, and we couldn’t confirm whether your inquiry was received. Please contact wecare@quantapaper.com before trying again.",
        );
        return;
      }

      const detail =
        err instanceof Error && !/^\d+$/.test(err.message) ? err.message : "";
      setMessage(
        detail ||
          "We couldn’t send your inquiry. Check your connection and try again, or email wecare@quantapaper.com.",
      );
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  return (
    <>
      {/* Toast */}
      {toastOpen && (status === "sent" || status === "error") && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-6 z-[100] w-[calc(100%-2rem)] max-w-md -translate-x-1/2"
        >
          <div
            className={`flex items-start gap-3 rounded-2xl px-5 py-4 text-white shadow-[0_18px_50px_-18px_rgba(0,0,0,0.45)] ${
              status === "sent" ? "bg-[#0b6b3a]" : "bg-[#b42318]"
            }`}
          >
            <span
              aria-hidden
              className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20 text-sm font-bold"
            >
              {status === "sent" ? "✓" : "!"}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">
                {status === "sent" ? "Inquiry sent" : "Couldn’t send inquiry"}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/90">
                {message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setToastOpen(false)}
              aria-label="Dismiss"
              className="text-lg leading-none text-white/80 hover:text-white"
            >
              ×
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-[20px] bg-white p-8 shadow-[0_24px_60px_-28px_rgba(15,74,44,0.35)] ring-1 ring-black/5"
      >
        <h2 className="text-xl font-bold tracking-[-0.02em] text-[#1f2623]">
          Send an inquiry
        </h2>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="topic" className={labelCls}>
              What are you contacting us about?
            </label>
            <select
              id="topic"
              name="topic"
              defaultValue={TOPICS[0]}
              className={inputCls}
            >
              {TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="name" className={labelCls}>
              Full name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              required
              maxLength={150}
              autoComplete="name"
              placeholder="Your name"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="company" className={labelCls}>
              Company / Organization (optional)
            </label>
            <input
              id="company"
              name="company"
              type="text"
              maxLength={150}
              autoComplete="organization"
              placeholder="Company name"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="email" className={labelCls}>
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="name@example.com"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="phone" className={labelCls}>
              Phone (optional)
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              maxLength={30}
              autoComplete="tel"
              placeholder="09XX XXX XXXX"
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="message" className={labelCls}>
              How can we help?
            </label>
            <textarea
              id="message"
              name="message"
              required
              rows={5}
              maxLength={3000}
              placeholder="Products needed, order volume, location, or other details..."
              className={`${inputCls} resize-y`}
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={status === "sending"}
              className="w-full rounded-full bg-[#00a651] px-8 py-4 text-xs font-bold text-white transition-colors hover:bg-[#008f45] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00a651]"
            >
              {status === "sending" ? "Sending…" : "Send inquiry ↗"}
            </button>

            {/* Inline message stays visible after the toast fades */}
            {message && (
              <p
                role="status"
                aria-live="polite"
                className={`mt-4 rounded-lg px-4 py-3 text-xs font-medium leading-relaxed ${
                  status === "error"
                    ? "bg-[#fef3f2] text-[#b42318]"
                    : "bg-[#e4f0e7] text-[#0f4a2c]"
                }`}
              >
                {message}
              </p>
            )}
          </div>
        </div>
      </form>
    </>
  );
}
