import { useContext, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import {
  Search,
  X,
  ArrowDownUp,
  CheckCircle2,
  XCircle,
  ClipboardList,
  Receipt,
  Clock,
  UserRound,
  CalendarDays,
  FileText,
  Wallet,
  Download,
  Loader2,
  Landmark,
  CreditCard,
} from "lucide-react";

import { context } from "../context/context.jsx";
import { theme } from "../config/theme.js";
import LoadingState from "./LoadingState.jsx";
import useVerification from "../hooks/useVerification.jsx";

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

const KINDS = {
  approved: {
    person: "approvedBy",
    badge: "Approved",
    badgeStyle: "border-emerald-500/20 bg-emerald-500/10 text-emerald-600",
    messageLabel: "Approval message",
    noMessage: "No approval message.",
  },
  rejected: {
    person: "rejectedBy",
    badge: "Rejected",
    badgeStyle: "border-rose-500/20 bg-rose-500/10 text-rose-600",
    messageLabel: "Reason",
    noMessage: "No reason was given.",
  },
};

const FILTERS = [
  { id: "all", label: "All" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
];

const PAGE_SIZE = 10;
const LONG_MESSAGE = 90;

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const isValidDate = (date) => date && !Number.isNaN(new Date(date).getTime());

const formatDate = (date) =>
  isValidDate(date)
    ? new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "N/A";

const formatTime = (date) =>
  isValidDate(date)
    ? new Date(date).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

const formatStamp = (date) =>
  isValidDate(date) ? `${formatDate(date)}, ${formatTime(date)}` : "N/A";

const timeOf = (item) => (item.createdAt ? new Date(item.createdAt).getTime() : 0);

const rowId = (item) => `${item.kind}-${item._id}`;

// PDF ki font ke liye nbsp ko normal space bana dete hain
const formatMoney = (amount) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 2,
  })
    .format(Number(amount || 0))
    .replace(/\u00a0/g, " ");

// Rejection text: naya record `reason` rakhta hai, purane record mein message ke andar hota hai
const rejectionText = (item) => {
  if (item.reason) return item.reason;

  const message = item.message || "";
  const index = message.lastIndexOf("Reason:");

  return index >= 0 ? message.slice(index + 7).trim() : message;
};

/* ------------------------------------------------------------------ */
/* Payslip data (modal aur PDF dono isi se banate hain)                 */
/* ------------------------------------------------------------------ */

const buildPayslip = (item) => {
  const p = item.payslip;
  const paid = p.status === "paid";
  const rate = Number(p.hourlyRate || 0);
  const hours = Number(p.workingHours || 0);
  const total = Number(p.totalAmount || 0);

  // Banking details: khali rows nahi dikhte, aur wallet number account number jaisa ho to dobara nahi
  const paymentRows = [
    { label: "Account holder", value: p.accountHolderName },
    { label: "Bank / wallet", value: p.bankName },
    { label: "Account number", value: p.accountNumber },
    ...(p.jazzcashOrEasypaisa && p.jazzcashOrEasypaisa !== p.accountNumber
      ? [{ label: "JazzCash / Easypaisa", value: p.jazzcashOrEasypaisa }]
      : []),
  ].filter((row) => row.value);

  return {
    paid,
    total,
    id: p._id,
    title: item.task?.title || "Untitled task",
    calculation: `${rate} × ${hours}`,
    sections: [
      {
        title: "Task information",
        icon: FileText,
        rows: [
          { label: "Task name", value: item.task?.title || "Untitled task" },
          { label: "Task ID", value: item.task?._id || p.task },
          { label: "Task status", value: item.task?.status || "approved" },
        ],
      },
      {
        title: "Payment breakdown",
        icon: Wallet,
        rows: [
          { label: "Hourly rate", value: `${formatMoney(rate)} / hour` },
          { label: "Working hours", value: `${hours.toFixed(2)} hours` },
          { label: "Calculation", value: `${rate} × ${hours}` },
          { label: "Total amount", value: formatMoney(total), strong: true },
        ],
      },
      {
        title: "Approved by",
        icon: UserRound,
        rows: [
          { label: "Manager", value: item.approvedBy?.name },
          { label: "Email", value: item.approvedBy?.email },
        ],
      },
      {
        title: "Record details",
        icon: CalendarDays,
        rows: [
          { label: "Approved on", value: formatStamp(item.createdAt) },
          { label: "Payslip generated", value: formatStamp(p.createdAt) },
          { label: "Payslip ID", value: p._id },
          ...(paid && p.paidAt
            ? [{ label: "Paid on", value: formatStamp(p.paidAt) }]
            : []),
        ],
      },
      ...(paymentRows.length
        ? [{ title: "Payment account", icon: Landmark, rows: paymentRows }]
        : []),
    ],
  };
};

