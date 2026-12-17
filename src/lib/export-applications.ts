// lib/export-applications.ts
// Client-side export helpers. Libraries are loaded on demand so they
import type { JobApplication } from "@/types/job-application";

const HEADERS = [
  "Applicant",
  "Email",
  "Position",
  "Location",
  "Applied",
  "Status",
];

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function toRows(applications: JobApplication[]): string[][] {
  return applications.map((a) => [
    a.full_name,
    a.email,
    a.position,
    a.location,
    formatDate(a.created_at),
    a.status,
  ]);
}

function fileStamp() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

export async function exportApplicationsToExcel(
  applications: JobApplication[],
) {
  const XLSX = await import("xlsx");

  const sheet = XLSX.utils.aoa_to_sheet([HEADERS, ...toRows(applications)]);
  sheet["!cols"] = [
    { wch: 26 }, // Applicant
    { wch: 32 }, // Email
    { wch: 28 }, // Position
    { wch: 22 }, // Location
    { wch: 14 }, // Applied
    { wch: 14 }, // Status
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Job Applications");
  XLSX.writeFile(workbook, `job-applications-${fileStamp()}.xlsx`);
}

export async function exportApplicationsToPdf(applications: JobApplication[]) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });

  doc.setFontSize(16);
  doc.text("Job Applications", 40, 40);
  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text(
    `Exported ${new Date().toLocaleString("en-PH")} · ${applications.length} record(s)`,
    40,
    56,
  );

  autoTable(doc, {
    startY: 72,
    head: [HEADERS],
    body: toRows(applications),
    styles: { fontSize: 9, cellPadding: 5 },
    headStyles: { fillColor: [17, 24, 39] }, // gray-900, matches the admin UI
    alternateRowStyles: { fillColor: [249, 250, 251] }, // gray-50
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

  doc.save(`job-applications-${fileStamp()}.pdf`);
}
