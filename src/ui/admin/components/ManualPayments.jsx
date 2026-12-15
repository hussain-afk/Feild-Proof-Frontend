import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  Search,
  X,
  XCircle,
} from "lucide-react";

import LoadingState from "../../LoadingState.jsx";
import { socket } from "../../../services/socket.js";
import {
  approveManualPayment,
  getManualPayments,
  getPaymentSettings,
  rejectManualPayment,
  updatePaymentSettings,
} from "../../../api/admin.api.js";

const STATUS_STYLES = {
  pending: "border-amber-500/25 bg-amber-500/10 text-amber-300",
  paid: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
  rejected: "border-rose-500/25 bg-rose-500/10 text-rose-300",
  processing: "border-sky-500/25 bg-sky-500/10 text-sky-300",
  failed: "border-rose-500/25 bg-rose-500/10 text-rose-300",
  canceled: "border-slate-600/30 bg-slate-700/20 text-slate-300",
};

const METHOD_LABELS = {
  jazzcash: "JazzCash",
  easypaisa: "Easypaisa",
  bank_transfer: "Bank transfer",
};

const TABS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "paid", label: "Approved" },
  { id: "rejected", label: "Rejected" },
];

const money = (paisa) => {
  const amount = Number(paisa || 0) / 100;

  return `Rs ${amount.toLocaleString("en-PK", {
    maximumFractionDigits: 2,
  })}`;
};

const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-PK", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const managerOf = (payment) =>
  payment?.managerId && typeof payment.managerId === "object"
    ? payment.managerId
    : { name: "Unknown", email: "" };

const copyValue = async (value) => {
  if (!value) return;

  try {
    await navigator.clipboard.writeText(String(value));
    toast.success("Copied");
  } catch {
    toast.error("Could not copy. Please select and copy manually.");
  }
};

/* ------------------------------------------------------------------ */
/* Review dialog                                                        */
/* ------------------------------------------------------------------ */