/* ------------------------------------------------------------------ */
/* PDF (landscape A4, jsPDF)                                            */
/* ------------------------------------------------------------------ */

const downloadPayslipPdf = async (item) => {
  const { jsPDF } = await import("jspdf"); // zaroorat par hi load hoga
  const slip = buildPayslip(item);

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth(); // 297
  const H = doc.internal.pageSize.getHeight(); // 210
  const M = 14;

  const ink = theme.pdf.ink;
  const muted = theme.pdf.muted;
  const line = theme.pdf.line;

  const text = (value, x, y, opts, size, style = "normal", color = ink) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    doc.text(value, x, y, opts);
  };

  /* Header band */
  doc.setFillColor(...ink);
  doc.rect(0, 0, W, 28, "F");
  text("Proovix", M, 14, undefined, 18, "bold", theme.pdf.white);
  text("Payment record", M, 21, undefined, 9, "normal", theme.pdf.mutedLight);
  text("PAYSLIP", W - M, 14, { align: "right" }, 16, "bold", theme.pdf.white);
  text(`Generated ${formatDate(new Date())}`, W - M, 21, { align: "right" }, 9, "normal", theme.pdf.mutedLight);

  /* Left summary card */
  const cardX = M;
  const cardY = 38;
  const cardW = 84;
  const cardH = 118;
  const pad = 7;

  doc.setFillColor(...theme.pdf.soft);
  doc.setDrawColor(...line);
  doc.setLineWidth(0.3);
  doc.roundedRect(cardX, cardY, cardW, cardH, 3, 3, "FD");

  text("TOTAL PAYMENT", cardX + pad, cardY + 12, undefined, 8, "bold", muted);
  text(formatMoney(slip.total), cardX + pad, cardY + 23, undefined, 20, "bold");

  // Status pill
  const pillColor = slip.paid ? theme.pdf.pillPaidBg : theme.pdf.pillUnpaidBg;
  const pillText = slip.paid ? theme.pdf.pillPaidText : theme.pdf.pillUnpaidText;
  doc.setFillColor(...pillColor);
  doc.roundedRect(cardX + pad, cardY + 29, 24, 7, 2, 2, "F");
  text(slip.paid ? "PAID" : "UNPAID", cardX + pad + 12, cardY + 33.8, { align: "center" }, 8, "bold", pillText);

  doc.setDrawColor(...line);
  doc.line(cardX + pad, cardY + 44, cardX + cardW - pad, cardY + 44);

  text("TASK", cardX + pad, cardY + 53, undefined, 8, "bold", muted);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  const titleLines = doc.splitTextToSize(slip.title, cardW - pad * 2).slice(0, 3);
  text(titleLines, cardX + pad, cardY + 60, undefined, 11, "bold");

  text("CALCULATION", cardX + pad, cardY + 90, undefined, 8, "bold", muted);
  text(slip.calculation, cardX + pad, cardY + 97, undefined, 11, "normal");
  text("hourly rate × working hours", cardX + pad, cardY + 103, undefined, 8, "normal", muted);

  /* Right: detail sections in two columns */
  const gap = 10;
  const left = cardX + cardW + gap;
  const colW = (W - M - left - gap) / 2;

  const drawSection = (section, x, y) => {
    text(section.title, x, y, undefined, 10.5, "bold");
    doc.setDrawColor(...line);
    doc.line(x, y + 2.2, x + colW, y + 2.2);

    let cy = y + 10;
    section.rows.forEach((row) => {
      doc.setFont("helvetica", row.strong ? "bold" : "normal");
      doc.setFontSize(row.strong ? 10 : 9);
      const lines = doc.splitTextToSize(String(row.value || "N/A"), colW * 0.6);
      text(row.label, x, cy, undefined, 9, "normal", muted);
      text(lines, x + colW, cy, { align: "right" }, row.strong ? 10 : 9, row.strong ? "bold" : "normal");
      cy += Math.max(1, lines.length) * 4.3 + 4.2;
    });

    return cy + 4;
  };

  const [taskInfo, breakdown, approver, record, payment] = slip.sections;
  const col1 = left;
  const col2 = left + colW + gap;

  const afterTask = drawSection(taskInfo, col1, cardY + 4);
  const afterApprover = drawSection(approver, col1, afterTask + 2);
  if (payment) drawSection(payment, col1, afterApprover + 2);

  const afterBreakdown = drawSection(breakdown, col2, cardY + 4);
  drawSection(record, col2, afterBreakdown + 2);

  /* Footer */
  doc.setDrawColor(...line);
  doc.line(M, H - 18, W - M, H - 18);
  text("This payslip is generated by Proovix.", W / 2, H - 11, { align: "center" }, 8, "normal", muted);

  const slug = slip.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);
  doc.save(`payslip-${slug || "task"}-${String(slip.id || "").slice(-6)}.pdf`);
};

