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
  Wallet,
  Clock,
  X,
  XCircle,
} from "lucide-react";
import { StatStrip, StatTile } from "../../DashboardKit.jsx";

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
  pending: "border-amber-500/25 bg-amber-500/10 text-amber-700",
  paid: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700",
  rejected: "border-rose-500/25 bg-rose-500/10 text-rose-700",
  processing: "border-blue-500/25 bg-blue-600/10 text-blue-700",
  failed: "border-rose-500/25 bg-rose-500/10 text-rose-700",
  canceled: "border-slate-300 bg-slate-200 text-slate-400",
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
        className="flex max-h-[calc(100vh-0.75rem)] w-full max-w-lg flex-col overflow-hidden rounded-t-[22px] border border-slate-200 bg-[var(--color-white)] text-slate-900 shadow-2xl sm:max-h-[92dvh] sm:rounded-2xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 p-4 sm:p-5">
          <div className="min-w-0">
            <h2
              id="review-payment-title"
              className="break-words text-base font-semibold text-slate-900 sm:text-lg"
            >
              Review manual payment
            </h2>

            <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500 sm:text-xs">
              Verify the transfer in your bank or wallet app before approving.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(busy)}
            aria-label="Close dialog"
            className="-mr-1 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 sm:m-0 sm:h-8 sm:w-8 sm:rounded-md"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 touch-pan-y space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">
          <div className="rounded-xl border border-slate-200 bg-[var(--color-white)] p-4">
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Manager</dt>
                <dd className="text-right font-medium text-slate-900">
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
                <dd className="text-right font-medium capitalize text-slate-900">
                  {payment.planId?.plan || payment.planSnapshot?.plan || "—"}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Amount</dt>
                <dd className="text-right font-semibold tabular-nums text-emerald-700">
                  {money(payment.amount)}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Method</dt>
                <dd className="text-right text-slate-900">
                  {METHOD_LABELS[payment.method] || payment.method || "—"}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Reference</dt>
                <dd className="flex items-center gap-2 text-right font-mono text-xs text-slate-900">
                  {payment.reference || "—"}
                  {payment.reference ? (
                    <button
                      type="button"
                      onClick={() => copyValue(payment.reference)}
                      aria-label="Copy reference"
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                  ) : null}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Submitted</dt>
                <dd className="text-right text-xs text-slate-500">
                  {formatDateTime(payment.createdAt)}
                </dd>
              </div>
            </dl>

            {payment.note ? (
              <p className="mt-3 border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-500">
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
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
                >
                  Open full size
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                <a href={payment.proofUrl} target="_blank" rel="noreferrer">
                  <img
                    src={payment.proofUrl}
                    alt="Payment receipt"
                    className="max-h-64 w-full rounded-lg border border-slate-200 object-contain"
                  />
                </a>
              </div>
            ) : (
              <p className="mt-2 rounded-lg border border-dashed border-slate-200 bg-[var(--color-white)] p-3 text-xs text-slate-500">
                No screenshot attached. Verify the reference in your bank or
                wallet app.
              </p>
            )}
          </div>

          {payment.status === "rejected" && payment.reviewNote ? (
            <div className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-700">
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
                className="mt-2 w-full resize-none rounded-lg border border-slate-200 bg-[var(--color-white)] p-3 text-sm text-slate-900 placeholder:text-slate-500 outline-none transition focus:border-amber-500/60 focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:flex-row sm:justify-end sm:p-4">
          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(busy)}
            className="h-11 w-full rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-500 transition hover:bg-slate-100 disabled:opacity-50 sm:h-10 sm:w-auto sm:rounded-lg sm:text-slate-400"
          >
            Close
          </button>

          {reasonRequired ? (
            <button
              type="button"
              onClick={reject}
              disabled={Boolean(busy)}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 text-sm font-semibold text-rose-700 transition hover:bg-rose-500/20 disabled:opacity-60 sm:h-10 sm:w-auto sm:rounded-lg"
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
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60 sm:h-10 sm:w-auto sm:rounded-lg"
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
    <div className="min-h-screen text-slate-900">
      <div className="mx-auto max-w-6xl p-4 pb-16 sm:p-6 lg:p-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Payments
            </h1>

            <p className="mt-1.5 max-w-xl text-sm text-slate-500">
              Manual bank, JazzCash and Easypaisa transfers. Verify each one,
              then approve to activate the plan or reject with a reason.
            </p>
          </div>

          <button
            type="button"
            onClick={() => load({ silent: true })}
            disabled={isRefreshing}
            aria-label="Refresh payments"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-[var(--color-white)] text-slate-400 transition hover:border-slate-300 hover:bg-slate-100 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
          </button>
        </header>

        {/* Safepay visibility */}
        <div className="mb-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-[var(--color-white)] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                safepayEnabled
                  ? "bg-blue-600/10 text-blue-700"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {safepayEnabled ? <Eye size={17} /> : <EyeOff size={17} />}
            </div>

            <div>
              <p className="text-sm font-medium text-slate-900">
                Safepay checkout
              </p>

              <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-slate-500">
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
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20"
                : "border-slate-300 bg-slate-100 text-slate-400 hover:bg-slate-200"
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
        {/* Money KPIs */}
        <StatStrip columns={4} className="mb-5">
          <StatTile
            icon={Wallet}
            label="Total collected"
            value={money(totals.paid || 0)}
            hint={`${Number(counts.paid || 0)} approved`}
            tone="sage"
          />

          <StatTile
            icon={Clock}
            label="Awaiting review"
            value={money(totals.pending || 0)}
            hint={`${pendingCount} pending`}
            tone="amber"
          />

          <StatTile
            icon={CheckCircle2}
            label="Approved"
            value={Number(counts.paid || 0)}
            hint={`${money(totals.paid || 0)} collected`}
            tone="blue"
          />

          <StatTile
            icon={XCircle}
            label="Rejected"
            value={Number(counts.rejected || 0)}
            hint={`${money(totals.rejected || 0)} declined`}
            tone="rose"
          />
        </StatStrip>

        {/* Filters */}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex w-full rounded-lg border border-slate-200 bg-[var(--color-white)] p-1 sm:w-auto">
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
                    ? "bg-slate-200 text-slate-900"
                    : "text-slate-500 hover:text-slate-900"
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
                className="h-10 w-full rounded-lg border border-slate-200 bg-[var(--color-white)] pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 outline-none transition focus:border-amber-500/60 focus:ring-2 focus:ring-amber-500/20 sm:w-64"
              />
            </div>

            <button
              type="submit"
              className="h-10 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-400 transition hover:bg-slate-100"
            >
              Search
            </button>
          </form>
        </div>

        {error ? (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-[var(--color-white)]">
          {items.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-[var(--color-white)] text-slate-500">
                <Banknote className="h-6 w-6" />
              </div>

              <h2 className="mt-4 text-sm font-semibold text-slate-900">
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
                  <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500">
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
                        className="border-b border-slate-200 last:border-0 hover:bg-slate-100"
                      >
                        <td className="px-4 py-3">
                          <p className="max-w-[170px] truncate font-medium text-slate-900">
                            {manager.name}
                          </p>

                          <p className="max-w-[170px] truncate text-xs text-slate-500">
                            {manager.email}
                          </p>
                        </td>

                        <td className="px-4 py-3">
                          <p className="capitalize text-slate-800">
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

                        <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-emerald-700">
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
                                  className="h-10 w-10 rounded-md border border-slate-300 object-cover transition hover:border-amber-500/60"
                                />
                              </a>
                            ) : (
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-dashed border-slate-200 text-[10px] text-slate-500">
                                —
                              </span>
                            )}

                            <div className="min-w-0">
                              <p className="max-w-[130px] truncate font-mono text-xs text-slate-400">
                                {payment.reference || "—"}
                              </p>

                              {payment.proofUrl ? (
                                <a
                                  href={payment.proofUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:text-blue-700"
                                >
                                  Receipt
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              ) : (
                                <span className="text-[11px] text-slate-500">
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

                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                          {formatDateTime(payment.createdAt)}
                        </td>

                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setActive(payment)}
                            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
                              payment.status === "pending"
                                ? "border-amber-500/30 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20"
                                : "border-slate-300 text-slate-400 hover:bg-slate-100"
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
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 font-medium text-slate-400 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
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
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 font-medium text-slate-400 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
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
