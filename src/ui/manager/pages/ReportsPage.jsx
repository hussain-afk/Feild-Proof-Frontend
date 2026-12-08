import { useContext, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertCircle,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Inbox,
  Loader2,
  MapPin,
  RefreshCw,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";

import { context } from "../../../context/context.jsx";
import { getMonthlyReportAPI } from "../../../api/report.api.js";
import { downloadMonthlyReportPdf, downloadTaskReportPdf } from "../../../utils/reportPdf.js";
import LoadingState from "../../LoadingState.jsx";
import Modal from "../../Modal.jsx";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const currentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const monthLabel = (month) => {
  if (!month) return "";
  const [year, monthNumber] = String(month).split("-").map(Number);
  const date = new Date(year, monthNumber - 1, 1);
  if (Number.isNaN(date.getTime())) return month;
  return date.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
};

const formatMoney = (value) => {
  const number = Number(value);
  return `Rs ${(Number.isFinite(number) ? number : 0).toLocaleString("en-PK", {
    maximumFractionDigits: 0,
  })}`;
};

const formatHours = (value) => {
  const number = Number(value);
  return `${(Number.isFinite(number) ? number : 0).toFixed(2)} h`;
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
  });
};

const formatTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const workerName = (row) =>
  row?.workerSnapshot?.name || row?.worker?.name || "Unknown worker";

const STATUS = {
  approved: {
    label: "Approved",
    className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
    Icon: CheckCircle2,
  },
  rejected: {
    label: "Rejected",
    className: "border-rose-500/20 bg-rose-500/10 text-rose-300",
    Icon: XCircle,
  },
  pending_review: {
    label: "Pending review",
    className: "border-amber-500/20 bg-amber-500/10 text-amber-300",
    Icon: Clock,
  },
  in_progress: {
    label: "In progress",
    className: "border-sky-500/20 bg-sky-500/10 text-sky-300",
    Icon: Clock,
  },
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/60";

/* ------------------------------------------------------------------ */
/* Small components                                                    */
/* ------------------------------------------------------------------ */

function StatusBadge({ status }) {
  const config = STATUS[status] || {
    label: status || "—",
    className: "border-slate-700 bg-slate-800/60 text-slate-300",
    Icon: AlertCircle,
  };
  const Icon = config.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium ${config.className}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {config.label}
    </span>
  );
}

