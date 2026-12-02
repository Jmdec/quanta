"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Menu,
  PanelLeft,
  Bell,
  LogOut,
  Loader2,
  CheckCheck,
} from "lucide-react";

// TODO: change to your actual admin login page
const LOGIN_PATH = "/login";

interface AdminHeaderProps {
  collapsed: boolean;
  onToggle: () => void;
  onMobileMenu: () => void;
}

interface NotificationItem {
  id: string;
  type: string;
  data: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

function timeAgo(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

const iconBtn =
  "flex h-9 w-9 items-center justify-center rounded-full text-[#00683a] transition-colors hover:bg-[#e3efe5] hover:text-[#04472a]";

export default function AdminHeader({
  collapsed,
  onToggle,
  onMobileMenu,
}: AdminHeaderProps) {
  const router = useRouter();

  const [loggingOut, setLoggingOut] = useState(false);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await fetch("/api/admin/notifications", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = await res.json();
      setItems(json.data ?? []);
      setUnread(json.meta?.unread_count ?? 0);
    } catch (error) {
      console.error("Failed to load notifications:", error);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  // Initial load + refresh the badge every 60s
  useEffect(() => {
    loadNotifications();
    const id = setInterval(() => loadNotifications(), 60_000);
    return () => clearInterval(id);
  }, [loadNotifications]);

  // Close the dropdown on outside click / Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggleBell = () => {
    const next = !open;
    setOpen(next);
    if (next) loadNotifications(true);
  };

  const markAsRead = async (n: NotificationItem) => {
    if (n.read_at) return;
    // Optimistic update
    setItems((prev) =>
      prev.map((i) =>
        i.id === n.id ? { ...i, read_at: new Date().toISOString() } : i,
      ),
    );
    setUnread((u) => Math.max(0, u - 1));
    try {
      await fetch(`/api/admin/notifications/${n.id}/read`, { method: "POST" });
    } catch (error) {
      console.error("Failed to mark as read:", error);
      loadNotifications();
    }
  };

  const markAllAsRead = async () => {
    setItems((prev) =>
      prev.map((i) => ({
        ...i,
        read_at: i.read_at ?? new Date().toISOString(),
      })),
    );
    setUnread(0);
    try {
      await fetch("/api/admin/notifications/read-all", { method: "POST" });
    } catch (error) {
      console.error("Failed to mark all as read:", error);
      loadNotifications();
    }
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      // The proxy clears the cookie even if Laravel failed, so always leave.
      router.replace(LOGIN_PATH);
      router.refresh();
    }
  };

  return (
    <header className="relative z-30 flex h-16 shrink-0 items-center justify-between border-b border-[#00683a]/15 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-1">
        {/* Mobile: opens drawer */}
        <button
          onClick={onMobileMenu}
          aria-label="Open menu"
          className={`${iconBtn} lg:hidden`}
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Desktop: collapses rail */}
        <button
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`${iconBtn} hidden lg:flex`}
        >
          <PanelLeft className="h-5 w-5" />
        </button>
      </div>

      <div className="flex items-center gap-1">
        {/* Notifications */}
        <div className="relative" ref={panelRef}>
          <button
            onClick={toggleBell}
            aria-label="Notifications"
            aria-expanded={open}
            className={`${iconBtn} relative`}
          >
            <Bell className="h-5 w-5" />
            {unread > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-none text-white">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </button>

          {open && (
            <div className="absolute right-0 top-11 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-[#00683a]/15 bg-white shadow-lg">
              <div className="flex items-center justify-between border-b border-[#00683a]/10 px-4 py-3">
                <span className="text-sm font-semibold text-[#04472a]">
                  Notifications
                </span>
                {unread > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="flex items-center gap-1 text-xs font-medium text-[#00683a] hover:underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-96 overflow-y-auto">
                {loading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-5 w-5 animate-spin text-[#00683a]" />
                  </div>
                ) : items.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-gray-500">
                    No notifications yet.
                  </p>
                ) : (
                  items.map((n) => {
                    const title = String(n.data?.title ?? n.type);
                    const message = n.data?.message
                      ? String(n.data.message)
                      : null;
                    return (
                      <button
                        key={n.id}
                        onClick={() => markAsRead(n)}
                        className={`flex w-full items-start gap-3 border-b border-[#00683a]/5 px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-[#e3efe5]/60 ${
                          n.read_at ? "" : "bg-[#e3efe5]/30"
                        }`}
                      >
                        <span
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            n.read_at ? "bg-transparent" : "bg-[#00683a]"
                          }`}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-gray-900">
                            {title}
                          </span>
                          {message && (
                            <span className="line-clamp-2 text-xs text-gray-600">
                              {message}
                            </span>
                          )}
                          <span className="mt-0.5 block text-[11px] text-gray-400">
                            {timeAgo(n.created_at)}
                          </span>
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          aria-label="Log out"
          className={`${iconBtn} disabled:opacity-50`}
        >
          {loggingOut ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <LogOut className="h-5 w-5" />
          )}
        </button>
      </div>
    </header>
  );
}
