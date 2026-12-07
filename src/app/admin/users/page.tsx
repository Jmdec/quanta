// File: app/admin/users/page.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface StaffUser {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: string | null;
  permissions: string[];
  created_at: string;
}

interface RoleInfo {
  id: number;
  name: string;
  /** Starting checklist for this role (e.g. "news.view"). */
  defaults: string[];
}

interface ModuleInfo {
  key: string;
  label: string;
  actions: string[];
}

interface FormState {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: string;
  permissions: string[];
}

const emptyForm: FormState = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "",
  permissions: [],
};

const ACTION_LABEL: Record<string, string> = {
  view: "View",
  create: "Add",
  update: "Edit",
  delete: "Delete",
};

const inputClass =
  "w-full rounded-lg border border-forest-deep/15 bg-white px-3 py-2 text-sm text-forest-deep outline-none focus:border-[#00683a] focus:ring-2 focus:ring-[#00683a]/20 disabled:cursor-not-allowed disabled:bg-forest-deep/5 disabled:text-forest-deep/60";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    cache: "no-store",
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const json = await res.json().catch(() => null);

  if (!res.ok || json?.success === false) {
    // Laravel validation errors: { errors: { field: ["message"] } }
    const firstError = json?.errors
      ? (Object.values(json.errors) as string[][])[0]?.[0]
      : undefined;
    throw new Error(firstError ?? json?.message ?? "Request failed");
  }
  return json?.data as T;
}

function pagesFor(role: RoleInfo) {
  return role.defaults
    .filter((p) => p.endsWith(".view"))
    .map((p) => p.replace(".view", "").replace(/-/g, " "));
}

