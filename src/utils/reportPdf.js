/**
 * Proovix â€” report PDF builders.
 * jsPDF is loaded only when downloading (same pattern as the payslip).
 */

import { theme } from "../config/theme.js";

const INK = theme.pdf.ink;
const MUTED = theme.pdf.muted;
const LINE = theme.pdf.line;
const SOFT = theme.pdf.soft;

const STATUS_LABEL = {
  approved: "Approved",
  rejected: "Rejected",
  pending_review: "Pending",
  in_progress: "In progress",
};

const safeNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const formatMoney = (value) =>
  `Rs ${Math.round(safeNumber(value)).toLocaleString("en-PK")}`;

const formatHours = (value) => `${safeNumber(value).toFixed(2)} h`;

const formatNumber = (value, digits = 2) =>
  safeNumber(value).toFixed(digits);

const formatDate = (value) => {
  if (!value) return "â€”";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "â€”";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value) => {
  if (!value) return "â€”";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "â€”";
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const monthLabel = (month) => {
  if (!month) return "";
  const [year, monthNumber] = String(month).split("-").map(Number);
  const date = new Date(year, monthNumber - 1, 1);
  if (Number.isNaN(date.getTime())) return month;
  return date.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
};

const truncate = (doc, text, width) => {
  const value = String(text || "â€”");
  const lines = doc.splitTextToSize(value, width);
  return lines[0] || "â€”";
};

const workerName = (row) =>
  row?.workerSnapshot?.name || row?.worker?.name || "Unknown worker";

const statusLabel = (status) => STATUS_LABEL[status] || status || "â€”";

/* ------------------------------------------------------------------ */
/* Monthly summary PDF                                                 */
/* ------------------------------------------------------------------ */

export const downloadMonthlyReportPdf = async (report, options = {}) => {
  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 14;

  const summary = report?.summary || {};
  const byWorker = report?.byWorker || [];
  const bySite = report?.bySite || [];
  const rows = report?.rows || [];

  const drawHeader = () => {
    doc.setFillColor(...INK);
    doc.rect(0, 0, W, 26, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(17);
    doc.setTextColor(...theme.pdf.white);
    doc.text("Proovix", M, 13);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...theme.pdf.mutedLight);
    doc.text("Work proof & attendance", M, 20);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(...theme.pdf.white);
    doc.text("MONTHLY WORK REPORT", W - M, 13, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...theme.pdf.mutedLight);
    doc.text(
      `${monthLabel(report?.month)}  â€¢  Generated ${formatDate(new Date())}`,
      W - M,
      20,
      { align: "right" }
    );

    return 36;
  };

  const sectionTitle = (title, y) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...INK);
    doc.text(title, M, y);

    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.3);
    doc.line(M, y + 2, W - M, y + 2);

    return y + 9;
  };

  let y = drawHeader();

  /* ---- Summary cards ---- */
  const cards = [
    {
      label: "APPROVED TASKS",
      value: String(summary.approved ?? summary.totalTasks ?? 0),
    },
    { label: "TOTAL HOURS", value: formatHours(summary.totalHours) },
    { label: "TOTAL AMOUNT", value: formatMoney(summary.totalAmount) },
    { label: "WORKERS", value: String(byWorker.length) },
  ];

  const gap = 5;
  const cardW = (W - M * 2 - gap * 3) / 4;
  const cardH = 20;

  cards.forEach((card, index) => {
    const x = M + index * (cardW + gap);

    doc.setFillColor(...SOFT);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, cardW, cardH, 2.5, 2.5, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(card.label, x + 5, y + 7);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...INK);
    doc.text(card.value, x + 5, y + 15);
  });

  y += cardH + 10;

  /* ---- By worker ---- */
  y = sectionTitle("By worker", y);

  const workerCols = [
    { label: "WORKER", width: 120, align: "left" },
    { label: "TASKS", width: 30, align: "right" },
    { label: "HOURS", width: 40, align: "right" },
    { label: "AMOUNT", width: W - M * 2 - 190, align: "right" },
  ];

  const drawTableHeader = (columns, top) => {
    doc.setFillColor(...SOFT);
    doc.rect(M, top, W - M * 2, 7, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);

    let x = M + 3;
    columns.forEach((column) => {
      doc.text(
        column.label,
        column.align === "right" ? x + column.width - 6 : x,
        top + 4.7,
        column.align === "right" ? { align: "right" } : undefined
      );
      x += column.width;
    });

    return top + 7;
  };

  const drawTableRow = (columns, values, top, strong = false) => {
    let x = M + 3;

    doc.setFont("helvetica", strong ? "bold" : "normal");
    doc.setFontSize(9);
    doc.setTextColor(...INK);

    columns.forEach((column, index) => {
      const value = truncate(doc, values[index], column.width - 8);
      doc.text(
        value,
        column.align === "right" ? x + column.width - 6 : x,
        top + 5,
        column.align === "right" ? { align: "right" } : undefined
      );
      x += column.width;
    });

    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.2);
    doc.line(M, top + 7, W - M, top + 7);

    return top + 7;
  };

  y = drawTableHeader(workerCols, y);

  if (byWorker.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text("No approved work recorded for this month.", M + 3, y + 5);
    y += 9;
  } else {
    byWorker.forEach((item) => {
      if (y + 7 > H - 18) {
        doc.addPage();
        y = drawHeader();
        y = drawTableHeader(workerCols, y);
      }

      y = drawTableRow(
        workerCols,
        [
          item.name || "Unknown worker",
          String(item.tasks ?? 0),
          formatNumber(item.hours),
          formatMoney(item.amount),
        ],
        y
      );
    });
  }

  y += 10;

  /* ---- By site ---- */
  y = sectionTitle("By site", y);

  const siteCols = [
    { label: "SITE", width: 150, align: "left" },
    { label: "TASKS", width: 30, align: "right" },
    { label: "HOURS", width: 40, align: "right" },
    { label: "AMOUNT", width: W - M * 2 - 220, align: "right" },
  ];

  y = drawTableHeader(siteCols, y);

  if (bySite.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text("No site data for this month.", M + 3, y + 5);
    y += 9;
  } else {
    bySite.forEach((item) => {
      if (y + 7 > H - 18) {
        doc.addPage();
        y = drawHeader();
        y = drawTableHeader(siteCols, y);
      }

      y = drawTableRow(
        siteCols,
        [
          item.site || "Unnamed site",
          String(item.tasks ?? 0),
          formatNumber(item.hours),
          formatMoney(item.amount),
        ],
        y
      );
    });
  }

  y += 10;

  /* ---- Detail rows ---- */
  const detailCols = [
    { label: "DATE", width: 22, align: "left" },
    { label: "TASK", width: 58, align: "left" },
    { label: "SITE", width: 42, align: "left" },
    { label: "WORKER", width: 38, align: "left" },
    { label: "IN", width: 17, align: "left" },
    { label: "OUT", width: 17, align: "left" },
    { label: "HOURS", width: 16, align: "right" },
    { label: "AMOUNT", width: 25, align: "right" },
    { label: "STATUS", width: 25, align: "left" },
  ];

  const drawDetailHeader = (top) => {
    if (top > H - 30) {
      doc.addPage();
      top = drawHeader();
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...INK);
    doc.text("Work records", M, top);

    doc.setDrawColor(...LINE);
    doc.line(M, top + 2, W - M, top + 2);

    return drawTableHeader(detailCols, top + 6);
  };

  y = drawDetailHeader(y);

  if (rows.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text("No work records for this month.", M + 3, y + 5);
    y += 9;
  } else {
    rows.forEach((row) => {
      if (y + 7 > H - 18) {
        doc.addPage();
        y = drawHeader();
        y = drawDetailHeader(y);
      }

      y = drawTableRow(
        detailCols,
        [
          formatDate(row.checkIn?.time),
          row.taskSnapshot?.title || "â€”",
          row.taskSnapshot?.siteName || "â€”",
          workerName(row),
          formatTime(row.checkIn?.time),
          formatTime(row.checkOut?.time),
          formatNumber(row.totalHours),
          formatMoney(row.totalAmount),
          statusLabel(row.status),
        ],
        y
      );
    });
  }

  /* ---- Footer on every page ---- */
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.3);
    doc.line(M, H - 14, W - M, H - 14);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(
      `Proovix â€¢ ${options.managerName || "Manager"} â€¢ ${monthLabel(report?.month)}`,
      M,
      H - 9
    );
    doc.text(`Page ${page} of ${pages}`, W - M, H - 9, { align: "right" });
  }

  doc.save(`proovix-monthly-${report?.month || "report"}.pdf`);
};

