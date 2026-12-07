"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
} from "lucide-react";

import {
  exportExcel,
  exportPdf,
  type ReportTable,
} from "@/lib/export-analytics";

interface Props {
  /** Called at click time, so it always exports the latest data. */
  getTables: () => ReportTable[];
  preparedFor?: string;
  disabled?: boolean;
}

export function ExportMenu({ getTables, preparedFor, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<"xlsx" | "pdf" | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  async function run(kind: "xlsx" | "pdf") {
    const tables = getTables();
    if (tables.length === 0) {
      toast.error("Nothing to export yet.");
      return;
    }
    setOpen(false);
    setBusy(kind);
    try {
      if (kind === "xlsx") await exportExcel(tables);
      else await exportPdf(tables, { preparedFor });
      toast.success(kind === "xlsx" ? "Excel exported." : "PDF exported.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed");
    } finally {
      setBusy(null);
    }
  }

  const item =
    "flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm text-forest-deep hover:bg-[#00683a]/5";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={disabled || busy !== null}
        className="flex items-center gap-2 rounded-lg border border-forest-deep/15 bg-white px-3.5 py-2 text-sm font-medium text-forest-deep transition hover:bg-[#00683a]/5 disabled:opacity-50"
      >
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Download className="h-4 w-4" />
        )}
        Export
        <ChevronDown className="h-3.5 w-3.5 text-forest-deep/50" />
      </button>

      {open && (
        <div className="absolute right-0 z-20 mt-1.5 w-48 overflow-hidden rounded-xl border border-forest-deep/10 bg-white shadow-lg">
          <button type="button" className={item} onClick={() => run("xlsx")}>
            <FileSpreadsheet className="h-4 w-4 text-[#00683a]" />
            Excel (.xlsx)
          </button>
          <button type="button" className={item} onClick={() => run("pdf")}>
            <FileText className="h-4 w-4 text-red-600" />
            PDF report
          </button>
        </div>
      )}
    </div>
  );
}
