// File: components/admin/nav-items.ts
import {
  LayoutDashboard,
  Package,
  Users,
  Newspaper,
  ClipboardList,
  Bot,
  MessagesSquare,
  Quote,
  ShieldCheck,
  Info,
  ScrollText, // NEW
  Megaphone,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Permission from Laravel (e.g. "news.view") needed to see this page. */
  permission: string;
}

export const navItems: NavItem[] = [
  {
    label: "Dashboard",
    href: "/admin",
    icon: LayoutDashboard,
    permission: "dashboard.view",
  },
  {
    label: "Job Listings",
    href: "/admin/job-listing",
    icon: Package,
    permission: "job-listing.view",
  },
  {
    label: "Job Applications",
    href: "/admin/job-applications",
    icon: ClipboardList,
    permission: "job-applications.view",
  },
  // Website pop-up banner
  {
    label: "Pop-up Banner",
    href: "/admin/popup-banner",
    icon: Megaphone,
    permission: "promo-banner.view",
  },
  {
    label: "Group of Companies",
    href: "/admin/group-companies",
    icon: Users,
    permission: "group-companies.view",
  },
  {
    label: "News",
    href: "/admin/news",
    icon: Newspaper,
    permission: "news.view",
  },
  {
    label: "Gallery",
    href: "/admin/gallery",
    icon: Package,
    permission: "gallery.view",
  },
  {
    label: "Brand",
    href: "/admin/brand",
    icon: Package,
    permission: "brand.view",
  },
  // About page content (hero, history, values, locations, centers)
  {
    label: "About Us",
    href: "/admin/about",
    icon: Info,
    permission: "about.view",
  },
  // { label: "Institutional-products", href: "/admin/institutional-products", icon: Package, permission: "institutional-products.view" },
  {
    label: "Our Customers",
    href: "/admin/customers",
    icon: Users,
    permission: "customers.view",
  },
  // customer testimonials ("Smart Choices, Real Value" section)
  {
    label: "Feedback",
    href: "/admin/feedback",
    icon: Quote,
    permission: "feedback.view",
  },
  {
    label: "Contact",
    href: "/admin/contact",
    icon: Package,
    permission: "contact.view",
  },
  // Live customer conversations (WebSocket inbox)
  {
    label: "Live Chat",
    href: "/admin/live-agent",
    icon: MessagesSquare,
    permission: "live-agent.view",
  },
  // Manage the chatbot's answers + unanswered questions
  {
    label: "Chatbot",
    href: "/admin/chatbot",
    icon: Bot,
    permission: "chatbot.view",
  },
  // Staff accounts + role assignment (superadmin only by default)
  {
    label: "Users & Roles",
    href: "/admin/users",
    icon: ShieldCheck,
    permission: "users.view",
  },
  // NEW — who did what (create / edit / delete) on every admin page
  // (superadmin only by default)
  {
    label: "Audit Logs",
    href: "/admin/audit-logs",
    icon: ScrollText,
    permission: "audit-logs.view",
  },
];

/**
 * Finds the nav item that owns a pathname. Longest href wins, and "/admin"
 * only matches exactly, so /admin/news never counts as the dashboard.
 */
export function findNavItem(pathname: string | null): NavItem | undefined {
  if (!pathname) return undefined;

  return [...navItems]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) =>
      item.href === "/admin"
        ? pathname === "/admin"
        : pathname === item.href || pathname.startsWith(`${item.href}/`),
    );
}
