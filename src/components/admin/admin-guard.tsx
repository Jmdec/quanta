// File: components/admin/admin-guard.tsx
"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

import { useAuth } from "@/hooks/use-auth";
import { findNavItem, navItems } from "@/components/admin/nav-items";

// ASSUMPTION: your login page lives outside /admin. Change if not.
const LOGIN_PATH = "/login";

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6 text-center text-sm text-muted-foreground">
      {children}
    </div>
  );
}

export function AdminGuard({ children }: { children: ReactNode }) {
  const { user, loading, can } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const current = findNavItem(pathname);
  // Pages that aren't in the nav are allowed; the API still enforces permissions.
  const allowed = !!user && (!current || can(current.permission));
  // First page this user may open: used as the redirect target.
  const fallback = navItems.find((item) => can(item.permission))?.href;

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace(LOGIN_PATH);
      return;
    }

    if (!allowed && fallback) {
      router.replace(fallback);
    }
  }, [loading, user, allowed, fallback, router]);

  if (loading) return <Centered>Loading…</Centered>;
  if (!user) return null;

  if (!fallback) {
    return (
      <Centered>
        Your account has no admin permissions yet. Ask a superadmin to assign
        you a role.
      </Centered>
    );
  }

  if (!allowed) return null;

  return <>{children}</>;
}