function ReviewDialog({ payment, onClose, onDecided }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const manager = managerOf(payment);
  const reasonRequired = payment.status !== "paid";

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape" && !busy) onClose();
    };

    document.addEventListener("keydown", onKey);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [busy, onClose]);

  const approve = async () => {
    setBusy("approve");
    setError("");

    try {
      const data = await approveManualPayment(payment._id);
      toast.success(data?.message || "Payment approved");
      onDecided?.();
      onClose();
    } catch (approveError) {
      setError(approveError?.message || "Could not approve the payment");
    } finally {
      setBusy("");
    }
  };

  const reject = async () => {
    const trimmed = reason.trim();

    if (trimmed.length < 3) {
      setError("Enter a reason to reject this payment");
      return;
    }

    setBusy("reject");
    setError("");

    try {
      const data = await rejectManualPayment(payment._id, trimmed);
      toast.success(data?.message || "Payment rejected");
      onDecided?.();
      onClose();
    } catch (rejectError) {
      setError(rejectError?.message || "Could not reject the payment");
    } finally {
      setBusy("");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => !busy && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-payment-title"
        onClick={(event) => event.stopPropagation()}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-800 bg-[#111827] shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 p-5">
          <div>
            <h2
              id="review-payment-title"
              className="text-lg font-semibold text-white"
            >
              Review manual payment
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Verify the transfer in your bank or wallet app before approving.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(busy)}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="rounded-xl border border-slate-800 bg-[#0b1220] p-4">
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Manager</dt>
                <dd className="text-right font-medium text-white">
                  {manager.name}
                  {manager.email ? (
                    <span className="block text-xs font-normal text-slate-500">
                      {manager.email}
                    </span>
                  ) : null}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Plan</dt>
                <dd className="text-right font-medium capitalize text-white">
                  {payment.planId?.plan || payment.planSnapshot?.plan || "—"}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Amount</dt>
                <dd className="text-right font-semibold tabular-nums text-emerald-300">
                  {money(payment.amount)}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Method</dt>
                <dd className="text-right text-white">
                  {METHOD_LABELS[payment.method] || payment.method || "—"}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Reference</dt>
                <dd className="flex items-center gap-2 text-right font-mono text-xs text-white">
                  {payment.reference || "—"}
                  {payment.reference ? (
                    <button
                      type="button"
                      onClick={() => copyValue(payment.reference)}
                      aria-label="Copy reference"
                      className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                  ) : null}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Submitted</dt>
                <dd className="text-right text-xs text-slate-400">
                  {formatDateTime(payment.createdAt)}
                </dd>
              </div>
            </dl>

            {payment.note ? (
              <p className="mt-3 border-t border-slate-800 pt-3 text-xs leading-relaxed text-slate-400">
                <span className="text-slate-500">Note: </span>
                {payment.note}
              </p>
            ) : null}
          </div>

          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
              Receipt screenshot
            </p>

            {payment.proofUrl ? (
              <div className="mt-2 space-y-2">
                <a
                  href={payment.proofUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-400 hover:text-sky-300"
                >
                  Open full size
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                <a href={payment.proofUrl} target="_blank" rel="noreferrer">
                  <img
                    src={payment.proofUrl}
                    alt="Payment receipt"
                    className="max-h-64 w-full rounded-lg border border-slate-800 object-contain"
                  />
                </a>
              </div>
            ) : (
              <p className="mt-2 rounded-lg border border-dashed border-slate-800 bg-[#0b1220] p-3 text-xs text-slate-500">
                No screenshot attached. Verify the reference in your bank or
                wallet app.
              </p>
            )}
          </div>

          {payment.status === "rejected" && payment.reviewNote ? (
            <div className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-200">
              <span className="font-medium">Previously rejected: </span>
              {payment.reviewNote}
            </div>
          ) : null}

          {reasonRequired ? (
            <div>
              <label
                htmlFor="reject-reason"
                className="text-[11px] font-medium uppercase tracking-wide text-slate-500"
              >
                Rejection reason (required to reject)
              </label>

              <textarea
                id="reject-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                rows={2}
                maxLength={500}
                placeholder="e.g. No matching transaction found in the bank statement"
                className="mt-2 w-full resize-none rounded-lg border border-slate-800 bg-[#0b1220] p-3 text-sm text-white placeholder:text-slate-600 outline-none transition focus:border-amber-500/60 focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-800 p-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(busy)}
            className="h-10 rounded-lg border border-slate-700 px-4 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
          >
            Close
          </button>

          {reasonRequired ? (
            <button
              type="button"
              onClick={reject}
              disabled={Boolean(busy)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-60"
            >
              {busy === "reject" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              Reject
            </button>
          ) : null}

          {payment.status !== "paid" ? (
            <button
              type="button"
              onClick={approve}
              disabled={Boolean(busy)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
            >
              {busy === "approve" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Approve &amp; activate
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */

function ManualPayments() {
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({});
  const [totals, setTotals] = useState({});
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [active, setActive] = useState(null);

  const [safepayEnabled, setSafepayEnabled] = useState(true);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  const mounted = useRef(false);

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setError("");

      try {
        const data = await getManualPayments({
          status,
          search,
          page,
          limit: 20,
        });

        setItems(Array.isArray(data.items) ? data.items : []);
        setCounts(data.counts || {});
        setTotals(data.totals || {});
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      } catch (loadError) {
        setError(
          loadError?.message || "Could not load payments. Please try again."
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [page, search, status]
  );

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      load();
      return;
    }

    load({ silent: true });
  }, [load]);

  // Naya manual payment aaye ya koi admin approve/reject kare to list live refresh
  useEffect(() => {
    const onPaymentsUpdated = () => load({ silent: true });

    socket.on("manual_payments_updated", onPaymentsUpdated);

    return () => {
      socket.off("manual_payments_updated", onPaymentsUpdated);
    };
  }, [load]);

  useEffect(() => {
    let cancelled = false;

    const loadSettings = async () => {
      try {
        const data = await getPaymentSettings();

        if (!cancelled) {
          setSafepayEnabled(data?.safepayEnabled !== false);
        }
      } catch {
        // Settings load fail ho to default (visible) hi rehne do
      } finally {
        if (!cancelled) setSettingsLoading(false);
      }
    };

    loadSettings();

    // Doosre admin tab ne toggle kiya ho to yahan bhi sync ho jaye
    socket.on("payment_settings_updated", loadSettings);

    return () => {
      cancelled = true;
      socket.off("payment_settings_updated", loadSettings);
    };
  }, []);

  const toggleSafepay = async () => {
    const next = !safepayEnabled;

    setSavingSettings(true);

    try {
      const data = await updatePaymentSettings(next);
      setSafepayEnabled(data?.safepayEnabled !== false);
      toast.success(
        data?.message ||
          (next ? "Safepay checkout is visible" : "Safepay checkout is hidden")
      );
    } catch (toggleError) {
      toast.error(
        toggleError?.message || "Could not update the payment setting"
      );
    } finally {
      setSavingSettings(false);
    }
  };

  if (isLoading) {
    return (
      <LoadingState
        message="Loading payments"
        subtext="Manual JazzCash, Easypaisa and bank transfers"
      />
    );
  }

  const pendingCount = Number(counts.pending || 0);

  return (
    <div className="min-h-screen bg-[#0b0f17] text-white">
      <div className="mx-auto max-w-6xl p-4 pb-16 sm:p-6 lg:p-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Payments
            </h1>

            <p className="mt-1.5 max-w-xl text-sm text-slate-400">
              Manual bank, JazzCash and Easypaisa transfers. Verify each one,
              then approve to activate the plan or reject with a reason.
            </p>
          </div>

          <button
            type="button"
            onClick={() => load({ silent: true })}
            disabled={isRefreshing}
            aria-label="Refresh payments"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#111827] text-slate-300 transition hover:border-slate-700 hover:bg-slate-800 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
          </button>
        </header>

        {/* Safepay visibility */}
        <div className="mb-5 flex flex-col gap-3 rounded-xl border border-slate-800 bg-[#111827] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                safepayEnabled
                  ? "bg-sky-500/10 text-sky-300"
                  : "bg-slate-800 text-slate-400"
              }`}
            >
              {safepayEnabled ? <Eye size={17} /> : <EyeOff size={17} />}
            </div>

            <div>
              <p className="text-sm font-medium text-white">
                Safepay checkout
              </p>

              <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-slate-400">
                {safepayEnabled
                  ? "Managers see the “Choose this plan” card payment button on the plans page."
                  : "Hidden — managers only see bank / JazzCash. Turn it back on once Safepay is live."}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={safepayEnabled}
            aria-label="Show Safepay checkout to managers"
            onClick={toggleSafepay}
            disabled={settingsLoading || savingSettings}
            className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
              safepayEnabled
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                : "border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            {savingSettings ? (
              <Loader2 size={14} className="animate-spin" />
            ) : safepayEnabled ? (
              <Eye size={14} />
            ) : (
              <EyeOff size={14} />
            )}

            {safepayEnabled ? "Visible" : "Hidden"}
          </button>
        </div>

        {/* Money KPIs */}
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4">
            <p className="text-[11px] uppercase tracking-wider text-emerald-300/70">
              Total collected
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-200">
              {money(totals.paid || 0)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {Number(counts.paid || 0)} approved
            </p>
          </div>

          <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.06] p-4">
            <p className="text-[11px] uppercase tracking-wider text-amber-300/70">
              Awaiting review
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-amber-200">
              {money(totals.pending || 0)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {pendingCount} pending
            </p>
          </div>

          <div className="rounded-xl border border-sky-500/20 bg-sky-500/[0.06] p-4">
            <p className="text-[11px] uppercase tracking-wider text-sky-300/70">
              Approved
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-sky-200">
              {Number(counts.paid || 0)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {money(totals.paid || 0)} collected
            </p>
          </div>

          <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.06] p-4">
            <p className="text-[11px] uppercase tracking-wider text-rose-300/70">
              Rejected
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-rose-200">
              {Number(counts.rejected || 0)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {money(totals.rejected || 0)} declined
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex w-full rounded-lg border border-slate-800 bg-[#111827] p-1 sm:w-auto">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatus(tab.id);
                  setPage(1);
                }}
                aria-pressed={status === tab.id}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition sm:flex-none ${
                  status === tab.id
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              setSearch(searchInput.trim());
              setPage(1);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Reference, manager or email"
                aria-label="Search payments"
                className="h-10 w-full rounded-lg border border-slate-800 bg-[#0b1220] pl-9 pr-3 text-sm text-white placeholder:text-slate-600 outline-none transition focus:border-amber-500/60 focus:ring-2 focus:ring-amber-500/20 sm:w-64"
              />
            </div>

            <button
              type="submit"
              className="h-10 rounded-lg border border-slate-700 px-3 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
            >
              Search
            </button>
          </form>
        </div>

        {error ? (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#111827]">
          {items.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-800 bg-[#0b1220] text-slate-500">
                <Banknote className="h-6 w-6" />
              </div>

              <h2 className="mt-4 text-sm font-semibold text-white">
                No payments found
              </h2>

              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Manual payment requests appear here as soon as a manager submits
                one.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wide text-slate-500">
                    <th className="px-4 py-3 font-medium">Manager</th>
                    <th className="px-4 py-3 font-medium">Plan</th>
                    <th className="px-4 py-3 font-medium">Amount</th>
                    <th className="px-4 py-3 font-medium">Reference</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Submitted</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {items.map((payment) => {
                    const manager = managerOf(payment);
                    const style =
                      STATUS_STYLES[payment.status] || STATUS_STYLES.canceled;

                    return (
                      <tr
                        key={payment._id}
                        className="border-b border-slate-800/70 last:border-0 hover:bg-white/[0.02]"
                      >
                        <td className="px-4 py-3">
                          <p className="max-w-[170px] truncate font-medium text-white">
                            {manager.name}
                          </p>

                          <p className="max-w-[170px] truncate text-xs text-slate-500">
                            {manager.email}
                          </p>
                        </td>

                        <td className="px-4 py-3">
                          <p className="capitalize text-slate-200">
                            {payment.planId?.plan ||
                              payment.planSnapshot?.plan ||
                              "—"}
                          </p>

                          <p className="text-xs text-slate-500">
                            {METHOD_LABELS[payment.method] ||
                              payment.method ||
                              "—"}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-emerald-300">
                          {money(payment.amount)}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {payment.proofUrl ? (
                              <a
                                href={payment.proofUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="shrink-0"
                                aria-label="Open receipt screenshot"
                              >
                                <img
                                  src={payment.proofUrl}
                                  alt="Payment receipt"
                                  loading="lazy"
                                  className="h-10 w-10 rounded-md border border-slate-700 object-cover transition hover:border-amber-500/60"
                                />
                              </a>
                            ) : (
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-dashed border-slate-800 text-[10px] text-slate-600">
                                —
                              </span>
                            )}

                            <div className="min-w-0">
                              <p className="max-w-[130px] truncate font-mono text-xs text-slate-300">
                                {payment.reference || "—"}
                              </p>

                              {payment.proofUrl ? (
                                <a
                                  href={payment.proofUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] text-sky-400 hover:text-sky-300"
                                >
                                  Receipt
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              ) : (
                                <span className="text-[11px] text-slate-600">
                                  No receipt
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${style}`}
                          >
                            {payment.status}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-400">
                          {formatDateTime(payment.createdAt)}
                        </td>

                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setActive(payment)}
                            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
                              payment.status === "pending"
                                ? "border-amber-500/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20"
                                : "border-slate-700 text-slate-300 hover:bg-slate-800"
                            }`}
                          >
                            {payment.status === "pending" ? "Review" : "View"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-col items-center justify-between gap-2 text-xs text-slate-500 sm:flex-row">
          <p>
            {total === 0
              ? "No entries"
              : `Showing ${(page - 1) * 20 + 1}–${Math.min(
                  page * 20,
                  total
                )} of ${total}`}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-800 px-2.5 font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>

            <span className="px-1">
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              disabled={page >= totalPages}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-800 px-2.5 font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {active ? (
        <ReviewDialog
          payment={active}
          onClose={() => setActive(null)}
          onDecided={() => load({ silent: true })}
        />
      ) : null}
    </div>
  );
}

export default ManualPayments;