/* ------------------------------------------------------------------ */
/* Single task detail PDF (with photos)                                */
/* ------------------------------------------------------------------ */

const loadImageAsDataUrl = (url) =>
  new Promise((resolve, reject) => {
    if (!url) {
      reject(new Error("No image URL"));
      return;
    }

    const image = new Image();
    image.crossOrigin = "anonymous";

    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        canvas.getContext("2d").drawImage(image, 0, 0);
        resolve({
          dataUrl: canvas.toDataURL("image/jpeg", 0.82),
          width: image.naturalWidth,
          height: image.naturalHeight,
        });
      } catch (error) {
        reject(error);
      }
    };

    image.onerror = () => reject(new Error("Image load failed"));
    image.src = url;
  });

const drawPhoto = async (doc, url, x, y, boxW, boxH, label) => {
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.3);
  doc.roundedRect(x, y, boxW, boxH, 2, 2, "D");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text(label, x + 3, y - 3);

  try {
    const image = await loadImageAsDataUrl(url);
    const scale = Math.min(boxW / image.width, boxH / image.height);
    const drawW = image.width * scale;
    const drawH = image.height * scale;

    doc.addImage(
      image.dataUrl,
      "JPEG",
      x + (boxW - drawW) / 2,
      y + (boxH - drawH) / 2,
      drawW,
      drawH
    );
  } catch {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text("Photo could not be loaded", x + boxW / 2, y + boxH / 2, {
      align: "center",
    });
  }
};

