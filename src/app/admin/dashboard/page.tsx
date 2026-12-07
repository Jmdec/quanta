// File: app/admin/page.tsx   (your dashboard page)
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MailWarning,
  MessagesSquare,
  Tag,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { ExportMenu } from "@/components/admin/export-menu";
import type { ReportTable } from "@/lib/export-analytics";

/* ─────────────────────────────────────────────
   TYPES
───────────────────────────────────────────── */
interface CountWithDelta {
  total: number;
  last30d: number;
  deltaPercent: number | null;
}

interface DashboardStats {
  contactInquiries: CountWithDelta;
  customers: CountWithDelta;
  institutionalProducts: CountWithDelta & { active: number };
  jobListings: { total: number; active: number };
  groupCompanies: { total: number };
  brands: { total: number };
  unreadContactSubmissions: number;
}

interface TrendPoint {
  date: string;
  contactSubmissions: number;
}

interface RecentSubmission {
  id: number;
  name: string;
  email: string;
  subject: string | null;
  is_read: boolean;
  created_at: string;
}

interface ChatTrendPoint {
  date: string;
  chats: number;
}

interface RecentChat {
  id: number;
  customer_name: string;
  status: "open" | "waiting" | "closed" | string;
  last_message: string | null;
  updated_at: string;
}

interface ChatStats {
  open: number;
  waiting: number;
  resolvedToday: number;
  last30d: number;
  total: number;
  trend: ChatTrendPoint[];
  recent: RecentChat[];
}

interface BarDatum {
  name: string;
  total: number;
}

type Loadable<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: T };

/* ─────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────── */
async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) {
    throw new Error(json?.message ?? `Request to ${url} failed`);
  }
  return json.data as T;
}

function formatDelta(deltaPercent: number | null) {
  if (deltaPercent === null) return null;
  const isPositive = deltaPercent >= 0;
  return {
    isPositive,
    label: `${isPositive ? "+" : ""}${deltaPercent}%`,
  };
}

function formatShortDate(dateStr: string) {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
  });
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const CHAT_STATUS_STYLE: Record<string, string> = {
  open: "bg-[#00683a]/10 text-forest-deep",
  waiting: "bg-amber-100 text-amber-800",
  closed: "bg-forest-deep/5 text-forest-deep/60",
};

const CHAT_STATUS_LABEL: Record<string, string> = {
  open: "Open",
  waiting: "Waiting",
  closed: "Resolved",
};

/* ─────────────────────────────────────────────
   SMALL COMPONENTS
───────────────────────────────────────────── */
function StatCard({
  label,
  value,
  subLabel,
  deltaPercent,
  icon: Icon,
  swatch,
}: {
  label: string;
  value: number | string;
  subLabel?: string;
  deltaPercent?: number | null;
  icon: React.ElementType;
  swatch: string;
}) {
  const delta = deltaPercent !== undefined ? formatDelta(deltaPercent) : null;

  return (
    <div className="flex overflow-hidden rounded-2xl border border-forest-deep/10 bg-white/70">
      <div className={cn("w-1.5 shrink-0", swatch)} aria-hidden="true" />
      <div className="min-w-0 flex-1 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[11px] font-medium uppercase tracking-[0.1em] text-forest-deep/50 sm:text-xs">
            {label}
          </span>
          <Icon className="h-4 w-4 shrink-0 text-forest-deep/40" />
        </div>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="font-fraunces text-xl tabular-nums text-forest-deep sm:text-2xl">
            {value}
          </span>
          {delta && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 text-xs font-medium tabular-nums",
                delta.isPositive ? "text-[#00683a]" : "text-red-600",
              )}
            >
              {delta.isPositive ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {delta.label}
            </span>
          )}
        </div>
        {subLabel && (
          <p className="mt-1 text-xs text-forest-deep/50">{subLabel}</p>
        )}
      </div>
    </div>
  );
}