const runDownload = async (item) => {
  try {
    await downloadPayslipPdf(item);
  } catch (error) {
    console.error("Payslip PDF error:", error);
    toast.error("Could not create the PDF. Please try again.");
  }
};

/* ------------------------------------------------------------------ */
/* Small components                                                    */
/* ------------------------------------------------------------------ */

function StatusBadge({ kind }) {
  const config = KINDS[kind];
  const Icon = kind === "approved" ? CheckCircle2 : XCircle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium ${config.badgeStyle}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {config.badge}
    </span>
  );
}

function PaidBadge({ paid }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium ${
        paid
          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600"
          : "border-amber-500/20 bg-amber-500/10 text-amber-600"
      }`}
    >
      {paid ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
      {paid ? "Paid" : "Unpaid"}
    </span>
  );
}

function MessageText({ text, open, onToggle }) {
  const isLong = text.length > LONG_MESSAGE;

  return (
    <div className="min-w-0">
      <p
        className={`break-words text-sm leading-relaxed text-slate-400 ${
          open || !isLong ? "" : "line-clamp-2"
        }`}
      >
        {text}
      </p>

      {isLong && (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className={`mt-1.5 rounded text-xs font-medium text-blue-600 hover:text-blue-700 ${focusRing}`}
        >
          {open ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}

function DetailRow({ label, value, strong }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <span className="shrink-0 text-sm text-slate-500">{label}</span>
      <span
        className={`min-w-0 break-words text-right text-sm ${
          strong ? "font-bold text-blue-600" : "font-medium text-slate-800"
        }`}
      >
        {value || "N/A"}
      </span>
    </div>
  );
}

// Ek button jo PDF banata hai: icon ho ya label ke saath (modal mein)
function DownloadButton({ item, withLabel = false }) {
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    setBusy(true);
    await runDownload(item);
    setBusy(false);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-label="Download payslip as PDF"
      title="Download PDF"
      className={
        withLabel
          ? `flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-60 sm:flex-none ${focusRing}`
          : `flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-slate-100 text-slate-400 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 ${focusRing}`
      }
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
      {withLabel && "Download PDF"}
    </button>
  );
}

function PayButton({ onClick, loading, large = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing} ${
        large ? "h-10 flex-1 rounded-xl px-5 text-sm sm:flex-none" : "h-9 px-4 text-xs"
      }`}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
      {loading ? "Processing..." : "Pay"}
    </button>
  );
}

