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
} from "lucide-react";
import useSubscriptions from "../hooks/useSubscriptions";
import { verifyPayment } from "../api/billing.api";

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
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0f17]";

const formatDate = (value) =>
  new Date(value).toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/* ------------------------------------------------------------------ */
/* Plan Card                                                            */
/* ------------------------------------------------------------------ */

function PlanCard({ plan, isCurrent, isBestValue, onChoose, onCancel }) {
  const [showAll, setShowAll] = useState(false);

  const free = isFreePlan(plan);
  const available = !isPlanExpired(plan);
  const perWorker = pricePerWorker(plan);

  const features = Array.isArray(plan.features) ? plan.features : [];
  const visibleFeatures = showAll ? features : features.slice(0, 4);

  return (
    <article
      className={`flex h-full flex-col rounded-xl border bg-[#111827] ${
        isCurrent
          ? "border-emerald-500/40"
          : isBestValue
            ? "border-sky-500/40"
            : "border-slate-800"
      }`}
    >
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {/* Heading */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold capitalize text-white">
              {plan.plan}
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {free ? "Starter access" : "Full field team access"}
            </p>
          </div>

          {isCurrent ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-1 text-[11px] font-medium text-emerald-300">
              <Check size={12} />
              Current
            </span>
          ) : isBestValue ? (
            <span className="shrink-0 rounded-md border border-sky-500/25 bg-sky-500/10 px-2 py-1 text-[11px] font-medium text-sky-300">
              Best value
            </span>
          ) : null}
        </div>

        {/* Price */}
        <div className="mt-6 border-b border-slate-800 pb-5">
          <div className="flex flex-wrap items-end gap-2">
            <span className="text-3xl font-semibold tracking-tight text-white">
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
              <div className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-sm font-medium text-emerald-300">
                <CheckCircle2 size={16} />
                Your active plan
              </div>

              {!free && (
                <button
                  type="button"
                  onClick={() => onCancel(plan)}
                  className={`mt-2 h-9 w-full rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-500/10 ${focusRing}`}
                >
                  Cancel subscription
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              disabled={!available}
              onClick={() => onChoose(plan)}
              className={`flex h-10 w-full items-center justify-center rounded-lg text-sm font-semibold disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-slate-800/60 disabled:text-slate-500 ${focusRing} ${
                isBestValue
                  ? "bg-sky-500 text-white hover:bg-sky-400"
                  : free
                    ? "border border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"
                    : "border border-slate-700 bg-transparent text-slate-100 hover:bg-slate-800"
              }`}
            >
              {available
                ? free
                  ? "Get started free"
                  : "Choose this plan"
                : "Not available"}
            </button>
          )}
        </div>

        {/* Limits */}
        <dl className="mt-5 grid grid-cols-2 divide-x divide-slate-800 rounded-lg border border-slate-800">
          <div className="p-3">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
              <Users size={13} />
              Workers
            </dt>

            <dd className="mt-1 text-xl font-semibold tabular-nums text-white">
              {toNumber(plan.workerLimit)}
            </dd>
          </div>

          <div className="p-3">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
              <ClipboardList size={13} />
              Tasks
            </dt>

            <dd className="mt-1 text-xl font-semibold tabular-nums text-white">
              {toNumber(plan.taskLimit)}
            </dd>
          </div>
        </dl>

        {/* Features */}
        {features.length > 0 && (
          <div className="mt-5 flex-1 border-t border-slate-800 pt-4">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
              What&apos;s included
            </p>

            <ul className="mt-3 space-y-2.5">
              {visibleFeatures.map((feature, index) => (
                <li
                  key={`${feature}-${index}`}
                  className="flex items-start gap-2.5 text-sm text-slate-300"
                >
                  <Check
                    size={15}
                    className="mt-0.5 shrink-0 text-sky-400"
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
                className={`mt-3 inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300 ${focusRing}`}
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

function ConfirmCancel({ plan, onClose, onConfirm }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm overflow-hidden rounded-xl border border-slate-800 bg-[#111827] shadow-xl"
      >
        <div className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-500/10 text-rose-400">
              <X size={18} />
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className={`rounded-md p-1.5 text-slate-500 hover:bg-slate-800 hover:text-white ${focusRing}`}
            >
              <X size={16} />
            </button>
          </div>

          <h2
            id="cancel-title"
            className="mt-4 text-lg font-semibold capitalize text-white"
          >
            Cancel {plan.plan} plan?
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            Your team will lose this plan&apos;s limits and benefits. You can
            subscribe again at any time.
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-800 p-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className={`h-9 rounded-lg border border-slate-700 px-4 text-sm font-medium text-slate-300 hover:bg-slate-800 ${focusRing}`}
          >
            Keep my plan
          </button>

          <button
            type="button"
            onClick={onConfirm}
            className={`h-9 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-500 ${focusRing}`}
          >
            Yes, cancel
          </button>
        </div>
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
    if (isFreePlan(plan)) {
      toast("The Free plan is available on every account.");
      return;
    }

    try {
      await handleCreateCheckoutSession(plan._id);
    } catch (error) {
      console.error("Checkout Frontend Error:", error);
    }
  };

  const handleConfirmCancel = async () => {
    await handleCancelSubscription();
    setPlanToCancel(null);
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
    <div className="min-h-full bg-[#0b0f17] text-slate-100">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              Plans &amp; billing
            </h1>

            <p className="mt-1 text-sm text-slate-400">
              Choose the plan that fits your team. All prices are in PKR.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter plans"
            className="inline-flex w-full rounded-lg border border-slate-800 bg-[#111827] p-1 sm:w-auto"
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
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        {/* Active subscription */}
        {activeSubscription && (
          <div className="mt-6 rounded-xl border border-slate-800 bg-[#111827] p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                  <CheckCircle2 size={18} />
                </div>

                <div>
                  <p className="text-xs text-slate-500">Current subscription</p>

                  <p className="mt-0.5 text-sm font-medium capitalize text-white">
                    {mySubscription.plan} plan
                    <span className="ml-2 text-xs font-normal text-emerald-400">
                      Active
                    </span>
                  </p>
                </div>
              </div>

              {mySubscription.endsAt && (
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <CalendarDays size={14} />
                  <span>
                    Ends {formatDate(mySubscription.endsAt)}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Section heading */}
        <div className="mt-10 flex items-center justify-between">
          <h2 className="text-sm font-medium text-slate-300">
            Available plans
          </h2>

          <span className="text-xs text-slate-500">
            {visiblePlans.length}{" "}
            {visiblePlans.length === 1 ? "plan" : "plans"}
          </span>
        </div>

        {/* Plans */}
        {visiblePlans.length === 0 ? (
          <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-slate-800 bg-[#111827]/50 px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-slate-800 bg-[#0b1220] text-slate-500">
              <PackageOpen size={22} />
            </div>

            <h3 className="mt-4 text-sm font-semibold text-white">
              No plans in this filter
            </h3>

            <p className="mt-1 max-w-xs text-sm text-slate-500">
              Try All plans, or check back when new plans are published.
            </p>

            {filter !== "all" && (
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`mt-4 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-400 ${focusRing}`}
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
                />
              );
            })}
          </div>
        )}

        {/* Footer */}
        <div className="mt-10 border-t border-slate-800 pt-5">
          <div className="flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Shield size={14} className="text-slate-500" />
              Secure payments via Safepay
            </div>

            <span className="text-xs text-slate-600">
              Prices in PKR · Free plan cannot be cancelled
            </span>
          </div>
        </div>
      </div>

      {/* Cancel modal */}
      {planToCancel && (
        <ConfirmCancel
          plan={planToCancel}
          onClose={() => setPlanToCancel(null)}
          onConfirm={handleConfirmCancel}
        />
      )}
    </div>
  );
}

export default AllPlans;
