// lib/export-contact-submissions.ts
// Client-side export helpers. Libraries are loaded on demand so they
// don't add weight to the initial admin bundle.
import type { ContactSubmission } from "@/types/contact-submission";

const HEADERS = [
  "Name",
  "Email",
  "Subject",
  "Message",
  "Read",
  "Email Notification",
  "Received",
];

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function toRows(items: ContactSubmission[]): string[][] {
  return items.map((s) => [
    s.name,
    s.email,
    s.subject,
    s.message,
    s.is_read ? "Read" : "Unread",
    s.email_sent ? "Sent" : "Failed",
    formatDateTime(s.created_at),
  ]);
}

function fileStamp() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

export async function exportContactSubmissionsToExcel(
  items: ContactSubmission[],
) {
  const XLSX = await import("xlsx");

  const sheet = XLSX.utils.aoa_to_sheet([HEADERS, ...toRows(items)]);
  sheet["!cols"] = [
    { wch: 24 }, // Name
    { wch: 32 }, // Email
    { wch: 30 }, // Subject
    { wch: 80 }, // Message
    { wch: 10 }, // Read
    { wch: 18 }, // Email Notification
    { wch: 22 }, // Received
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Contact Submissions");
  XLSX.writeFile(workbook, `contact-submissions-${fileStamp()}.xlsx`);
}

export async function exportContactSubmissionsToPdf(
  items: ContactSubmission[],
) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });

  doc.setFontSize(16);
  doc.text("Contact Submissions", 40, 40);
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
    styles: { fontSize: 8, cellPadding: 5, valign: "top" },
    headStyles: { fillColor: [0, 104, 58] }, // #00683a, matches the admin accent
    alternateRowStyles: { fillColor: [249, 250, 251] }, // gray-50
    columnStyles: {
      0: { cellWidth: 80 }, // Name
      1: { cellWidth: 110 }, // Email
      2: { cellWidth: 100 }, // Subject
      3: { cellWidth: "auto" }, // Message wraps and takes the remaining width
      4: { cellWidth: 40 }, // Read
      5: { cellWidth: 55 }, // Email Notification
      6: { cellWidth: 80 }, // Received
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

  doc.save(`contact-submissions-${fileStamp()}.pdf`);
}