function SummaryCard({ icon: Icon, label, value, accent }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-[#111827] p-4">
      <div className="flex items-center gap-2">
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-lg border ${accent}`}
        >
          <Icon className="h-4 w-4" />
        </span>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </p>
      </div>
      <p className="mt-3 text-xl font-bold tracking-tight text-white">{value}</p>
    </div>
  );
}

function EmptyTable({ text }) {
  return (
    <div className="flex items-center gap-2 px-4 py-6 text-sm text-slate-500">
      <Inbox className="h-4 w-4 shrink-0" />
      {text}
    </div>
  );
}

function PhotoBlock({ label, url, time }) {
  return (
    <div className="min-w-0">
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {label}
        {time ? <span className="ml-1.5 normal-case text-slate-400">• {time}</span> : null}
      </p>

      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="block overflow-hidden rounded-xl border border-slate-800 bg-[#0b1220]"
          title="Open photo in new tab"
        >
          <img
            src={url}
            alt={label}
            loading="lazy"
            className="h-44 w-full object-cover transition duration-200 hover:scale-[1.02]"
          />
        </a>
      ) : (
        <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#0b1220] text-xs text-slate-500">
          No photo
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function ReportsPage() {
  const { user } = useContext(context);

  const [month, setMonth] = useState(currentMonth);
  const [includePending, setIncludePending] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selected, setSelected] = useState(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [taskPdfBusy, setTaskPdfBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (!month) {
        setData(null);
        setLoading(false);
        setError("");
        return;
      }

      setLoading(true);
      setError("");

      try {
        const result = await getMonthlyReportAPI(month, includePending);
        if (!cancelled) setData(result);
      } catch (requestError) {
        if (!cancelled) {
          setData(null);
          setError(
            requestError?.response?.data?.message ||
              "Could not load the report. Please try again."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [month, includePending, reloadKey]);

  const summary = data?.summary || {
    totalTasks: 0,
    approved: 0,
    rejected: 0,
    pending: 0,
    totalHours: 0,
    totalAmount: 0,
  };

  const byWorker = useMemo(() => data?.byWorker || [], [data]);
  const bySite = useMemo(() => data?.bySite || [], [data]);
  const rows = useMemo(() => data?.rows || [], [data]);

  const hasRows = rows.length > 0;

  const handleDownloadMonthly = async () => {
    if (!data || !hasRows) {
      toast.error("There are no records for this month.");
      return;
    }

    setPdfBusy(true);
    try {
      await downloadMonthlyReportPdf(data, { managerName: user?.name });
      toast.success("Monthly report downloaded.");
    } catch (downloadError) {
      console.error("Monthly report PDF error:", downloadError);
      toast.error("Could not create the PDF. Please try again.");
    } finally {
      setPdfBusy(false);
    }
  };

  const handleDownloadTask = async () => {
    if (!selected) return;

    setTaskPdfBusy(true);
    try {
      await downloadTaskReportPdf(selected, { managerName: user?.name });
      toast.success("Task report downloaded.");
    } catch (downloadError) {
      console.error("Task report PDF error:", downloadError);
      toast.error("Could not create the task PDF. Please try again.");
    } finally {
      setTaskPdfBusy(false);
    }
  };

  const lat = selected?.checkIn?.latitude;
  const lng = selected?.checkIn?.longitude;
  const hasLocation = Number.isFinite(lat) && Number.isFinite(lng);

  return (
    <div className="min-h-screen p-4 text-slate-200 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-500/20 bg-violet-500/10 text-violet-300">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                Work Reports
              </h1>
              <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                Monthly attendance, hours, and payment proof in one place.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadMonthly}
            disabled={pdfBusy || loading || !hasRows}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/15 px-4 text-sm font-semibold text-violet-200 transition hover:border-violet-400/50 hover:bg-violet-500/25 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
          >
            {pdfBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {pdfBusy ? "Creating PDF..." : "Monthly PDF"}
          </button>
        </header>

        {/* Filters */}
        <section className="mb-6 rounded-2xl border border-slate-800 bg-[#111827] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <CalendarDays className="h-4 w-4 text-slate-500" />
                Month
                <input
                  type="month"
                  value={month}
                  onChange={(event) => setMonth(event.target.value)}
                  className={`h-10 rounded-xl border border-slate-700 bg-[#0b1220] px-3 text-sm text-slate-200 [color-scheme:dark] transition hover:border-slate-600 ${focusRing}`}
                />
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-400">
                <input
                  type="checkbox"
                  checked={includePending}
                  onChange={(event) => setIncludePending(event.target.checked)}
                  className="h-4 w-4 rounded border-slate-600 bg-[#0b1220] accent-violet-500"
                />
                Include pending & rejected
              </label>
            </div>

            <div className="flex items-center gap-3">
              <p className="hidden text-[11px] text-slate-500 sm:block">
                Default: approved work only
              </p>
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                disabled={loading}
                className={`inline-flex h-9 items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/50 px-3 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 disabled:opacity-50 ${focusRing}`}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </button>
            </div>
          </div>
        </section>

        {loading ? (
          <LoadingState
            message="Loading monthly report"
            subtext={`Loading ${monthLabel(month)} data`}
          />
        ) : error ? (
          <div className="rounded-2xl border border-rose-500/20 bg-rose-500/[0.06] p-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              <div>
                <h2 className="text-sm font-semibold text-rose-200">
                  Could not load report
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-rose-200/70">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                  className={`mt-3 inline-flex h-9 items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20 ${focusRing}`}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Try again
                </button>
              </div>
            </div>
          </div>
        ) : !month ? (
          <div className="rounded-2xl border border-slate-800 bg-[#111827] px-4 py-12 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-800/50 text-slate-500">
              <CalendarDays className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-semibold text-white">Select a month</h3>
            <p className="mt-1 text-xs text-slate-500">
              Choose a month above to view its work report.
            </p>
          </div>
        ) : (
          <>
            {/* Summary */}
            <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <SummaryCard
                icon={CheckCircle2}
                label="Approved tasks"
                value={String(summary.approved ?? summary.totalTasks ?? 0)}
                accent="border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
              />
              <SummaryCard
                icon={Clock}
                label="Total hours"
                value={formatHours(summary.totalHours)}
                accent="border-sky-500/20 bg-sky-500/10 text-sky-300"
              />
              <SummaryCard
                icon={Wallet}
                label="Total amount"
                value={formatMoney(summary.totalAmount)}
                accent="border-amber-500/20 bg-amber-500/10 text-amber-300"
              />
              <SummaryCard
                icon={Users}
                label="Workers"
                value={String(byWorker.length)}
                accent="border-violet-500/20 bg-violet-500/10 text-violet-300"
              />
            </section>

            {/* Grouped tables */}
            <section className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#111827]">
                <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-3">
                  <Users className="h-4 w-4 text-violet-300" />
                  <h2 className="text-sm font-semibold text-white">
                    By worker
                  </h2>
                </div>

                {byWorker.length === 0 ? (
                  <EmptyTable text="No worker records for this month." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#0b1220] text-[10px] uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Worker</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Tasks</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Hours</th>
                          <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {byWorker.map((item) => (
                          <tr key={item.workerId || item.name} className="hover:bg-white/[0.03]">
                            <td className="px-4 py-3 font-medium text-slate-200">
                              {item.name || "Unknown worker"}
                            </td>
                            <td className="px-3 py-3 text-right text-slate-300">
                              {item.tasks ?? 0}
                            </td>
                            <td className="px-3 py-3 text-right text-slate-300">
                              {Number(item.hours || 0).toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-white">
                              {formatMoney(item.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#111827]">
                <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-3">
                  <Building2 className="h-4 w-4 text-sky-300" />
                  <h2 className="text-sm font-semibold text-white">By site</h2>
                </div>

                {bySite.length === 0 ? (
                  <EmptyTable text="No site records for this month." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#0b1220] text-[10px] uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Site</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Tasks</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Hours</th>
                          <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {bySite.map((item) => (
                          <tr key={item.site} className="hover:bg-white/[0.03]">
                            <td className="px-4 py-3 font-medium text-slate-200">
                              {item.site || "Unnamed site"}
                            </td>
                            <td className="px-3 py-3 text-right text-slate-300">
                              {item.tasks ?? 0}
                            </td>
                            <td className="px-3 py-3 text-right text-slate-300">
                              {Number(item.hours || 0).toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-white">
                              {formatMoney(item.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>

            {/* Detail records */}
            <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#111827]">
              <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-slate-400" />
                  <h2 className="text-sm font-semibold text-white">
                    Work records
                  </h2>
                  <span className="rounded-full border border-slate-700 bg-slate-800/60 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
                    {rows.length}
                  </span>
                </div>
                <p className="hidden text-[11px] text-slate-500 sm:block">
                  Click a row to view photos and details
                </p>
              </div>

              {!hasRows ? (
                <div className="px-4 py-12 text-center">
                  <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-800/50 text-slate-500">
                    <Inbox className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-semibold text-white">
                    No records for this month
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Worker check-in and check-out proof will appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[860px] text-left text-xs">
                    <thead className="bg-[#0b1220] text-[10px] uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Date</th>
                        <th className="px-3 py-2.5 font-semibold">Task</th>
                        <th className="px-3 py-2.5 font-semibold">Worker</th>
                        <th className="px-3 py-2.5 font-semibold">In</th>
                        <th className="px-3 py-2.5 font-semibold">Out</th>
                        <th className="px-3 py-2.5 text-right font-semibold">Hours</th>
                        <th className="px-3 py-2.5 text-right font-semibold">Amount</th>
                        <th className="px-3 py-2.5 font-semibold">Status</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Detail</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {rows.map((row) => (
                        <tr
                          key={row._id}
                          tabIndex={0}
                          onClick={() => setSelected(row)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              setSelected(row);
                            }
                          }}
                          className="cursor-pointer transition hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-400/60"
                        >
                          <td className="whitespace-nowrap px-4 py-3 text-slate-400">
                            {formatDate(row.checkIn?.time)}
                          </td>
                          <td className="max-w-[220px] px-3 py-3">
                            <p className="truncate font-medium text-slate-200">
                              {row.taskSnapshot?.title || "Untitled task"}
                            </p>
                            <p className="truncate text-[11px] text-slate-500">
                              {row.taskSnapshot?.siteName || "No site"}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-slate-300">
                            {workerName(row)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-slate-400">
                            {formatTime(row.checkIn?.time)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-slate-400">
                            {formatTime(row.checkOut?.time)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-right text-slate-300">
                            {Number(row.totalHours || 0).toFixed(2)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-white">
                            {formatMoney(row.totalAmount)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3">
                            <StatusBadge status={row.status} />
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            <span className="text-[11px] font-semibold text-violet-300">
                              View
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* Task detail modal */}
      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.taskSnapshot?.title || "Task report"}
        subtitle={
          selected
            ? `${selected.taskSnapshot?.siteName || "No site"} • ${formatDate(
                selected.checkIn?.time
              )} • ${workerName(selected)}`
            : ""
        }
        maxWidth="max-w-3xl"
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selected.status} />
              {selected.attempt > 1 ? (
                <span className="rounded-full border border-slate-700 bg-slate-800/60 px-2.5 py-1 text-[11px] font-medium text-slate-300">
                  Attempt {selected.attempt}
                </span>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-[#0b1220] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Check-in
                </p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {formatTime(selected.checkIn?.time)}
                </p>
                <p className="text-[11px] text-slate-500">
                  {formatDate(selected.checkIn?.time)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0b1220] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Check-out
                </p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {formatTime(selected.checkOut?.time)}
                </p>
                <p className="text-[11px] text-slate-500">
                  {formatDate(selected.checkOut?.time)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0b1220] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Hours
                </p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {formatHours(selected.totalHours)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0b1220] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Amount
                </p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {formatMoney(selected.totalAmount)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <PhotoBlock
                label="Check-in photo"
                url={selected.checkIn?.photoUrl}
                time={formatTime(selected.checkIn?.time)}
              />
              <PhotoBlock
                label="Check-out photo"
                url={selected.checkOut?.photoUrl}
                time={formatTime(selected.checkOut?.time)}
              />
            </div>

            <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-[#0b1220] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <MapPin className="h-3.5 w-3.5" />
                  Check-in location
                </p>

                {hasLocation ? (
                  <a
                    href={`https://www.google.com/maps?q=${lat},${lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block text-xs font-medium text-sky-300 hover:text-sky-200"
                  >
                    {lat.toFixed(6)}, {lng.toFixed(6)} — View on map
                  </a>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">
                    No location recorded.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleDownloadTask}
                disabled={taskPdfBusy}
                className={`inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-violet-500/30 bg-violet-500/15 px-3 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/25 disabled:opacity-50 ${focusRing}`}
              >
                {taskPdfBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                {taskPdfBusy ? "Creating..." : "Task PDF"}
              </button>
            </div>

            {selected.review?.reason ? (
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.06] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-300">
                  Rejection reason
                </p>
                <p className="mt-1 text-xs leading-relaxed text-rose-100/80">
                  {selected.review.reason}
                </p>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

export default ReportsPage;
