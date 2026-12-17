// File: app/admin/audit-logs/page.tsx
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";

import { cn } from "@/lib/utils";
import { navItems } from "@/components/admin/nav-items";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

// Calls the Next.js proxy (app/api/admin/...), which adds the token on the
// server — same pattern as /api/auth/me in hooks/use-auth.tsx.
async function apiGet<T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
): Promise<T> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "") qs.set(k, String(v));
  });
  const query = qs.toString();

  const res = await fetch(`/api${path}${query ? `?${query}` : ""}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}

type Values = Record<string, unknown> | null;

interface AuditLog {
  id: number;
  user_id: number | null;
  user_name: string | null;
  user_email: string | null;
  user_role: string | null;
  action: string;
  module: string;
  auditable_id: string | null;
  auditable_label: string | null;
  description: string | null;
  old_values: Values;
  new_values: Values;
  ip_address: string | null;
  user_agent: string | null;
  url: string | null;
  method: string | null;
  created_at: string;
}

interface Paginated {
  data: AuditLog[];
  current_page: number;
  last_page: number;
  total: number;
}

interface Filters {
  users: { user_id: number; user_name: string }[];
  modules: string[];
  actions: string[];
}

const ACTION_STYLE: Record<
  string,
  { label: string; verb: string; cls: string }
> = {
  created: {
    label: "Created",
    verb: "created",
    cls: "bg-emerald-100 text-emerald-800",
  },
  updated: { label: "Edited", verb: "edited", cls: "bg-sky-100 text-sky-800" },
  deleted: {
    label: "Deleted",
    verb: "deleted",
    cls: "bg-red-100 text-red-800",
  },
  force_deleted: {
    label: "Permanently deleted",
    verb: "permanently deleted",
    cls: "bg-red-200 text-red-900",
  },
  restored: {
    label: "Restored",
    verb: "restored",
    cls: "bg-amber-100 text-amber-800",
  },
  login: {
    label: "Login",
    verb: "logged in",
    cls: "bg-slate-100 text-slate-700",
  },
  logout: {
    label: "Logout",
    verb: "logged out",
    cls: "bg-slate-100 text-slate-700",
  },
  login_failed: {
    label: "Failed login",
    verb: "failed to log in",
    cls: "bg-orange-100 text-orange-800",
  },
};

const actionStyle = (a: string) =>
  ACTION_STYLE[a] ?? { label: a, verb: a, cls: "bg-slate-100 text-slate-700" };

// "news.view" -> { news: "News" }, so the module column uses sidebar names.
const MODULE_LABELS: Record<string, string> = Object.fromEntries(
  navItems.map((i) => [i.permission.split(".")[0], i.label]),
);
const moduleLabel = (m: string) =>
  MODULE_LABELS[m] ??
  m.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

const fmtValue = (v: unknown) => {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
};

const fieldName = (k: string) => k.replace(/_/g, " ");

const inputCls =
  "h-9 rounded-lg border border-forest/20 bg-white px-3 text-sm text-forest outline-none focus:border-[#00a651] focus:ring-1 focus:ring-[#00a651]";

export default function AuditLogsPage() {
  const [rows, setRows] = useState<AuditLog[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<Filters>({
    users: [],
    modules: [],
    actions: [],
  });
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [userId, setUserId] = useState("");
  const [action, setAction] = useState("");
  const [module, setModule] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [selected, setSelected] = useState<AuditLog | null>(null);

  useEffect(() => {
    apiGet<Filters>("/admin/audit-logs/filters")
      .then(setFilters)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  // Any filter change goes back to page 1.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, userId, action, module, dateFrom, dateTo]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiGet<Paginated>("/admin/audit-logs", {
        page,
        search: debouncedSearch,
        user_id: userId,
        action,
        module,
        date_from: dateFrom,
        date_to: dateTo,
      });
      setRows(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch {
      setError(
        "Couldn't load the audit logs. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, userId, action, module, dateFrom, dateTo]);

  useEffect(() => {
    load();
  }, [load]);

  const hasFilters = !!(
    search ||
    userId ||
    action ||
    module ||
    dateFrom ||
    dateTo
  );

  const clearFilters = () => {
    setSearch("");
    setUserId("");
    setAction("");
    setModule("");
    setDateFrom("");
    setDateTo("");
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-fraunces text-2xl text-forest">Audit Logs</h1>
        <p className="text-sm text-forest/60">
          Every create, edit and delete made by admins. Logs can&apos;t be
          changed or removed.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-forest/40" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search admin or record name"
            className={cn(inputCls, "w-64 pl-8")}
          />
        </div>

        <select
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          className={inputCls}
        >
          <option value="">All admins</option>
          {filters.users.map((u) => (
            <option key={u.user_id} value={u.user_id}>
              {u.user_name}
            </option>
          ))}
        </select>

        <select
          value={module}
          onChange={(e) => setModule(e.target.value)}
          className={inputCls}
        >
          <option value="">All pages</option>
          {filters.modules.map((m) => (
            <option key={m} value={m}>
              {moduleLabel(m)}
            </option>
          ))}
        </select>

        <select
          value={action}
          onChange={(e) => setAction(e.target.value)}
          className={inputCls}
        >
          <option value="">All actions</option>
          {filters.actions.map((a) => (
            <option key={a} value={a}>
              {actionStyle(a).label}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className={inputCls}
          aria-label="From date"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className={inputCls}
          aria-label="To date"
        />

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="h-9 px-2 text-sm text-forest/60 underline hover:text-forest"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-forest/10 bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-forest/10 bg-forest/[0.03] text-forest/70">
            <tr>
              <th className="px-4 py-3 font-medium">When</th>
              <th className="px-4 py-3 font-medium">Admin</th>
              <th className="px-4 py-3 font-medium">Action</th>
              <th className="px-4 py-3 font-medium">Page</th>
              <th className="px-4 py-3 font-medium">Record</th>
              <th className="px-4 py-3 font-medium">IP address</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-forest/50"
                >
                  Loading…
                </td>
              </tr>
            )}

            {!loading && error && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-red-600">
                  {error}
                </td>
              </tr>
            )}

            {!loading && !error && rows.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-forest/50"
                >
                  {hasFilters
                    ? "No logs match these filters. Try clearing some."
                    : "No admin activity recorded yet. Actions will appear here as admins make changes."}
                </td>
              </tr>
            )}

            {!loading &&
              !error &&
              rows.map((log) => {
                const a = actionStyle(log.action);
                return (
                  <tr
                    key={log.id}
                    onClick={() => setSelected(log)}
                    className="cursor-pointer border-b border-forest/5 last:border-0 hover:bg-forest/[0.03]"
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-forest/70">
                      {fmtDate(log.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-forest">
                        {log.user_name ?? "System"}
                      </p>
                      {log.user_role && (
                        <p className="text-xs capitalize text-forest/50">
                          {log.user_role}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-xs font-medium",
                          a.cls,
                        )}
                      >
                        {a.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-forest">
                      {moduleLabel(log.module)}
                    </td>
                    <td className="max-w-[260px] truncate px-4 py-3 text-forest/80">
                      {log.auditable_label ?? log.description ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-forest/60">
                      {log.ip_address ?? "—"}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm text-forest/60">
        <span>{total.toLocaleString()} entries</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => p - 1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-forest/20 disabled:opacity-40"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span>
            Page {page} of {lastPage}
          </span>
          <button
            type="button"
            disabled={page >= lastPage || loading}
            onClick={() => setPage((p) => p + 1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-forest/20 disabled:opacity-40"
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <DetailSheet log={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function DetailSheet({
  log,
  onClose,
}: {
  log: AuditLog | null;
  onClose: () => void;
}) {
  const diff = useMemo(() => {
    if (!log) return [];
    const keys = Array.from(
      new Set([
        ...Object.keys(log.old_values ?? {}),
        ...Object.keys(log.new_values ?? {}),
      ]),
    );
    return keys.map((k) => ({
      field: k,
      before: log.old_values?.[k],
      after: log.new_values?.[k],
    }));
  }, [log]);

  const a = log ? actionStyle(log.action) : null;

  return (
    <Sheet open={!!log} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto bg-white text-forest sm:max-w-xl [&>button]:text-forest"
      >
        {log && a && (
          <>
            <SheetHeader>
              <SheetTitle className="font-fraunces text-lg text-forest">
                Activity details
              </SheetTitle>
            </SheetHeader>

            <div className="space-y-5 px-4 pb-6">
              <p className="text-base leading-relaxed text-forest">
                <strong>{log.user_name ?? "System"}</strong> {a.verb}{" "}
                {log.auditable_label ? (
                  <>
                    <strong>&ldquo;{log.auditable_label}&rdquo;</strong> in{" "}
                  </>
                ) : (
                  "in "
                )}
                <strong>{moduleLabel(log.module)}</strong>.
              </p>

              <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-sm">
                <dt className="text-forest/50">When</dt>
                <dd className="text-forest">{fmtDate(log.created_at)}</dd>
                <dt className="text-forest/50">Admin</dt>
                <dd className="text-forest">
                  {log.user_name ?? "System"}
                  {log.user_email && (
                    <span className="text-forest/60"> · {log.user_email}</span>
                  )}
                </dd>
                {log.user_role && (
                  <>
                    <dt className="text-forest/50">Role</dt>
                    <dd className="capitalize text-forest">{log.user_role}</dd>
                  </>
                )}
                <dt className="text-forest/50">Record ID</dt>
                <dd className="text-forest">{log.auditable_id ?? "—"}</dd>
                <dt className="text-forest/50">IP address</dt>
                <dd className="text-forest">{log.ip_address ?? "—"}</dd>
                <dt className="text-forest/50">Request</dt>
                <dd className="break-all text-forest">
                  {log.method} {log.url}
                </dd>
                <dt className="text-forest/50">Device</dt>
                <dd className="break-words text-forest/80">
                  {log.user_agent ?? "—"}
                </dd>
              </dl>

              {log.description && (
                <p className="rounded-lg bg-forest/[0.04] p-3 text-sm text-forest">
                  {log.description}
                </p>
              )}

              {diff.length > 0 && (
                <div>
                  <h3 className="mb-2 text-sm font-medium text-forest">
                    {log.action === "updated"
                      ? "What changed"
                      : log.action === "created"
                        ? "Saved values"
                        : "Values at the time"}
                  </h3>
                  <div className="overflow-hidden rounded-lg border border-forest/10 text-sm">
                    <div
                      className={cn(
                        "grid gap-px bg-forest/10",
                        log.action === "updated"
                          ? "grid-cols-[110px_1fr_1fr]"
                          : "grid-cols-[110px_1fr]",
                      )}
                    >
                      <div className="bg-forest/[0.04] px-3 py-2 font-medium text-forest/70">
                        Field
                      </div>
                      {log.action === "updated" && (
                        <div className="bg-forest/[0.04] px-3 py-2 font-medium text-forest/70">
                          Before
                        </div>
                      )}
                      <div className="bg-forest/[0.04] px-3 py-2 font-medium text-forest/70">
                        {log.action === "updated" ? "After" : "Value"}
                      </div>

                      {diff.map((d) => (
                        <DiffRow key={d.field} d={d} action={log.action} />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function DiffRow({
  d,
  action,
}: {
  d: { field: string; before: unknown; after: unknown };
  action: string;
}) {
  const showBoth = action === "updated";
  const single =
    action === "deleted" || action === "force_deleted" ? d.before : d.after;

  return (
    <>
      <div className="bg-white px-3 py-2 capitalize text-forest/70">
        {fieldName(d.field)}
      </div>
      {showBoth && (
        <div className="break-words bg-red-50 px-3 py-2 text-red-900">
          {fmtValue(d.before)}
        </div>
      )}
      <div
        className={cn(
          "break-words px-3 py-2",
          showBoth ? "bg-emerald-50 text-emerald-900" : "bg-white text-forest",
        )}
      >
        {fmtValue(showBoth ? d.after : single)}
      </div>
    </>
  );
}
