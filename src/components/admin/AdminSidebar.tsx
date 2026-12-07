// File: components/admin/admin-sidebar.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { findNavItem, navItems } from "@/components/admin/nav-items";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface AdminSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export default function AdminSidebar({
  collapsed,
  onToggle,
  mobileOpen,
  onMobileClose,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const { user, can } = useAuth();

  // Only the pages this user has permission for.
  const visibleItems = navItems.filter((item) => can(item.permission));
  const activeHref = findNavItem(pathname)?.href;

  const nav = (
    <nav className="flex-1 space-y-1 overflow-y-auto p-3">
      {visibleItems.map(({ label, href, icon: Icon }) => {
        const active = href === activeHref;

        return (
          <Link
            key={href}
            href={href}
            onClick={onMobileClose}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-[#00a651]/30 text-white"
                : "text-cream/70 hover:bg-cream/10 hover:text-cream",
              collapsed && "lg:justify-center lg:px-0",
            )}
            title={collapsed ? label : undefined}
          >
            <Icon className="h-5 w-5 shrink-0" />

            <span className={cn(collapsed && "lg:hidden")}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const userInfo = user && (
    <div
      className={cn(
        "border-t border-cream/10 p-3 text-xs",
        collapsed && "lg:hidden",
      )}
    >
      <p className="truncate font-medium text-cream">{user.name}</p>
      <p className="truncate capitalize text-cream/60">
        {user.roles.join(", ")}
      </p>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden h-full flex-col border-r border-forest/10 bg-[#00683a] text-cream transition-[width] duration-200 lg:flex",
          collapsed ? "w-16" : "w-64",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-cream/10 px-4">
          {!collapsed && (
            <span className="font-fraunces text-lg text-cream">
              Quanta Admin
            </span>
          )}

          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="ml-auto flex h-8 w-8 items-center justify-center rounded-full text-cream/70 transition-colors hover:bg-cream/10 hover:text-cream"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {nav}
        {userInfo}
      </aside>

      {/* Mobile Sidebar */}
      <Sheet
        open={mobileOpen}
        onOpenChange={(open) => {
          if (!open) {
            onMobileClose();
          }
        }}
      >
        <SheetContent
          side="left"
          className="w-72 max-w-[80vw] border-r-0 bg-[#00683a] p-0 text-cream"
        >
          <SheetHeader className="flex h-16 flex-row items-center border-b border-cream/10 px-4">
            <SheetTitle className="font-fraunces text-lg text-cream">
              Quanta Admin
            </SheetTitle>
          </SheetHeader>

          {nav}
          {userInfo}
        </SheetContent>
      </Sheet>
    </>
  );
}
