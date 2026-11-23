/**
 * Export and Print utilities for Excel (CSV) and PDF.
 */

/**
 * Exports data to an Excel-compatible CSV file with UTF-8 BOM.
 * @param {string} filename - e.g. "Fee_Records_2026.csv"
 * @param {string[]} headers - column titles e.g. ["Roll No", "Student Name", "Total Fee"]
 * @param {Array<Array<any>>} rows - 2D array of row cells
 */
export function exportToExcelCSV(filename, headers, rows) {
  const escapeCell = (cell) => {
    if (cell === null || cell === undefined) return '""';
    const str = String(cell).replace(/"/g, '""');
    return `"${str}"`;
  };

  const csvContent =
    "\uFEFF" +
    [
      headers.map(escapeCell).join(","),
      ...rows.map((row) => row.map(escapeCell).join(",")),
    ].join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename.endsWith(".csv") ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Opens a dedicated styled report page in a printable popup window
 * allowing instant Save-to-PDF or physical printing.
 */
export function printReportAsPdf({
  title = "Report",
  subtitle = "",
  badge = "",
  headers = [],
  rows = [],
  summaryKpis = [],
}) {
  const printWindow = window.open("", "_blank", "width=1000,height=700");
  if (!printWindow) {
    alert("Please allow popup windows in your browser to view and download the PDF report.");
    return;
  }

  const todayStr = new Date().toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const kpisHtml = summaryKpis.length
    ? `
    <div class="kpi-grid">
      ${summaryKpis
        .map(
          (k) => `
        <div class="kpi-card">
          <div class="kpi-label">${k.label}</div>
          <div class="kpi-value ${k.color ? `color-${k.color}` : ""}">${k.value}</div>
        </div>
      `
        )
        .join("")}
    </div>`
    : "";

  const tableHeaderHtml = headers.map((h) => `<th>${h}</th>`).join("");
  const tableRowsHtml = rows
    .map(
      (r) =>
        `<tr>${r
          .map((cell) => `<td>${cell !== null && cell !== undefined ? cell : "—"}</td>`)
          .join("")}</tr>`
    )
    .join("");

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${title} - Shreeji Institute</title>
  <style>
    @page {
      size: A4 landscape;
      margin: 12mm;
    }
    * {
      box-sizing: border-box;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    }
    body {
      margin: 0;
      padding: 16px;
      color: #1e293b;
      background: #ffffff;
      font-size: 11px;
    }
    .header-bar {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #D92626;
      padding-bottom: 12px;
      margin-bottom: 14px;
    }
    .brand-title {
      font-size: 18px;
      font-weight: 800;
      color: #D92626;
      letter-spacing: -0.3px;
    }
    .brand-sub {
      font-size: 10px;
      color: #64748b;
      margin-top: 2px;
    }
    .report-title-box {
      text-align: right;
    }
    .report-title {
      font-size: 14px;
      font-weight: 700;
      color: #0f172a;
    }
    .report-meta {
      font-size: 9.5px;
      color: #64748b;
      margin-top: 2px;
    }
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      background: #fef2f2;
      color: #D92626;
      border: 1px solid #fecaca;
      font-weight: 600;
      font-size: 9px;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
      gap: 8px;
      margin-bottom: 14px;
    }
    .kpi-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 8px 12px;
    }
    .kpi-label {
      font-size: 8.5px;
      color: #64748b;
      text-transform: uppercase;
      font-weight: 600;
    }
    .kpi-value {
      font-size: 14px;
      font-weight: 700;
      color: #0f172a;
      margin-top: 2px;
    }
    .color-green { color: #16a34a; }
    .color-red { color: #dc2626; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 6px;
      font-size: 10px;
    }
    th {
      background: #f1f5f9;
      color: #0f172a;
      text-align: left;
      font-weight: 700;
      padding: 7px 9px;
      border: 1px solid #cbd5e1;
      font-size: 9.5px;
      white-space: nowrap;
    }
    td {
      padding: 6px 9px;
      border: 1px solid #e2e8f0;
      color: #334155;
    }
    tr:nth-child(even) td {
      background: #f8fafc;
    }
    .footer-bar {
      margin-top: 18px;
      padding-top: 8px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      color: #94a3b8;
      font-size: 8.5px;
    }
    .no-print {
      margin-bottom: 12px;
      display: flex;
      gap: 8px;
    }
    .print-btn {
      background: #D92626;
      color: white;
      border: none;
      padding: 6px 14px;
      border-radius: 4px;
      font-weight: 600;
      cursor: pointer;
      font-size: 11px;
    }
    .close-btn {
      background: #e2e8f0;
      color: #1e293b;
      border: none;
      padding: 6px 12px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 11px;
    }
    @media print {
      .no-print {
        display: none !important;
      }
      body {
        padding: 0;
      }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <button class="print-btn" onclick="window.print()">🖨️ Print / Save as PDF</button>
    <button class="close-btn" onclick="window.close()">Close</button>
  </div>

  <div class="header-bar">
    <div>
      <div class="brand-title">SHREEJI INSTITUTE</div>
      <div class="brand-sub">Commerce &amp; Computer Education Centre | Official Management Report</div>
    </div>
    <div class="report-title-box">
      <div class="report-title">${title} ${badge ? `<span class="badge">${badge}</span>` : ""}</div>
      <div class="report-meta">${subtitle ? `${subtitle} &bull; ` : ""}Generated: ${todayStr}</div>
    </div>
  </div>

  ${kpisHtml}

  <table>
    <thead>
      <tr>${tableHeaderHtml}</tr>
    </thead>
    <tbody>
      ${tableRowsHtml}
    </tbody>
  </table>

  <div class="footer-bar">
    <span>Shreeji Institute Management Records &bull; Confidential &bull; ${rows.length} total entries</span>
    <span>Page 1 of 1</span>
  </div>

  <script>
    // Auto-trigger print dialog on load
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 400);
    };
  </script>
</body>
</html>
  `;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}