export const downloadTaskReportPdf = async (row, options = {}) => {
  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 16;

  /* Header */
  doc.setFillColor(...INK);
  doc.rect(0, 0, W, 26, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.setTextColor(...theme.pdf.white);
  doc.text("Proovix", M, 13);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...theme.pdf.mutedLight);
  doc.text("Work proof record", M, 20);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...theme.pdf.white);
  doc.text("TASK REPORT", W - M, 13, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...theme.pdf.mutedLight);
  doc.text(`Generated ${formatDate(new Date())}`, W - M, 20, {
    align: "right",
  });

  /* Title */
  let y = 40;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...INK);
  const titleLines = doc.splitTextToSize(
    row?.taskSnapshot?.title || "Field task",
    W - M * 2
  );
  doc.text(titleLines.slice(0, 2), M, y);
  y += titleLines.slice(0, 2).length * 7 + 2;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...MUTED);
  doc.text(row?.taskSnapshot?.siteName || "No site name", M, y);
  y += 10;

  /* Info rows */
  const info = [
    ["Worker", workerName(row)],
    ["Status", statusLabel(row?.status)],
    ["Check-in", `${formatDate(row?.checkIn?.time)}  ${formatTime(row?.checkIn?.time)}`],
    ["Check-out", `${formatDate(row?.checkOut?.time)}  ${formatTime(row?.checkOut?.time)}`],
    ["Total hours", formatHours(row?.totalHours)],
    ["Hourly rate", formatMoney(row?.hourlyRate)],
    ["Total amount", formatMoney(row?.totalAmount)],
  ];

  doc.setFillColor(...SOFT);
  doc.setDrawColor(...LINE);
  doc.roundedRect(M, y, W - M * 2, 46, 2.5, 2.5, "FD");

  info.forEach(([label, value], index) => {
    const column = index % 2;
    const lineIndex = Math.floor(index / 2);
    const x = M + 6 + column * ((W - M * 2) / 2);
    const rowY = y + 9 + lineIndex * 9;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(label.toUpperCase(), x, rowY);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...INK);
    doc.text(String(value || "â€”"), x, rowY + 4.5);
  });

  y += 56;

  /* Review reason */
  if (row?.review?.reason) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...theme.pdf.rose);
    doc.text("Rejection reason", M, y);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(...INK);
    const reasonLines = doc.splitTextToSize(row.review.reason, W - M * 2);
    doc.text(reasonLines.slice(0, 3), M, y + 5);
    y += Math.min(reasonLines.length, 3) * 5 + 8;
  }

  /* Photos */
  const photoW = (W - M * 2 - 8) / 2;
  const photoH = 72;

  if (y + photoH + 12 > H - 18) {
    doc.addPage();
    y = 24;
  }

  await drawPhoto(
    doc,
    row?.checkIn?.photoUrl,
    M,
    y + 4,
    photoW,
    photoH,
    "CHECK-IN PHOTO"
  );

  await drawPhoto(
    doc,
    row?.checkOut?.photoUrl,
    M + photoW + 8,
    y + 4,
    photoW,
    photoH,
    "CHECK-OUT PHOTO"
  );

  y += photoH + 14;

  /* Location */
  const latitude = row?.checkIn?.latitude;
  const longitude = row?.checkIn?.longitude;

  if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text(
      `Check-in location: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
      M,
      y
    );

    doc.setTextColor(...theme.pdf.blue);
    doc.textWithLink(
      "View on Google Maps",
      M,
      y + 5,
      { url: `https://www.google.com/maps?q=${latitude},${longitude}` }
    );
    y += 14;
  }

  /* Footer */
  doc.setDrawColor(...LINE);
  doc.line(M, H - 16, W - M, H - 16);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  doc.text(
    `Proovix â€¢ ${options.managerName || "Manager"} â€¢ This record was generated from worker GPS and photo proof.`,
    M,
    H - 10
  );

  const slug = String(row?.taskSnapshot?.title || "task")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);

  doc.save(`proovix-task-${slug || "report"}.pdf`);
};
