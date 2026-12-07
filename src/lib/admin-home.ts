// File: lib/admin-home.ts
import { navItems } from "@/components/admin/nav-items";

interface HasAccess {
  roles: string[];
  permissions: string[];
}

/**
 * Where a user lands right after signing in.
 * - No Spatie role (normal customer)  -> "/"
 * - Staff (superadmin, agent, sales…) -> first admin page they may open
 * - Staff with nothing ticked yet     -> "/"
 */
export function homeFor(user: HasAccess): string {
  if (user.roles.length === 0) return "/";

  const first = navItems.find((item) =>
    user.permissions.includes(item.permission),
  );

  return first?.href ?? "/";
}
