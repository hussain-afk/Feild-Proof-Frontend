import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { context } from "../context/context";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Users,
  ClipboardList,
  PackageOpen,
  Shield,
  CalendarDays,
  X,
  CheckCircle2,
  Banknote,
  Building2,
  Copy,
  Loader2,
  Smartphone,
  Upload,
  AlertCircle,
} from "lucide-react";
import useSubscriptions from "../hooks/useSubscriptions";
import { socket } from "../services/socket.js";
import { StatStrip, StatTile } from "./DashboardKit.jsx";
import {
  verifyPayment,
  getPaymentOptions,
  getMyPayments,
  submitManualPaymentRequest,
} from "../api/billing.api";

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const normalize = (value) => String(value || "").trim().toLowerCase();

const isFreePlan = (plan) =>
  normalize(plan?.plan) === "free" || toNumber(plan?.price) === 0;

const getStatus = (plan) => {
  if (isFreePlan(plan)) return "active";
  return normalize(plan?.status) || "inactive";
};

const isPlanExpired = (plan) => {
  if (isFreePlan(plan)) return false;
  if (getStatus(plan) !== "active") return true;

  if (plan.endsAt) {
    const expiry = new Date(plan.endsAt).getTime();
    if (Number.isFinite(expiry) && Date.now() >= expiry) return true;
  }

  return false;
};

const formatPrice = (price) => {
  const amount = toNumber(price);
  if (amount === 0) return "Free";

  return `Rs ${amount.toLocaleString("en-PK")}`;
};

const getBillingText = (plan) => {
  if (isFreePlan(plan)) return "forever";

  const days = toNumber(plan.days);

  if (days === 30) return "/ month";
  if (days === 365) return "/ year";

  return days > 0 ? `/ ${days} days` : "one-time";
};

const pricePerWorker = (plan) => {
  const price = toNumber(plan.price);
  const workers = toNumber(plan.workerLimit);

  return price > 0 && workers > 0 ? price / workers : null;
};

const isCurrentPlan = (plan, subscription) => {
  if (!plan || !subscription) return false;

  const subPlan = normalize(subscription.plan);

  if (!subPlan || subPlan === "none") return false;
  if (normalize(subscription.status) !== "active") return false;

  if (subscription.planId && plan._id) {
    return String(subscription.planId) === String(plan._id);
  }

  return normalize(plan.plan) === subPlan;
};

const FILTERS = [
  { key: "all", label: "All plans" },
  { key: "monthly", label: "Monthly" },
  { key: "yearly", label: "Yearly" },
];

const matchesFilter = (plan, filter) => {
  if (filter === "all" || isFreePlan(plan)) return true;

  const days = toNumber(plan.days);

  return filter === "monthly" ? days === 30 : days === 365;
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--pv-marketing-page)]";

const formatDate = (value) =>
  new Date(value).toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/* ------------------------------------------------------------------ */
/* Plan Card                                                            */
/* ------------------------------------------------------------------ */

