// lib/export-feedbacks.ts
// Client-side export helpers. Libraries are loaded on demand so they
// don't add weight to the initial admin bundle.
import type { Feedback } from "@/types/feedback";

const HEADERS = [
  "Customer",
  "Position",
  "Company",
  "Feedback",
  "Status",
  "Order",
];

function toRows(items: Feedback[]): (string | number)[][] {
  return items.map((f) => [
    f.name,
    f.position,
    f.company,
    f.quote,
    f.is_active ? "Active" : "Hidden",
    f.sort_order,
  ]);
}

function fileStamp() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

export async function exportFeedbacksToExcel(items: Feedback[]) {
  const XLSX = await import("xlsx");

  const sheet = XLSX.utils.aoa_to_sheet([HEADERS, ...toRows(items)]);
  sheet["!cols"] = [
    { wch: 26 }, // Customer
    { wch: 28 }, // Position
    { wch: 26 }, // Company
    { wch: 80 }, // Feedback
    { wch: 12 }, // Status
    { wch: 8 }, // Order
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Feedback");
  XLSX.writeFile(workbook, `feedback-${fileStamp()}.xlsx`);
}

export async function exportFeedbacksToPdf(items: Feedback[]) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });

  doc.setFontSize(16);
  doc.text("Customer Feedback", 40, 40);
  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text(
    `Exported ${new Date().toLocaleString("en-PH")} · ${items.length} record(s)`,
    40,
    56,
  );

  autoTable(doc, {
    startY: 72,
    head: [HEADERS],
    body: toRows(items),
    styles: { fontSize: 9, cellPadding: 5, valign: "top" },
    headStyles: { fillColor: [0, 104, 58] }, // #00683a, matches the admin accent
    alternateRowStyles: { fillColor: [249, 250, 251] }, // gray-50
    columnStyles: {
      0: { cellWidth: 100 }, // Customer
      1: { cellWidth: 110 }, // Position
      2: { cellWidth: 100 }, // Company
      3: { cellWidth: "auto" }, // Feedback wraps and takes the remaining width
      4: { cellWidth: 50 }, // Status
      5: { cellWidth: 40, halign: "right" }, // Order
    },
    didDrawPage: () => {
      const page = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(
        `Page ${page}`,
        doc.internal.pageSize.getWidth() - 40,
        doc.internal.pageSize.getHeight() - 20,
        { align: "right" },
      );
    },
  });

  doc.save(`feedback-${fileStamp()}.pdf`);
}
