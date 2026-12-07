// File: app/admin/layout.tsx
"use client";

import { useState } from "react";

import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AuthProvider as AdminAuthProvider } from "@/hooks/use-auth";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false); // desktop: narrow vs full
  const [mobileOpen, setMobileOpen] = useState(false); // mobile: drawer open

  return (
    // Roles/permissions provider for /admin only. It fetches /api/auth/me each
    // time someone enters the admin area, so it always sees the fresh login.
    <AdminAuthProvider>
      {/* Redirects to /login if logged out, and away from pages the role can't open */}
      <AdminGuard>
        <div className="flex h-[100dvh] overflow-hidden bg-[#f7f6f2]">
          <AdminSidebar
            collapsed={collapsed}
            onToggle={() => setCollapsed((v) => !v)}
            mobileOpen={mobileOpen}
            onMobileClose={() => setMobileOpen(false)}
          />

          <div className="flex min-w-0 flex-1 flex-col">
            <AdminHeader
              collapsed={collapsed}
              onToggle={() => setCollapsed((v) => !v)}
              onMobileMenu={() => setMobileOpen(true)}
            />
            <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
              {children}
            </main>
          </div>
        </div>
      </AdminGuard>
    </AdminAuthProvider>
  );
}
