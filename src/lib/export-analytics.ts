export interface ReportTable {
  title: string;
  head: string[];
  rows: (string | number)[][];
}

const stamp = () => new Date().toISOString().slice(0, 10);

/** One sheet per table. */
export async function exportExcel(tables: ReportTable[], name = "analytics") {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();

  tables.forEach((t) => {
    const ws = XLSX.utils.aoa_to_sheet([t.head, ...t.rows]);
    ws["!cols"] = t.head.map((h, i) => ({
      wch: Math.min(
        50,
        Math.max(h.length, ...t.rows.map((r) => String(r[i] ?? "").length)) + 2,
      ),
    }));
    // Excel sheet names: max 31 chars, no \ / ? * [ ] :
    const sheet = t.title.replace(/[\\/?*[\]:]/g, "").slice(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, sheet);
  });

  XLSX.writeFile(wb, `${name}-${stamp()}.xlsx`);
}

/** All tables in one A4 report. */
export async function exportPdf(
  tables: ReportTable[],
  opts: { name?: string; preparedFor?: string } = {},
) {
  const { default: jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const left = 40;

  doc.setFontSize(18);
  doc.setTextColor(0, 104, 58);
  doc.text("Quanta Admin — Analytics Report", left, 46);

  doc.setFontSize(10);
  doc.setTextColor(110);
  doc.text(
    `${opts.preparedFor ? `Prepared for ${opts.preparedFor} · ` : ""}${new Date().toLocaleString("en-PH")}`,
    left,
    64,
  );

  let y = 90;

  tables.forEach((t) => {
    if (y > 740) {
      doc.addPage();
      y = 50;
    }

    doc.setFontSize(12);
    doc.setTextColor(30);
    doc.text(t.title, left, y);

    autoTable(doc, {
      startY: y + 8,
      head: [t.head],
      body: t.rows.length ? t.rows.map((r) => r.map(String)) : [["No data"]],
      margin: { left, right: left },
      styles: { fontSize: 9, cellPadding: 5 },
      headStyles: { fillColor: [0, 104, 58] },
      alternateRowStyles: { fillColor: [245, 248, 246] },
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    y = (doc as any).lastAutoTable.finalY + 28;
  });

  // page numbers
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(
      `Page ${i} of ${pages}`,
      doc.internal.pageSize.getWidth() - left,
      doc.internal.pageSize.getHeight() - 20,
      { align: "right" },
    );
  }

  doc.save(`${opts.name ?? "analytics"}-${stamp()}.pdf`);
}
