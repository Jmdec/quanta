// components/admin/about/resource-section.tsx
"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { DataTable, Column } from "@/components/admin/data-table";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { aboutFetch } from "@/lib/about-api";
import type { FieldConfig, FormValues, Row } from "@/types/about";
import { ResourceFormDialog } from "./resource-form-dialog";
import { buildDefaults, pickValues } from "./fields";

type Props = {
  /** Backend collection name, e.g. "milestones" -> /api/admin/about/milestones */
  resource: string;
  title: string;
  /** Singular noun for buttons and toasts, e.g. "milestone" */
  singular: string;
  description?: string;
  fields: FieldConfig[];
  /** Columns shown in the table (order + status are added automatically) */
  display: { key: string; header: string; strong?: boolean }[];
  /** Field used as the row title (mobile view + delete dialog) */
  titleKey: string;
  /** Optional cap, for sections whose layout only has room for N items */
  maxItems?: number;
};

const PAGE_SIZE = 10;

const byOrder = (a: Row, b: Row) =>
  Number(a.sort_order) - Number(b.sort_order) || a.id - b.id;

export function ResourceSection({
  resource,
  title,
  singular,
  description,
  fields,
  display,
  titleKey,
  maxItems,
}: Props) {
  const [items, setItems] = useState<Row[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [version, setVersion] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Row | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const reload = () => setVersion((v) => v + 1);

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const rows = await aboutFetch<Row[]>(resource);
        if (!ignore) setItems([...rows].sort(byOrder));
      } catch (err) {
        if (!ignore) {
          toast.error(
            err instanceof Error
              ? err.message
              : `Failed to load ${title.toLowerCase()}`,
          );
        }
      } finally {
        if (!ignore) setIsLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [resource, title, version]);

  async function handleSubmit(values: FormValues) {
    setIsSaving(true);
    try {
      await aboutFetch(editing ? `${resource}/${editing.id}` : resource, {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify(values),
      });
      toast.success(editing ? `Updated ${singular}.` : `Added ${singular}.`);
      setFormOpen(false);
      setEditing(null);
      reload();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : `Failed to save ${singular}`,
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await aboutFetch(`${resource}/${deleteTarget.id}`, { method: "DELETE" });
      toast.success(`Deleted ${singular}.`);
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : `Failed to delete ${singular}`,
      );
    } finally {
      setIsDeleting(false);
    }
  }

  const columns: Column<Row>[] = [
    ...display.map((c) => ({
      key: c.key,
      header: c.header,
      render: (row: Row) =>
        c.strong ? (
          <span className="font-medium text-gray-900">
            {String(row[c.key] ?? "")}
          </span>
        ) : (
          <span className="line-clamp-2 max-w-md text-gray-600">
            {String(row[c.key] ?? "")}
          </span>
        ),
    })),
    {
      key: "sort_order",
      header: "Order",
      render: (row: Row) => (
        <span className="text-gray-600">{String(row.sort_order)}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row: Row) => (
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            row.is_active
              ? "bg-[#e3efe5] text-[#0b5a32]"
              : "bg-gray-100 text-gray-500"
          }`}
        >
          {row.is_active ? "Published" : "Draft"}
        </span>
      ),
    },
  ];

  const atLimit = maxItems !== undefined && items.length >= maxItems;

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          {description && (
            <p className="mt-1 text-sm text-gray-500">{description}</p>
          )}
          {maxItems !== undefined && (
            <p className="mt-1 text-xs text-gray-400">
              {items.length} of {maxItems} used. The page layout has room for{" "}
              {maxItems}.
            </p>
          )}
        </div>
        <button
          type="button"
          disabled={atLimit}
          title={atLimit ? `Limit of ${maxItems} reached` : undefined}
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
          New {singular}
        </button>
      </div>

      <div className="mt-4">
        <DataTable
          columns={columns}
          data={items}
          rowKey={(row) => row.id}
          pageSize={PAGE_SIZE}
          isLoading={isLoading}
          emptyMessage={`No ${title.toLowerCase()} yet. Add the first one.`}
          mobileTitle={(row) => String(row[titleKey] ?? "")}
          renderActions={(row) => (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditing(row);
                  setFormOpen(true);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                aria-label={`Edit ${String(row[titleKey] ?? singular)}`}
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(row)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600"
                aria-label={`Delete ${String(row[titleKey] ?? singular)}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        />
      </div>

      {formOpen && (
        <ResourceFormDialog
          key={editing?.id ?? "new"}
          title={editing ? `Edit ${singular}` : `New ${singular}`}
          fields={fields}
          initialValues={
            editing
              ? pickValues(fields, editing)
              : { ...buildDefaults(fields), sort_order: items.length + 1 }
          }
          isSubmitting={isSaving}
          onSubmit={handleSubmit}
          onCancel={() => {
            setFormOpen(false);
            setEditing(null);
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${String(deleteTarget?.[titleKey] ?? "")}"?`}
        description="This action cannot be undone. It will also disappear from the About page."
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