function PlanCard({
  plan,
  isCurrent,
  isBestValue,
  onChoose,
  onCancel,
  onPayManual,
  manualEnabled,
  safepayEnabled,
  busy = false,
}) {
  const [showAll, setShowAll] = useState(false);

  const free = isFreePlan(plan);
  const available = !isPlanExpired(plan);
  const perWorker = pricePerWorker(plan);

  const features = Array.isArray(plan.features) ? plan.features : [];
  const visibleFeatures = showAll ? features : features.slice(0, 4);

  return (
    <article
      className={`flex h-full flex-col rounded-xl border bg-[var(--color-white)] ${
        isCurrent
          ? "border-emerald-500/40"
          : isBestValue
            ? "border-blue-500/40"
            : "border-slate-200"
      }`}
    >
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {/* Heading */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold capitalize text-slate-900">
              {plan.plan}
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {free ? "Starter access" : "Full field team access"}
            </p>
          </div>

          {isCurrent ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-1 text-[11px] font-medium text-emerald-700">
              <Check size={12} />
              Current
            </span>
          ) : isBestValue ? (
            <span className="shrink-0 rounded-md border border-blue-500/25 bg-blue-600/10 px-2 py-1 text-[11px] font-medium text-blue-700">
              Best value
            </span>
          ) : null}
        </div>

        {/* Price */}
        <div className="mt-6 border-b border-slate-200 pb-5">
          <div className="flex flex-wrap items-end gap-2">
            <span className="text-3xl font-semibold tracking-tight text-slate-900">
              {formatPrice(plan.price)}
            </span>

            <span className="mb-1 text-sm text-slate-500">
              {getBillingText(plan)}
            </span>
          </div>

          <p className="mt-2 min-h-5 text-xs text-slate-500">
            {free
              ? "No credit card required"
              : perWorker
                ? `About Rs ${Math.round(perWorker).toLocaleString("en-PK")} per worker`
                : "\u00a0"}
          </p>
        </div>

        {/* Action */}
        <div className="mt-5">
          {isCurrent ? (
            <>
              <div className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-sm font-medium text-emerald-700">
                <CheckCircle2 size={16} />
                Your active plan
              </div>

              {!free && (
                <button
                  type="button"
                  onClick={() => onCancel(plan)}
                  className={`mt-2 h-9 w-full rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-500/10 ${focusRing}`}
                >
                  Cancel subscription
                </button>
              )}
            </>
          ) : free || safepayEnabled || !available ? (
            <button
              type="button"
              disabled={!available || busy}
              onClick={() => onChoose(plan)}
              className={`flex h-10 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-500 ${focusRing} ${
                isBestValue
                  ? "bg-blue-600 text-white hover:bg-blue-700"
                  : free
                    ? "border border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
                    : "border border-slate-300 bg-transparent text-slate-900 hover:bg-slate-100"
              }`}
            >
              {busy ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Redirecting...
                </>
              ) : available ? (
                free ? (
                  "Get started free"
                ) : (
                  "Choose this plan"
                )
              ) : (
                "Not available"
              )}
            </button>
          ) : (
            <div className="flex min-h-10 w-full items-center justify-center rounded-lg border border-dashed border-slate-200 bg-[var(--color-white)] px-3 text-center text-xs text-slate-500">
              Card payments are temporarily unavailable
              {manualEnabled ? " — use bank / JazzCash below" : ""}
            </div>
          )}

          {manualEnabled && !isCurrent && !free && available && (
            <button
              type="button"
              onClick={() => onPayManual(plan)}
              className={`mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-400 transition hover:border-amber-500/40 hover:bg-amber-500/10 hover:text-amber-700 ${focusRing}`}
            >
              <Banknote size={15} />
              Pay via bank / JazzCash
            </button>
          )}
        </div>

        {/* Limits */}
        <StatStrip columns={2} className="mt-5">
          <StatTile
            icon={Users}
            tone="blue"
            label="Workers"
            value={toNumber(plan.workerLimit)}
          />
          <StatTile
            icon={ClipboardList}
            tone="slate"
            label="Tasks"
            value={toNumber(plan.taskLimit)}
          />
        </StatStrip>

        {/* Features */}
        {features.length > 0 && (
          <div className="mt-5 flex-1 border-t border-slate-200 pt-4">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
              What&apos;s included
            </p>

            <ul className="mt-3 space-y-2.5">
              {visibleFeatures.map((feature, index) => (
                <li
                  key={`${feature}-${index}`}
                  className="flex items-start gap-2.5 text-sm text-slate-400"
                >
                  <Check
                    size={15}
                    className="mt-0.5 shrink-0 text-blue-600"
                    strokeWidth={2.5}
                  />

                  <span className="leading-relaxed">{feature}</span>
                </li>
              ))}
            </ul>

            {features.length > 4 && (
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className={`mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 ${focusRing}`}
              >
                {showAll
                  ? "Show less"
                  : `Show ${features.length - 4} more ${
                      features.length - 4 === 1 ? "feature" : "features"
                    }`}

                {showAll ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Cancel Modal                                                         */
/* ------------------------------------------------------------------ */

function ConfirmCancel({ plan, onClose, onConfirm, busy = false }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !busy && onClose();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [busy, onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={busy ? undefined : onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[calc(100vh-0.75rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-[22px] border border-slate-200 bg-[var(--color-white)] text-slate-900 shadow-2xl sm:max-h-[88vh] sm:rounded-2xl"
      >
        <div className="px-4 pb-1.5 pt-2.5 sm:hidden">
          <span className="mx-auto block h-1 w-10 rounded-full bg-slate-200" />
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600">
              <X size={18} />
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              aria-label="Close dialog"
              className={`-mr-1.5 -mt-1.5 flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 sm:m-0 sm:h-8 sm:w-8 sm:rounded-md ${focusRing}`}
            >
              <X size={17} />
            </button>
          </div>

          <h2
            id="cancel-title"
            className="mt-4 text-base font-semibold capitalize text-slate-900 sm:text-lg"
          >
            Cancel {plan.plan} plan?
          </h2>

          <p className="mt-2 text-[13px] leading-6 text-slate-500 sm:text-sm">
            Your team will lose this plan&apos;s limits and benefits. You can
            subscribe again at any time.
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:flex-row sm:justify-end sm:px-4 sm:pb-4">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className={`h-11 w-full rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 sm:h-9 sm:w-auto sm:rounded-lg sm:text-slate-400 ${focusRing}`}
          >
            Keep my plan
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-60 sm:h-9 sm:w-auto sm:rounded-lg ${focusRing}`}
          >
            {busy ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Canceling...
              </>
            ) : (
              "Yes, cancel"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Manual Payment Modal (JazzCash / Easypaisa / Bank transfer)          */
/* ------------------------------------------------------------------ */

const METHOD_ICONS = {
  jazzcash: Smartphone,
  easypaisa: Smartphone,
  bank_transfer: Building2,
};

const copyToClipboard = async (value) => {
  if (!value) return;

  try {
    await navigator.clipboard.writeText(String(value));
    toast.success("Copied");
  } catch {
    toast.error("Could not copy. Please type it manually.");
  }
};

function ManualPaymentModal({ plan, config, onClose, onSubmitted }) {
  const methods = Array.isArray(config?.methods) ? config.methods : [];

  const [methodId, setMethodId] = useState(methods[0]?.id || "");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const selected =
    methods.find((method) => method.id === methodId) || methods[0] || null;

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape" && !submitting) onClose();
    };

    document.addEventListener("keydown", onKey);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, submitting]);

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview]
  );

  const handleFile = (event) => {
    const next = event.target.files?.[0] || null;

    if (next && next.size > 10 * 1024 * 1024) {
      setError("Screenshot must be smaller than 10 MB");
      return;
    }

    setError("");
    setFile(next);

    setPreview((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return next ? URL.createObjectURL(next) : "";
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmed = reference.trim();

    if (trimmed.length < 4) {
      setError("Transaction ID must be at least 4 characters");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const data = await submitManualPaymentRequest({
        planId: plan._id,
        method: methodId,
        reference: trimmed,
        note: note.trim(),
        proofFile: file,
      });

      toast.success(
        data?.message || "Payment request submitted. An admin will verify it."
      );

      onSubmitted?.(data?.payment || null);
      onClose();
    } catch (submitError) {
      setError(
        submitError?.message ||
          "Could not submit the request. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => !submitting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="manual-payment-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[calc(100vh-0.75rem)] w-full max-w-xl flex-col overflow-hidden rounded-t-[22px] border border-slate-200 bg-[var(--color-white)] text-slate-900 shadow-2xl sm:max-h-[92dvh] sm:rounded-2xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 p-4 sm:p-5">
          <div className="min-w-0">
            <h2
              id="manual-payment-title"
              className="break-words text-base font-semibold capitalize text-slate-900 sm:text-lg"
            >
              Pay for {plan.plan} — {formatPrice(plan.price)}
            </h2>

            <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500 sm:text-xs">
              Send the payment, then submit the transaction ID. An admin will
              verify it and activate your plan.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close dialog"
            className={`-mr-1 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 sm:m-0 sm:h-8 sm:w-8 sm:rounded-md ${focusRing}`}
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 touch-pan-y space-y-4 overflow-y-auto overscroll-contain p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:space-y-5 sm:p-5"
        >
          <fieldset>
            <legend className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
              Payment method
            </legend>

            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {methods.map((method) => {
                const Icon = METHOD_ICONS[method.id] || Banknote;
                const active = method.id === methodId;

                return (
                  <label
                    key={method.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm transition ${
                      active
                        ? "border-amber-500/50 bg-amber-500/10 text-amber-800"
                        : "border-slate-200 bg-[var(--color-white)] text-slate-400 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="manual-method"
                      value={method.id}
                      checked={active}
                      onChange={() => setMethodId(method.id)}
                      className="sr-only"
                    />

                    <Icon size={16} className="shrink-0" />
                    <span className="min-w-0 truncate">{method.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {selected && (
            <div className="rounded-xl border border-slate-200 bg-[var(--color-white)] p-4">
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Send {formatPrice(plan.price)} to
              </p>

              <dl className="mt-2 space-y-2 text-sm">
                {selected.accountTitle && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Account title</dt>
                    <dd className="text-right font-medium text-slate-900">
                      {selected.accountTitle}
                    </dd>
                  </div>
                )}

                {selected.accountNumber && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">
                      {selected.id === "bank_transfer"
                        ? "Account number"
                        : "Number"}
                    </dt>
                    <dd className="flex items-center gap-2 text-right font-mono font-medium text-slate-900">
                      {selected.accountNumber}
                      <button
                        type="button"
                        onClick={() => copyToClipboard(selected.accountNumber)}
                        aria-label="Copy account number"
                        className={`rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 ${focusRing}`}
                      >
                        <Copy size={13} />
                      </button>
                    </dd>
                  </div>
                )}

                {selected.iban && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">IBAN</dt>
                    <dd className="flex items-center gap-2 break-all text-right font-mono text-xs font-medium text-slate-900">
                      {selected.iban}
                      <button
                        type="button"
                        onClick={() => copyToClipboard(selected.iban)}
                        aria-label="Copy IBAN"
                        className={`rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 ${focusRing}`}
                      >
                        <Copy size={13} />
                      </button>
                    </dd>
                  </div>
                )}

                {selected.bankName && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Bank</dt>
                    <dd className="text-right font-medium text-slate-900">
                      {selected.bankName}
                    </dd>
                  </div>
                )}
              </dl>

              {config?.note && (
                <p className="mt-3 border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-500">
                  {config.note}
                </p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="manual-reference"
              className="text-[11px] font-medium uppercase tracking-wide text-slate-500"
            >
              Transaction ID / reference{" "}
              <span className="text-rose-600">*</span>
            </label>

            <input
              id="manual-reference"
              type="text"
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              maxLength={120}
              required
              placeholder="e.g. 1234567890123 (JazzCash TID or bank ref)"
              className={`mt-2 h-10 w-full rounded-lg border border-slate-200 bg-[var(--color-white)] px-3 text-sm text-slate-900 placeholder:text-slate-500 outline-none transition focus:border-amber-500/60 focus:ring-2 focus:ring-amber-500/20 ${focusRing}`}
            />
          </div>

          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
              Receipt screenshot (recommended)
            </p>

            <label
              className={`mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-[var(--color-white)] px-4 py-5 text-sm text-slate-500 transition hover:border-amber-500/40 hover:text-amber-700 ${focusRing}`}
            >
              <Upload size={16} />
              {file ? file.name : "Upload receipt (max 10 MB)"}

              <input
                type="file"
                accept="image/*"
                onChange={handleFile}
                className="sr-only"
              />
            </label>

            {preview && (
              <img
                src={preview}
                alt="Receipt preview"
                className="mt-3 max-h-40 w-auto rounded-lg border border-slate-200 object-contain"
              />
            )}
          </div>

          <div>
            <label
              htmlFor="manual-note"
              className="text-[11px] font-medium uppercase tracking-wide text-slate-500"
            >
              Note (optional)
            </label>

            <textarea
              id="manual-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={2}
              maxLength={500}
              placeholder="e.g. Sent from my Easypaisa wallet"
              className={`mt-2 w-full resize-none rounded-lg border border-slate-200 bg-[var(--color-white)] p-3 text-sm text-slate-900 placeholder:text-slate-500 outline-none transition focus:border-amber-500/60 focus:ring-2 focus:ring-amber-500/20 ${focusRing}`}
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-700"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className={`h-11 w-full rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-500 hover:bg-slate-100 disabled:opacity-50 sm:h-10 sm:w-auto sm:rounded-lg sm:text-slate-400 ${focusRing}`}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting || methods.length === 0}
              className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-60 sm:h-10 sm:w-auto sm:rounded-lg ${focusRing}`}
            >
              {submitting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <CheckCircle2 size={16} />
              )}
              Submit payment request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */

function AllPlans() {
  const { handleCancelSubscription, handleCreateCheckoutSession } =
    useSubscriptions();

  const { allPlans, mySubscription, setMySubscription, syncUser, refresh } =
    useContext(context);

  const [searchParams, setSearchParams] = useSearchParams();
  const paymentHandled = useRef(false);

  const plans = useMemo(
    () => (Array.isArray(allPlans) ? allPlans : []),
    [allPlans]
  );

  const [filter, setFilter] = useState("all");
  const [planToCancel, setPlanToCancel] = useState(null);
  const [manualConfig, setManualConfig] = useState(null);
  const [manualPlan, setManualPlan] = useState(null);
  const [myPayments, setMyPayments] = useState([]);
  const [safepayEnabled, setSafepayEnabled] = useState(true);
  const [checkoutPlanId, setCheckoutPlanId] = useState(null);
  const [canceling, setCanceling] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadManualPayments = async () => {
      const [options, payments] = await Promise.all([
        getPaymentOptions().catch(() => null),
        getMyPayments().catch(() => []),
      ]);

      if (cancelled) return;

      setManualConfig(options?.manual || null);
      setSafepayEnabled(options?.safepayEnabled !== false);
      setMyPayments(Array.isArray(payments) ? payments : []);
    };

    // Admin approve karte hi plan activate hota hai aur socket event aata hai.
    // Us waqt pending banner ko stale na chhodo - payments dobara fetch karo.
    const refreshPayments = async () => {
      const payments = await getMyPayments().catch(() => []);

      if (cancelled) return;
      setMyPayments(Array.isArray(payments) ? payments : []);
    };

    loadManualPayments();
    socket.on("subscription", refreshPayments);
    socket.on("manual_payment_updated", refreshPayments);
    socket.on("payment_options_updated", loadManualPayments);

    return () => {
      cancelled = true;
      socket.off("subscription", refreshPayments);
      socket.off("manual_payment_updated", refreshPayments);
      socket.off("payment_options_updated", loadManualPayments);
    };
  }, []);

  const pendingManual = useMemo(
    () =>
      myPayments.find(
        (payment) =>
          payment.provider === "manual" && payment.status === "pending"
      ) || null,
    [myPayments]
  );

  const manualEnabled = manualConfig?.enabled === true;

  useEffect(() => {
    if (paymentHandled.current) return;

    const tracker = searchParams.get("tracker");
    const canceled = searchParams.get("canceled");

    if (canceled) {
      paymentHandled.current = true;
      toast.error("Payment canceled");
      setSearchParams({}, { replace: true });
      return;
    }

    if (!tracker) return;

    paymentHandled.current = true;
    toast.success("Payment received. Confirming your plan...");

    const confirmPayment = async () => {
      for (let attempt = 0; attempt < 10; attempt += 1) {
        try {
          const result = await verifyPayment(tracker);

          if (result?.status === "failed") {
            setSearchParams({}, { replace: true });
            toast.error("Payment was not completed. Please try again.");
            return;
          }

          if (result?.status === "paid" && result.subscription) {
            setMySubscription(result.subscription);
            setSearchParams({}, { replace: true });
            toast.success("Your plan is now active");
            return;
          }
        } catch (error) {
          console.error("Payment verification failed:", error);
        }

        await new Promise((resolve) => setTimeout(resolve, 1500));
      }

      if (typeof refresh === "function") {
        await refresh({ force: true });
      } else if (typeof syncUser === "function") {
        await syncUser();
      }

      setSearchParams({}, { replace: true });
      toast.error("Payment is still processing. Please refresh in a minute.");
    };

    confirmPayment();
  }, [searchParams, setSearchParams, setMySubscription, syncUser, refresh]);

  const handleChoosePlan = async (plan) => {
    if (checkoutPlanId) return;

    if (isFreePlan(plan)) {
      toast("The Free plan is available on every account.");
      return;
    }

    if (!safepayEnabled) {
      toast.error(
        "Card payments are temporarily unavailable. Please use bank / JazzCash."
      );
      return;
    }

    setCheckoutPlanId(plan._id);

    try {
      await handleCreateCheckoutSession(plan._id);
    } catch (error) {
      console.error("Checkout Frontend Error:", error);
      setCheckoutPlanId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (canceling) return;

    setCanceling(true);

    try {
      await handleCancelSubscription();
      setPlanToCancel(null);
    } catch {
      // Error toast hook se aa chuka hai; modal khula rehta hai
    } finally {
      setCanceling(false);
    }
  };

  const visiblePlans = useMemo(
    () => plans.filter((plan) => matchesFilter(plan, filter)),
    [plans, filter]
  );

  const bestValueId = useMemo(() => {
    const comparable = plans.filter(
      (plan) => !isPlanExpired(plan) && pricePerWorker(plan) !== null
    );

    if (comparable.length < 2) return null;

    return comparable.reduce((a, b) =>
      pricePerWorker(b) < pricePerWorker(a) ? b : a
    )._id;
  }, [plans]);

  const activeSubscription =
    mySubscription &&
    normalize(mySubscription.status) === "active" &&
    mySubscription.plan &&
    normalize(mySubscription.plan) !== "none";

  return (
    <div className="min-h-full bg-[var(--pv-marketing-page)] text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Plans &amp; billing
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Choose the plan that fits your team. All prices are in PKR.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter plans"
            className="inline-flex w-full rounded-lg border border-slate-200 bg-[var(--color-white)] p-1 sm:w-auto"
          >
            {FILTERS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                onClick={() => setFilter(key)}
                className={`flex-1 rounded-md px-4 py-2 text-xs font-medium sm:flex-none sm:text-sm ${focusRing} ${
                  filter === key
                    ? "bg-slate-200 text-slate-900"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        {/* Active subscription */}
        {activeSubscription && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-[var(--color-white)] p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                  <CheckCircle2 size={18} />
                </div>

                <div>
                  <p className="text-xs text-slate-500">Current subscription</p>

                  <p className="mt-0.5 text-sm font-medium capitalize text-slate-900">
                    {mySubscription.plan} plan
                    <span className="ml-2 text-xs font-normal text-emerald-600">
                      Active
                    </span>
                  </p>
                </div>
              </div>

              {mySubscription.endsAt && (
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <CalendarDays size={14} />
                  <span>
                    Ends {formatDate(mySubscription.endsAt)}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Pending manual payment */}
        {pendingManual && (
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700">
                <Banknote size={18} />
              </div>

              <div>
                <p className="text-sm font-medium text-amber-800">
                  Manual payment under review
                </p>

                <p className="mt-0.5 text-xs text-amber-700/70">
                  {formatPrice((pendingManual.amount || 0) / 100)} for{" "}
                  <span className="capitalize">
                    {pendingManual.plan || "your"} plan
                  </span>
                  {pendingManual.reference
                    ? ` · Ref ${pendingManual.reference}`
                    : ""}
                </p>
              </div>
            </div>

            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-medium text-amber-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
              Awaiting admin review
            </span>
          </div>
        )}

        {/* Section heading */}
        <div className="mt-10 flex items-center justify-between">
          <h2 className="text-sm font-medium text-slate-400">
            Available plans
          </h2>

          <span className="text-xs text-slate-500">
            {visiblePlans.length}{" "}
            {visiblePlans.length === 1 ? "plan" : "plans"}
          </span>
        </div>

        {/* Plans */}
        {visiblePlans.length === 0 ? (
          <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-slate-200 bg-[var(--color-white)] px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-slate-200 bg-[var(--color-white)] text-slate-500">
              <PackageOpen size={22} />
            </div>

            <h3 className="mt-4 text-sm font-semibold text-slate-900">
              No plans in this filter
            </h3>

            <p className="mt-1 max-w-xs text-sm text-slate-500">
              Try All plans, or check back when new plans are published.
            </p>

            {filter !== "all" && (
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 ${focusRing}`}
              >
                Show all plans
              </button>
            )}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visiblePlans.map((plan) => {
              const current = isCurrentPlan(plan, mySubscription);

              return (
                <PlanCard
                  key={plan._id}
                  plan={plan}
                  isCurrent={current}
                  isBestValue={plan._id === bestValueId && !current}
                  onChoose={handleChoosePlan}
                  onCancel={setPlanToCancel}
                  onPayManual={setManualPlan}
                  manualEnabled={manualEnabled}
                  safepayEnabled={safepayEnabled}
                  busy={checkoutPlanId === plan._id}
                />
              );
            })}
          </div>
        )}

        {/* Footer */}
        <div className="mt-10 border-t border-slate-200 pt-5">
          <div className="flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Shield size={14} className="text-slate-500" />
              {safepayEnabled
                ? manualEnabled
                  ? "Secure payments via Safepay or manual transfer"
                  : "Secure payments via Safepay"
                : manualEnabled
                  ? "Payments via bank transfer / JazzCash"
                  : "Payments are temporarily unavailable"}
            </div>

            <span className="text-xs text-slate-500">
              Prices in PKR · Free plan cannot be cancelled
            </span>
          </div>
        </div>
      </div>

      {/* Cancel modal */}
      {planToCancel && (
        <ConfirmCancel
          plan={planToCancel}
          onClose={() => !canceling && setPlanToCancel(null)}
          onConfirm={handleConfirmCancel}
          busy={canceling}
        />
      )}

      {/* Manual payment modal */}
      {manualPlan && (
        <ManualPaymentModal
          plan={manualPlan}
          config={manualConfig}
          onClose={() => setManualPlan(null)}
          onSubmitted={(payment) => {
            if (payment) {
              setMyPayments((previous) => [payment, ...previous]);
            }
          }}
        />
      )}
    </div>
  );
}

export default AllPlans;