export default function AdminUsersPage() {
  const { user: me, can, refresh: refreshMe } = useAuth();

  const [users, setUsers] = useState<StaffUser[] | null>(null);
  const [roles, setRoles] = useState<RoleInfo[]>([]);
  const [modules, setModules] = useState<ModuleInfo[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<StaffUser | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const canCreate = can("users.create");
  const canUpdate = can("users.update");
  const canDelete = can("users.delete");

  const load = useCallback(async () => {
    try {
      const [u, r] = await Promise.all([
        api<StaffUser[]>("/api/admin/users"),
        api<{ roles: RoleInfo[]; modules: ModuleInfo[] }>("/api/admin/roles"),
      ]);
      setUsers(u);
      setRoles(r.roles);
      setModules(r.modules);
      setLoadError(null);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load users");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const defaultsFor = (roleName: string) =>
    roles.find((r) => r.name === roleName)?.defaults ?? [];

  function openCreate() {
    const defaultRole =
      roles.find((r) => r.name !== "superadmin")?.name ?? roles[0]?.name ?? "";
    setEditing(null);
    setForm({
      ...emptyForm,
      role: defaultRole,
      permissions: defaultsFor(defaultRole),
    });
    setFormError(null);
    setSheetOpen(true);
  }

  function openEdit(u: StaffUser) {
    setEditing(u);
    setForm({
      name: u.name,
      email: u.email,
      phone: u.phone ?? "",
      password: "",
      role: u.role ?? "",
      permissions: u.permissions ?? [],
    });
    setFormError(null);
    setSheetOpen(true);
  }

  /** Tick / untick one checkbox. Add/Edit/Delete always requires View. */
  function setPerm(moduleKey: string, action: string, checked: boolean) {
    setForm((f) => {
      const set = new Set(f.permissions);
      const name = `${moduleKey}.${action}`;

      if (checked) {
        set.add(name);
        if (action !== "view") set.add(`${moduleKey}.view`);
      } else {
        set.delete(name);
        if (action === "view") {
          // Un-ticking View clears the whole row.
          modules
            .find((m) => m.key === moduleKey)
            ?.actions.forEach((a) => set.delete(`${moduleKey}.${a}`));
        }
      }
      return { ...f, permissions: [...set] };
    });
  }

  function setAll(checked: boolean) {
    setForm((f) => ({
      ...f,
      permissions: checked
        ? modules.flatMap((m) => m.actions.map((a) => `${m.key}.${a}`))
        : [],
    }));
  }

  function resetToRoleDefaults() {
    setForm((f) => ({ ...f, permissions: defaultsFor(f.role) }));
  }

  function changeRole(role: string) {
    // Picking a role loads its starting checklist; the superadmin can adjust it.
    setForm((f) => ({ ...f, role, permissions: defaultsFor(role) }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);

    const isSuperadmin = form.role === "superadmin";
    const permissions = isSuperadmin ? [] : form.permissions;

    try {
      if (editing) {
        await api(`/api/admin/users/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify({
            name: form.name,
            email: form.email,
            phone: form.phone,
            role: form.role,
            permissions,
            ...(form.password ? { password: form.password } : {}),
          }),
        });
        toast.success("Staff user updated.");
      } else {
        await api("/api/admin/users", {
          method: "POST",
          body: JSON.stringify({ ...form, permissions }),
        });
        toast.success("Staff user created.");
      }
      setSheetOpen(false);
      await load();
      // If the superadmin edited their own record, refresh the sidebar too.
      if (editing && me?.id === editing.id) await refreshMe();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    setDeletingId(id);
    try {
      await api(`/api/admin/users/${id}`, { method: "DELETE" });
      toast.success("Staff user deleted.");
      setConfirmId(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete user");
    } finally {
      setDeletingId(null);
    }
  }

  const isEditingSelf = !!editing && !!me && editing.id === me.id;
  const showPicker = form.role !== "superadmin" && modules.length > 0;

  function RowActions({ u }: { u: StaffUser }) {
    const isSelf = me?.id === u.id;

    if (confirmId === u.id) {
      return (
        <div className="flex items-center justify-end gap-2 text-xs">
          <span className="text-forest-deep/60">Delete this user?</span>
          <button
            type="button"
            onClick={() => handleDelete(u.id)}
            disabled={deletingId === u.id}
            className="rounded-md bg-red-600 px-2.5 py-1 font-medium text-white hover:bg-red-700 disabled:opacity-60"
          >
            {deletingId === u.id ? "Deleting…" : "Delete"}
          </button>
          <button
            type="button"
            onClick={() => setConfirmId(null)}
            className="rounded-md px-2.5 py-1 font-medium text-forest-deep/70 hover:bg-forest-deep/5"
          >
            Cancel
          </button>
        </div>
      );
    }

    return (
      <div className="flex items-center justify-end gap-1">
        {canUpdate && (
          <button
            type="button"
            onClick={() => openEdit(u)}
            aria-label={`Edit ${u.name}`}
            className="rounded-md p-2 text-forest-deep/60 hover:bg-forest-deep/5 hover:text-forest-deep"
          >
            <Pencil className="h-4 w-4" />
          </button>
        )}
        {canDelete && !isSelf && (
          <button
            type="button"
            onClick={() => setConfirmId(u.id)}
            aria-label={`Delete ${u.name}`}
            className="rounded-md p-2 text-forest-deep/60 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.15em] text-forest-deep/50">
            Users &amp; Roles
          </p>
          <h1 className="font-fraunces text-2xl text-forest-deep sm:text-3xl">
            Staff accounts
          </h1>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={openCreate}
            disabled={roles.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#00683a] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#00683a]/90 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            Add staff user
          </button>
        )}
      </div>

      {loadError && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {loadError}
        </div>
      )}

      {/* Staff list */}
      <div className="rounded-2xl border border-forest-deep/10 bg-white/70">
        {users === null && !loadError && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-forest-deep/40" />
          </div>
        )}

        {users !== null && users.length === 0 && (
          <p className="px-5 py-6 text-sm text-forest-deep/50">
            No staff users yet. Add one to give them access to the admin area.
          </p>
        )}

        {users !== null && users.length > 0 && (
          <>
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-xs font-medium uppercase tracking-[0.1em] text-forest-deep/50">
                    <th className="px-5 py-3">Name</th>
                    <th className="px-5 py-3">Email</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Pages</th>
                    <th className="px-5 py-3">Added</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr
                      key={u.id}
                      className="border-t border-forest-deep/5 text-forest-deep/80"
                    >
                      <td className="px-5 py-3 font-medium text-forest-deep">
                        {u.name}
                        {me?.id === u.id && (
                          <span className="ml-2 text-xs font-normal text-forest-deep/50">
                            (you)
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3">{u.email}</td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-[#00683a]/10 px-2.5 py-1 text-xs font-medium capitalize text-forest-deep">
                          {u.role ?? "—"}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs tabular-nums">
                        {u.role === "superadmin"
                          ? "All pages"
                          : `${u.permissions.filter((p) => p.endsWith(".view")).length} pages`}
                      </td>
                      <td className="px-5 py-3 tabular-nums">
                        {new Date(u.created_at).toLocaleDateString("en-PH", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-5 py-3">
                        <RowActions u={u} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-forest-deep/5 sm:hidden">
              {users.map((u) => (
                <li key={u.id} className="space-y-2 px-4 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-forest-deep">
                        {u.name}
                        {me?.id === u.id && (
                          <span className="ml-2 text-xs font-normal text-forest-deep/50">
                            (you)
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-forest-deep/60">
                        {u.email}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#00683a]/10 px-2 py-0.5 text-[11px] font-medium capitalize text-forest-deep">
                      {u.role ?? "—"}
                    </span>
                  </div>
                  <RowActions u={u} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {/* Starting pages per role */}
      {roles.length > 0 && (
        <div className="rounded-2xl border border-forest-deep/10 bg-white/70 p-4 sm:p-5">
          <h2 className="font-fraunces text-lg text-forest-deep">
            Starting pages per role
          </h2>
          <p className="mt-1 text-sm text-forest-deep/60">
            These are only the defaults ticked when you pick a role. You can
            change them for each person.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {roles.map((role) => (
              <div
                key={role.id}
                className="rounded-xl border border-forest-deep/10 p-4"
              >
                <p className="font-medium capitalize text-forest-deep">
                  {role.name}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {role.name === "superadmin" ? (
                    <span className="text-xs text-forest-deep/50">
                      Everything
                    </span>
                  ) : (
                    <>
                      {pagesFor(role).map((page) => (
                        <span
                          key={page}
                          className="rounded-full bg-forest-deep/5 px-2.5 py-1 text-xs capitalize text-forest-deep/70"
                        >
                          {page}
                        </span>
                      ))}
                      {pagesFor(role).length === 0 && (
                        <span className="text-xs text-forest-deep/50">
                          No pages yet
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add / edit modal */}
      <Dialog open={sheetOpen} onOpenChange={setSheetOpen}>
        <DialogContent className="flex max-h-[92vh] w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden rounded-2xl border border-forest-deep/10 bg-[#f7f6f2] p-0 text-forest-deep sm:max-w-5xl">
          <DialogHeader className="space-y-1 border-b border-forest-deep/10 px-6 py-5 text-left">
            <DialogTitle className="font-fraunces text-xl text-forest-deep">
              {editing ? "Edit staff user" : "Add staff user"}
            </DialogTitle>
            <DialogDescription className="text-sm text-forest-deep/60">
              {editing
                ? "Change their details, role, or the pages they can open."
                : "They can only open the pages you tick."}
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSubmit}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="grid min-h-0 flex-1 gap-0 overflow-y-auto lg:grid-cols-[340px_1fr] lg:overflow-hidden">
              {/* Left: details */}
              <div className="space-y-4 px-6 py-6 lg:overflow-y-auto lg:border-r lg:border-forest-deep/10">
                <div className="space-y-1.5">
                  <label
                    htmlFor="staff-name"
                    className="text-sm font-medium text-forest-deep"
                  >
                    Full name
                  </label>
                  <input
                    id="staff-name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="staff-email"
                    className="text-sm font-medium text-forest-deep"
                  >
                    Email
                  </label>
                  <input
                    id="staff-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="staff-phone"
                    className="text-sm font-medium text-forest-deep"
                  >
                    Phone (optional)
                  </label>
                  <input
                    id="staff-phone"
                    type="tel"
                    inputMode="tel"
                    placeholder="09XXXXXXXXX"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="staff-password"
                    className="text-sm font-medium text-forest-deep"
                  >
                    {editing ? "New password" : "Password"}
                  </label>
                  <input
                    id="staff-password"
                    type="password"
                    required={!editing}
                    minLength={8}
                    autoComplete="new-password"
                    placeholder={
                      editing ? "Leave blank to keep the current one" : ""
                    }
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    className={inputClass}
                  />
                  <p className="text-xs text-forest-deep/60">
                    At least 8 characters.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="staff-role"
                    className="text-sm font-medium text-forest-deep"
                  >
                    Role
                  </label>
                  <select
                    id="staff-role"
                    required
                    value={form.role}
                    disabled={isEditingSelf}
                    onChange={(e) => changeRole(e.target.value)}
                    className={cn(inputClass, "capitalize")}
                  >
                    {!form.role && <option value="">Select a role</option>}
                    {roles.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-forest-deep/60">
                    {isEditingSelf
                      ? "You can\u2019t change your own role."
                      : "Picking a role ticks its starting pages. You can change them."}
                  </p>
                </div>
              </div>

              {/* Right: pages & permissions */}
              <div className="px-6 py-6 lg:overflow-y-auto">
                {form.role === "superadmin" && (
                  <p className="rounded-lg border border-forest-deep/10 bg-white px-4 py-3 text-sm text-forest-deep/70">
                    Superadmins can open every page, so there is nothing to
                    tick.
                  </p>
                )}

                {showPicker && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-forest-deep">
                          Pages &amp; permissions
                        </p>
                        <p className="text-xs text-forest-deep/60">
                          Ticked pages show up in this user&rsquo;s sidebar.
                        </p>
                      </div>
                      <div className="flex gap-3 text-xs">
                        <button
                          type="button"
                          onClick={resetToRoleDefaults}
                          className="text-[#00683a] hover:underline"
                        >
                          Use role defaults
                        </button>
                        <button
                          type="button"
                          onClick={() => setAll(true)}
                          className="text-[#00683a] hover:underline"
                        >
                          Select all
                        </button>
                        <button
                          type="button"
                          onClick={() => setAll(false)}
                          className="text-forest-deep/60 hover:underline"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {modules.map((m) => {
                        const hasView = form.permissions.includes(
                          `${m.key}.view`,
                        );
                        const extraActions = m.actions.filter(
                          (a) => a !== "view",
                        );

                        return (
                          <div
                            key={m.key}
                            className={cn(
                              "rounded-xl border bg-white p-3 transition-colors",
                              hasView
                                ? "border-[#00683a]/40"
                                : "border-forest-deep/10",
                            )}
                          >
                            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-forest-deep">
                              <input
                                type="checkbox"
                                checked={hasView}
                                onChange={(e) =>
                                  setPerm(m.key, "view", e.target.checked)
                                }
                                className="h-4 w-4 accent-[#00683a]"
                              />
                              {m.label}
                            </label>

                            {extraActions.length > 0 && (
                              <div
                                className={cn(
                                  "ml-6 mt-2 flex flex-wrap gap-x-4 gap-y-1.5",
                                  !hasView && "opacity-40",
                                )}
                              >
                                {extraActions.map((a) => (
                                  <label
                                    key={a}
                                    className="flex cursor-pointer items-center gap-1.5 text-xs text-forest-deep/70"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={form.permissions.includes(
                                        `${m.key}.${a}`,
                                      )}
                                      onChange={(e) =>
                                        setPerm(m.key, a, e.target.checked)
                                      }
                                      className="h-3.5 w-3.5 accent-[#00683a]"
                                    />
                                    {ACTION_LABEL[a] ?? a}
                                  </label>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="space-y-3 border-t border-forest-deep/10 bg-[#f7f6f2] px-6 py-4">
              {formError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {formError}
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  className="rounded-lg border border-forest-deep/15 bg-white px-4 py-2 text-sm font-medium text-forest-deep hover:bg-forest-deep/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#00683a] px-4 py-2 text-sm font-medium text-white hover:bg-[#00683a]/90 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editing ? "Save changes" : "Add staff user"}
                </button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