function StatCardSkeleton() {
  return (
    <div className="flex overflow-hidden rounded-2xl border border-forest-deep/10 bg-white/70">
      <div className="w-1.5 shrink-0 animate-pulse bg-[#00683a]/10" />
      <div className="min-w-0 flex-1 space-y-3 p-4 sm:p-5">
        <div className="h-3 w-20 animate-pulse rounded bg-[#00683a]/10" />
        <div className="h-6 w-16 animate-pulse rounded bg-[#00683a]/10" />
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex h-full items-center justify-center">
      <Loader2 className="h-5 w-5 animate-spin text-forest-deep/40" />
    </div>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
      <AlertCircle className="h-4 w-4 shrink-0" />
      {message}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-fraunces text-lg text-forest-deep">{children}</h2>;
}

/* ─────────────────────────────────────────────
   PAGE
   What each person sees depends on their
   permissions, not on their role name:
   - live-agent.view  -> chat section
   - contact.view     -> inquiries cards, chart, recent list
   - customers.view   -> customers card
   - job-listing / group-companies / brand /
     institutional-products .view -> their cards
   Superadmin has every permission, so sees all.
   Export (Excel / PDF) covers only what the user can see.
───────────────────────────────────────────── */
export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, loading, isAuthenticated, isAdmin, can } = useAuth();

  const showChat = can("live-agent.view");
  const showContact = can("contact.view");
  const showCustomers = can("customers.view");
  const showJobs = can("job-listing.view");
  const showGroups = can("group-companies.view");
  const showBrands = can("brand.view");
  const showProducts = can("institutional-products.view");

  const needsStats =
    showContact ||
    showCustomers ||
    showJobs ||
    showGroups ||
    showBrands ||
    showProducts;

  const [stats, setStats] = useState<Loadable<DashboardStats>>({
    status: "loading",
  });
  const [trends, setTrends] = useState<Loadable<TrendPoint[]>>({
    status: "loading",
  });
  const [recentActivity, setRecentActivity] = useState<
    Loadable<RecentSubmission[]>
  >({ status: "loading" });
  const [chat, setChat] = useState<Loadable<ChatStats>>({
    status: "loading",
  });

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }
    if (!isAdmin) {
      router.replace("/");
      return;
    }

    let cancelled = false;

    function run<T>(url: string, set: (v: Loadable<T>) => void) {
      fetchJson<T>(url)
        .then((data) => {
          if (!cancelled) set({ status: "ready", data });
        })
        .catch((e: unknown) => {
          if (!cancelled)
            set({
              status: "error",
              message: e instanceof Error ? e.message : "Failed to load",
            });
        });
    }

    if (needsStats) run<DashboardStats>("/api/admin/dashboard/stats", setStats);
    if (showContact) {
      run<TrendPoint[]>("/api/admin/dashboard/trends?days=30", setTrends);
      run<RecentSubmission[]>(
        "/api/admin/dashboard/recent-activity?limit=8",
        setRecentActivity,
      );
    }
    if (showChat) run<ChatStats>("/api/admin/dashboard/chat", setChat);

    return () => {
      cancelled = true;
    };
  }, [
    loading,
    isAuthenticated,
    isAdmin,
    needsStats,
    showContact,
    showChat,
    router,
  ]);

  if (loading || !isAuthenticated || !isAdmin) {
    return (
      <div className="flex h-full min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-forest-deep/50" />
      </div>
    );
  }

  /* Cards that depend on /dashboard/stats, filtered by permission */
  const statCards =
    stats.status === "ready"
      ? [
          showContact && (
            <StatCard
              key="inquiries"
              label="Contact inquiries (30d)"
              value={stats.data.contactInquiries.last30d}
              subLabel={`${stats.data.contactInquiries.total} total`}
              deltaPercent={stats.data.contactInquiries.deltaPercent}
              icon={Mail}
              swatch="bg-sun"
            />
          ),
          showContact && (
            <StatCard
              key="unread"
              label="Unread inquiries"
              value={stats.data.unreadContactSubmissions}
              icon={MailWarning}
              swatch="bg-red-500"
            />
          ),
          showCustomers && (
            <StatCard
              key="customers"
              label="Customers"
              value={stats.data.customers.total}
              subLabel={`+${stats.data.customers.last30d} in 30d`}
              deltaPercent={stats.data.customers.deltaPercent}
              icon={Users}
              swatch="bg-[#00683a]"
            />
          ),
          showProducts && (
            <StatCard
              key="products"
              label="Institutional products"
              value={stats.data.institutionalProducts.total}
              subLabel={`${stats.data.institutionalProducts.active} active`}
              deltaPercent={stats.data.institutionalProducts.deltaPercent}
              icon={Boxes}
              swatch="bg-[#C9A272]"
            />
          ),
          showJobs && (
            <StatCard
              key="jobs"
              label="Job listings"
              value={stats.data.jobListings.total}
              subLabel={`${stats.data.jobListings.active} active`}
              icon={Briefcase}
              swatch="bg-[#00683a]"
            />
          ),
          showGroups && (
            <StatCard
              key="groups"
              label="Group companies"
              value={stats.data.groupCompanies.total}
              icon={Building2}
              swatch="bg-[#8B7355]"
            />
          ),
          showBrands && (
            <StatCard
              key="brands"
              label="Brands"
              value={stats.data.brands.total}
              icon={Tag}
              swatch="bg-sun"
            />
          ),
        ].filter(Boolean)
      : [];

  /* "Totals by entity" bar chart: only the entities this user may see */
  const barData: BarDatum[] =
    stats.status === "ready"
      ? [
          showCustomers && {
            name: "Customers",
            total: stats.data.customers.total,
          },
          showProducts && {
            name: "Products",
            total: stats.data.institutionalProducts.total,
          },
          showJobs && {
            name: "Job listings",
            total: stats.data.jobListings.total,
          },
          showGroups && {
            name: "Group cos.",
            total: stats.data.groupCompanies.total,
          },
          showBrands && { name: "Brands", total: stats.data.brands.total },
        ].filter((x): x is BarDatum => Boolean(x))
      : [];

  // A bar chart with one or two bars is just noise, so it needs 3+ entities.
  const showBarChart =
    needsStats && (stats.status !== "ready" || barData.length >= 3);
  const showStatsRow = needsStats;
  const nothingToShow = !showChat && !needsStats;

  const eyebrow = showChat && !needsStats ? "Live chat overview" : "Dashboard";

  /* ───────── Export: only what this user may see, only once loaded ───────── */
  function buildReport(): ReportTable[] {
    const out: ReportTable[] = [];

    if (stats.status === "ready") {
      const d = stats.data;
      const rows: (string | number)[][] = [];

      if (showContact) {
        rows.push(
          [
            "Contact inquiries (30d)",
            d.contactInquiries.last30d,
            d.contactInquiries.total,
            d.contactInquiries.deltaPercent ?? "—",
          ],
          ["Unread inquiries", d.unreadContactSubmissions, "", ""],
        );
      }
      if (showCustomers)
        rows.push([
          "Customers",
          d.customers.last30d,
          d.customers.total,
          d.customers.deltaPercent ?? "—",
        ]);
      if (showProducts)
        rows.push([
          "Institutional products",
          d.institutionalProducts.last30d,
          d.institutionalProducts.total,
          d.institutionalProducts.deltaPercent ?? "—",
        ]);
      if (showJobs)
        rows.push([
          "Job listings (active / total)",
          d.jobListings.active,
          d.jobListings.total,
          "",
        ]);
      if (showGroups)
        rows.push(["Group companies", "", d.groupCompanies.total, ""]);
      if (showBrands) rows.push(["Brands", "", d.brands.total, ""]);

      if (rows.length)
        out.push({
          title: "Summary",
          head: ["Metric", "Last 30 days", "Total", "Change %"],
          rows,
        });
    }

    if (showContact && trends.status === "ready")
      out.push({
        title: "Contact submissions (30d)",
        head: ["Date", "Submissions"],
        rows: trends.data.map((t) => [t.date, t.contactSubmissions]),
      });

    if (showContact && recentActivity.status === "ready")
      out.push({
        title: "Recent contact submissions",
        head: ["Name", "Email", "Subject", "Received", "Status"],
        rows: recentActivity.data.map((s) => [
          s.name,
          s.email,
          s.subject ?? "—",
          new Date(s.created_at).toLocaleDateString("en-PH"),
          s.is_read ? "Read" : "Unread",
        ]),
      });

    if (showChat && chat.status === "ready") {
      const c = chat.data;
      out.push({
        title: "Live chat summary",
        head: ["Metric", "Value"],
        rows: [
          ["Open chats", c.open],
          ["Waiting for an agent", c.waiting],
          ["Resolved today", c.resolvedToday],
          ["Chats (30d)", c.last30d],
          ["Chats (all time)", c.total],
        ],
      });
      out.push({
        title: "Chats (30d)",
        head: ["Date", "Chats"],
        rows: c.trend.map((t) => [t.date, t.chats]),
      });
      out.push({
        title: "Recent chats",
        head: ["Customer", "Status", "Last message", "Updated"],
        rows: c.recent.map((r) => [
          r.customer_name,
          CHAT_STATUS_LABEL[r.status] ?? r.status,
          r.last_message ?? "—",
          formatDateTime(r.updated_at),
        ]),
      });
    }

    return out;
  }

  const stillLoading = [
    needsStats && stats.status === "loading",
    showContact &&
      (trends.status === "loading" || recentActivity.status === "loading"),
    showChat && chat.status === "loading",
  ].some(Boolean);

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.15em] text-forest-deep/50">
            {eyebrow}
          </p>
          <h1 className="font-fraunces text-2xl text-forest-deep sm:text-3xl">
            Welcome back, {user?.name?.split(" ")[0] ?? "there"}
          </h1>
        </div>

        {!nothingToShow && (
          <ExportMenu
            getTables={buildReport}
            preparedFor={user?.name}
            disabled={stillLoading}
          />
        )}
      </div>

      {nothingToShow && (
        <p className="rounded-2xl border border-forest-deep/10 bg-white/70 px-5 py-6 text-sm text-forest-deep/60">
          Nothing to show here yet. Open one of your pages from the sidebar.
        </p>
      )}

      {/* ───────── Live chat (agents + superadmin) ───────── */}
      {showChat && (
        <section className="space-y-4">
          {needsStats && <SectionTitle>Live chat</SectionTitle>}

          {chat.status === "error" ? (
            <ErrorBox message={chat.message} />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {chat.status === "loading" ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <StatCardSkeleton key={i} />
                ))
              ) : (
                <>
                  <StatCard
                    label="Open chats"
                    value={chat.data.open}
                    icon={MessagesSquare}
                    swatch="bg-[#00683a]"
                  />
                  <StatCard
                    label="Waiting for an agent"
                    value={chat.data.waiting}
                    icon={Clock}
                    swatch="bg-sun"
                  />
                  <StatCard
                    label="Resolved today"
                    value={chat.data.resolvedToday}
                    icon={CheckCircle2}
                    swatch="bg-[#8B7355]"
                  />
                  <StatCard
                    label="Chats (30d)"
                    value={chat.data.last30d}
                    subLabel={`${chat.data.total} total`}
                    icon={MessagesSquare}
                    swatch="bg-[#C9A272]"
                  />
                </>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-2xl border border-forest-deep/10 bg-white/70 p-4 sm:p-5 lg:col-span-2">
              <SectionTitle>Chats — last 30 days</SectionTitle>
              <div className="mt-4 h-64">
                {chat.status === "loading" && <Spinner />}
                {chat.status === "ready" && (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chat.data.trend}>
                      <defs>
                        <linearGradient
                          id="fillChats"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#00683a"
                            stopOpacity={0.35}
                          />
                          <stop
                            offset="95%"
                            stopColor="#00683a"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2f4f3f10" />
                      <XAxis
                        dataKey="date"
                        tickFormatter={formatShortDate}
                        tick={{ fontSize: 11, fill: "#2f4f3f80" }}
                        tickLine={false}
                        axisLine={false}
                        minTickGap={24}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: "#2f4f3f80" }}
                        tickLine={false}
                        axisLine={false}
                        width={28}
                      />
                      <Tooltip
                        labelFormatter={(l) => formatShortDate(String(l))}
                        contentStyle={{
                          borderRadius: 12,
                          border: "1px solid #2f4f3f1a",
                          fontSize: 12,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="chats"
                        stroke="#00683a"
                        strokeWidth={2}
                        fill="url(#fillChats)"
                        name="Chats"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-forest-deep/10 bg-white/70">
              <div className="border-b border-forest-deep/10 px-4 py-4 sm:px-5">
                <SectionTitle>Recent chats</SectionTitle>
              </div>
              {chat.status === "loading" && (
                <div className="py-10">
                  <Spinner />
                </div>
              )}
              {chat.status === "ready" &&
                (chat.data.recent.length === 0 ? (
                  <p className="px-5 py-6 text-sm text-forest-deep/50">
                    No chats yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-forest-deep/5">
                    {chat.data.recent.map((c) => (
                      <li
                        key={c.id}
                        className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-5"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-forest-deep">
                            {c.customer_name}
                          </p>
                          <p className="truncate text-xs text-forest-deep/60">
                            {c.last_message ?? "No messages yet"}
                          </p>
                          <p className="mt-0.5 text-[11px] tabular-nums text-forest-deep/40">
                            {formatDateTime(c.updated_at)}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
                            CHAT_STATUS_STYLE[c.status] ??
                              "bg-forest-deep/5 text-forest-deep/60",
                          )}
                        >
                          {CHAT_STATUS_LABEL[c.status] ?? c.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                ))}
            </div>
          </div>
        </section>
      )}

      {/* ───────── Stat cards (sales, superadmin, …) ───────── */}
      {showStatsRow &&
        (stats.status === "error" ? (
          <ErrorBox message={stats.message} />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {stats.status === "loading"
              ? Array.from({ length: 4 }).map((_, i) => (
                  <StatCardSkeleton key={i} />
                ))
              : statCards}
          </div>
        ))}

      {/* ───────── Charts ───────── */}
      {(showContact || showBarChart) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {showContact && (
            <div
              className={cn(
                "rounded-2xl border border-forest-deep/10 bg-white/70 p-4 sm:p-5",
                showBarChart ? "lg:col-span-2" : "lg:col-span-3",
              )}
            >
              <SectionTitle>Contact submissions — last 30 days</SectionTitle>
              <div className="mt-4 h-64">
                {trends.status === "loading" && <Spinner />}
                {trends.status === "error" && (
                  <div className="flex h-full items-center justify-center text-sm text-red-600">
                    {trends.message}
                  </div>
                )}
                {trends.status === "ready" && (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trends.data}>
                      <defs>
                        <linearGradient
                          id="fillSubmissions"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#2f4f3f"
                            stopOpacity={0.35}
                          />
                          <stop
                            offset="95%"
                            stopColor="#2f4f3f"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2f4f3f10" />
                      <XAxis
                        dataKey="date"
                        tickFormatter={formatShortDate}
                        tick={{ fontSize: 11, fill: "#2f4f3f80" }}
                        tickLine={false}
                        axisLine={false}
                        minTickGap={24}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: "#2f4f3f80" }}
                        tickLine={false}
                        axisLine={false}
                        width={28}
                      />
                      <Tooltip
                        labelFormatter={(l) => formatShortDate(String(l))}
                        contentStyle={{
                          borderRadius: 12,
                          border: "1px solid #2f4f3f1a",
                          fontSize: 12,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="contactSubmissions"
                        stroke="#2f4f3f"
                        strokeWidth={2}
                        fill="url(#fillSubmissions)"
                        name="Submissions"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          )}

          {showBarChart && (
            <div
              className={cn(
                "rounded-2xl border border-forest-deep/10 bg-white/70 p-4 sm:p-5",
                !showContact && "lg:col-span-3",
              )}
            >
              <SectionTitle>Totals by entity</SectionTitle>
              <div className="mt-4 h-64">
                {stats.status === "loading" && <Spinner />}
                {stats.status === "ready" && (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={barData}
                      layout="vertical"
                      margin={{ left: 8, right: 8 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#2f4f3f10"
                        horizontal={false}
                      />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: "#2f4f3f80" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={90}
                        tick={{ fontSize: 11, fill: "#2f4f3f80" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 12,
                          border: "1px solid #2f4f3f1a",
                          fontSize: 12,
                        }}
                      />
                      <Bar
                        dataKey="total"
                        fill="#2f4f3f"
                        radius={[0, 4, 4, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ───────── Recent contact submissions ───────── */}
      {showContact && (
        <div className="rounded-2xl border border-forest-deep/10 bg-white/70">
          <div className="flex items-center justify-between border-b border-forest-deep/10 px-4 py-4 sm:px-5">
            <SectionTitle>Recent contact submissions</SectionTitle>
          </div>

          {recentActivity.status === "loading" && (
            <div className="py-10">
              <Spinner />
            </div>
          )}

          {recentActivity.status === "error" && (
            <div className="px-5 py-6 text-sm text-red-600">
              {recentActivity.message}
            </div>
          )}

          {recentActivity.status === "ready" &&
            (recentActivity.data.length === 0 ? (
              <p className="px-5 py-6 text-sm text-forest-deep/50">
                No contact submissions yet.
              </p>
            ) : (
              <>
                <div className="hidden overflow-x-auto sm:block">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="text-xs font-medium uppercase tracking-[0.1em] text-forest-deep/50">
                        <th className="px-5 py-3">Name</th>
                        <th className="px-5 py-3">Email</th>
                        <th className="px-5 py-3">Subject</th>
                        <th className="px-5 py-3">Received</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentActivity.data.map((s) => (
                        <tr
                          key={s.id}
                          className="border-t border-forest-deep/5 text-forest-deep/80"
                        >
                          <td className="px-5 py-3 font-medium text-forest-deep">
                            {s.name}
                          </td>
                          <td className="px-5 py-3">{s.email}</td>
                          <td className="px-5 py-3">{s.subject ?? "—"}</td>
                          <td className="px-5 py-3 tabular-nums">
                            {new Date(s.created_at).toLocaleDateString(
                              "en-PH",
                              {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              },
                            )}
                          </td>
                          <td className="px-5 py-3">
                            <span
                              className={cn(
                                "rounded-full px-2.5 py-1 text-xs font-medium",
                                s.is_read
                                  ? "bg-[#00683a]/10 text-forest-deep"
                                  : "bg-red-100 text-red-700",
                              )}
                            >
                              {s.is_read ? "Read" : "Unread"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <ul className="divide-y divide-forest-deep/5 sm:hidden">
                  {recentActivity.data.map((s) => (
                    <li
                      key={s.id}
                      className="flex items-center justify-between px-4 py-3.5"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-forest-deep">{s.name}</p>
                        <p className="truncate text-xs text-forest-deep/60">
                          {s.subject ?? s.email}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
                          s.is_read
                            ? "bg-[#00683a]/10 text-forest-deep"
                            : "bg-red-100 text-red-700",
                        )}
                      >
                        {s.is_read ? "Read" : "Unread"}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ))}
        </div>
      )}
    </div>
  );
}