// Payslip ke saare buttons ek jagah: View, Paid/Unpaid, Download, Pay
function PayslipActions({ item, isManager, payingId, onView, onPay }) {
  const payslip = item.payslip;

  if (item.kind !== "approved" || !payslip) {
    return <span className="text-xs text-slate-500">No payslip</span>;
  }

  const paid = payslip.status === "paid";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => onView(item)}
        className={`inline-flex h-9 items-center gap-2 rounded-lg border border-blue-500/25 bg-blue-600/10 px-3 text-xs font-semibold text-blue-600 transition hover:bg-blue-700/15 ${focusRing}`}
      >
        <Receipt className="h-4 w-4" />
        View payslip
      </button>

      <PaidBadge paid={paid} />

      {paid && <DownloadButton item={item} />}

      {isManager && !paid && (
        <PayButton onClick={() => onPay(payslip._id)} loading={payingId === payslip._id} />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* One row (card on phones, wide row on desktop)                       */
/* ------------------------------------------------------------------ */

function ReviewRow({ item, open, onToggle, isManager, payingId, onView, onPay }) {
  const kind = KINDS[item.kind];
  const person = item[kind.person];

  return (
    <article className="rounded-2xl border border-slate-200 bg-[var(--color-white)] p-4 sm:p-5">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_120px_auto] lg:items-center lg:gap-6">
        {/* Task */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="break-words text-sm font-semibold text-slate-900">
              {item.task?.title || "Untitled task"}
            </h3>
            <StatusBadge kind={item.kind} />
          </div>
          <p className="mt-1 font-mono text-[11px] text-slate-500">
            #{item.task?._id?.slice(-8) || "N/A"}
          </p>
        </div>

        {/* Reviewer */}
        <div className="min-w-0">
          <p className="text-xs text-slate-500">Reviewed by</p>
          <p className="mt-0.5 break-words text-sm font-medium text-slate-800">
            {person?.name || "Unknown"}
          </p>
          <p className="break-all text-xs text-slate-500">{person?.email || "No email"}</p>
        </div>

        {/* Date */}
        <div>
          <p className="text-xs text-slate-500">Date</p>
          <p className="mt-0.5 text-sm text-slate-400">{formatDate(item.createdAt)}</p>
          <p className="text-xs text-slate-500">{formatTime(item.createdAt)}</p>
        </div>

        {/* Payslip actions */}
        <PayslipActions
          item={item}
          isManager={isManager}
          payingId={payingId}
          onView={onView}
          onPay={onPay}
        />
      </div>

      {/* Message */}
      <div className="mt-4 border-t border-slate-200 pt-3">
        <p className="mb-1.5 text-xs font-medium text-slate-500">{kind.messageLabel}</p>
        <MessageText
          text={
            (item.kind === "rejected" && rejectionText(item)) ||
            item.message ||
            kind.noMessage
          }
          open={open}
          onToggle={onToggle}
        />
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Payslip modal (landscape)                                           */
/* ------------------------------------------------------------------ */

function PayslipModal({ item, onClose, isManager, paying, onPay }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const slip = buildPayslip(item);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payslip-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[calc(100vh-0.75rem)] w-full max-w-5xl flex-col overflow-hidden rounded-t-[22px] border border-slate-200 bg-[var(--color-white)] text-slate-900 shadow-2xl sm:max-h-[92dvh] sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <h2 id="payslip-title" className="font-semibold text-slate-900">
                Payslip
              </h2>
              <p className="text-xs text-slate-500">Proovix payment record</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close payslip"
            className={`-mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 sm:rounded-lg ${focusRing}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Landscape body: summary left, details right */}
        <div className="grid min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain md:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="border-b border-slate-200 bg-[var(--color-white)] p-5 sm:p-6 md:border-b-0 md:border-r">
            <p className="text-xs font-medium text-slate-500">Total payment</p>
            <p className="mt-2 break-words text-3xl font-bold tracking-tight text-slate-900">
              {formatMoney(slip.total)}
            </p>

            <div className="mt-3">
              <PaidBadge paid={slip.paid} />
            </div>

            <div className="mt-6 border-t border-slate-200 pt-5">
              <p className="text-xs font-medium text-slate-500">Task</p>
              <p className="mt-1.5 break-words text-sm font-semibold text-slate-900">{slip.title}</p>
            </div>

            <div className="mt-5">
              <p className="text-xs font-medium text-slate-500">Calculation</p>
              <p className="mt-1.5 text-sm font-medium text-slate-800">{slip.calculation}</p>
              <p className="mt-0.5 text-xs text-slate-500">hourly rate × working hours</p>
            </div>
          </aside>

          <div className="grid gap-x-8 gap-y-6 p-5 sm:p-6 sm:grid-cols-2">
            {slip.sections.map(({ title, icon: Icon, rows }) => (
              <section key={title} className="min-w-0">
                <div className="mb-1 flex items-center gap-2 border-b border-slate-200 pb-2">
                  <Icon className="h-4 w-4 text-slate-500" />
                  <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
                </div>
                <div className="divide-y divide-slate-200">
                  {rows.map((row) => (
                    <DetailRow key={row.label} {...row} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-col-reverse items-stretch gap-3 border-t border-slate-200 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
          <p className="text-center text-[11px] text-slate-500 sm:text-left">
            This payslip is generated by Proovix.
          </p>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              className={`h-10 flex-1 rounded-xl border border-slate-300 bg-slate-100 px-5 text-sm font-medium text-slate-800 transition hover:bg-slate-100 sm:flex-none ${focusRing}`}
            >
              Close
            </button>

            {isManager && !slip.paid && (
              <PayButton large onClick={() => onPay(item.payslip._id)} loading={paying} />
            )}

            {slip.paid && <DownloadButton item={item} withLabel />}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main page                                                           */
/* ------------------------------------------------------------------ */

function ReviewedTasks() {
  const { myApprovedTasks, myRejectedTasks, isLoading, user, fetchReviewedTasks } =
    useContext(context);
  const { onApprovePayment } = useVerification();

  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [newestFirst, setNewestFirst] = useState(true);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [openId, setOpenId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [payingId, setPayingId] = useState(null);

  const approved = Array.isArray(myApprovedTasks) ? myApprovedTasks : [];
  const rejected = Array.isArray(myRejectedTasks) ? myRejectedTasks : [];

  const isManager = user?.role === "manager";

  const all = [
    ...approved.map((item) => ({ ...item, kind: "approved" })),
    ...rejected.map((item) => ({ ...item, kind: "rejected" })),
  ];

  const counts = { all: all.length, approved: approved.length, rejected: rejected.length };

  const text = search.trim().toLowerCase();

  const matching = all
    .filter((item) => {
      if (filter !== "all" && item.kind !== filter) return false;

      const person = item[KINDS[item.kind].person];
      const searchable = `${item.task?.title || ""} ${person?.name || ""} ${
        person?.email || ""
      } ${item.message || ""}`;

      return searchable.toLowerCase().includes(text);
    })
    .sort((a, b) => (newestFirst ? timeOf(b) - timeOf(a) : timeOf(a) - timeOf(b)));

  const rows = matching.slice(0, limit);

  // Modal ke liye item hamesha taaza list se lete hain, taake Pay ke baad Paid dikhe
  const selectedItem = selectedId ? all.find((item) => rowId(item) === selectedId) : null;

  const changeFilter = (id) => {
    setFilter(id);
    setLimit(PAGE_SIZE);
  };

  const handlePay = async (payslipId) => {
    setPayingId(payslipId);
    try {
      await onApprovePayment(payslipId);
      await fetchReviewedTasks?.(); // list dobara load, taake status Paid ho jaye
      toast.success("Payment marked as paid.");
    } catch (error) {
      toast.error(error?.response?.data?.message || error?.message || "Payment failed.");
    } finally {
      setPayingId(null);
    }
  };

  if (isLoading) {
    return (
      <LoadingState message="Loading reviewed tasks" subtext="Syncing your review history" />
    );
  }

  return (
    <div className="min-h-screen min-w-0 text-slate-900">
      <div className="mx-auto w-full max-w-6xl px-3 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Header */}
        <header className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Reviewed tasks
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Your approved and rejected task history, with payslips.
          </p>
        </header>

        {/* Filter tabs */}
        <div
          role="group"
          aria-label="Filter reviewed tasks"
          className="mb-4 inline-flex max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-[var(--color-white)] p-1"
        >
          {FILTERS.map(({ id, label }) => {
            const active = filter === id;

            return (
              <button
                key={id}
                type="button"
                onClick={() => changeFilter(id)}
                aria-pressed={active}
                className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition ${focusRing} ${
                  active ? "bg-blue-600/15 text-blue-700" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {label}
                <span className="text-xs tabular-nums text-slate-500">{counts[id]}</span>
              </button>
            );
          })}
        </div>

        {/* Search and sort */}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setLimit(PAGE_SIZE);
              }}
              placeholder="Search task, person or message"
              aria-label="Search tasks"
              className="h-11 w-full rounded-xl border border-slate-200 bg-[var(--color-white)] pl-10 pr-10 text-sm text-slate-800 outline-none transition placeholder:text-slate-500 hover:border-slate-300 focus:border-blue-500/60 focus:ring-2 focus:ring-blue-500/10"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <p className="text-xs text-slate-500">
              {matching.length} {matching.length === 1 ? "result" : "results"}
            </p>
            <button
              type="button"
              onClick={() => setNewestFirst((current) => !current)}
              className={`flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-[var(--color-white)] px-4 text-xs font-medium text-slate-400 transition hover:border-slate-300 ${focusRing}`}
            >
              <ArrowDownUp className="h-3.5 w-3.5" />
              {newestFirst ? "Newest first" : "Oldest first"}
            </button>
          </div>
        </div>

        {/* Results */}
        {matching.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-[var(--color-white)] px-5 py-16 text-center">
            <ClipboardList className="mx-auto mb-3 h-7 w-7 text-slate-500" />
            <p className="text-sm font-semibold text-slate-800">
              {all.length === 0 ? "No reviewed tasks yet" : "No tasks found"}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {all.length === 0
                ? "Approved and rejected tasks will appear here."
                : "Try a different search or filter."}
            </p>
            {all.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  changeFilter("all");
                }}
                className="mt-4 text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                Clear search and filter
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {rows.map((item) => {
              const id = rowId(item);

              return (
                <ReviewRow
                  key={id}
                  item={item}
                  open={openId === id}
                  onToggle={() => setOpenId((current) => (current === id ? null : id))}
                  isManager={isManager}
                  payingId={payingId}
                  onView={(selected) => setSelectedId(rowId(selected))}
                  onPay={handlePay}
                />
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {matching.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[var(--color-white)] px-4 py-3">
            <p className="text-xs text-slate-500">
              Showing <span className="font-medium text-slate-400">{rows.length}</span> of{" "}
              {matching.length} tasks
            </p>

            {rows.length < matching.length && (
              <button
                type="button"
                onClick={() => setLimit((current) => current + PAGE_SIZE)}
                className={`rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-xs font-medium text-slate-400 hover:bg-slate-100 ${focusRing}`}
              >
                Show more
              </button>
            )}
          </div>
        )}
      </div>

      {selectedItem?.payslip && (
        <PayslipModal
          item={selectedItem}
          onClose={() => setSelectedId(null)}
          isManager={isManager}
          paying={payingId === selectedItem.payslip._id}
          onPay={handlePay}
        />
      )}
    </div>
  );
}

export default ReviewedTasks;