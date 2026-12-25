import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import { context } from "../context/context";
import {
  Crown,
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  ClipboardList,
  Clock,
  Users,
  X,
  Loader,
} from "lucide-react";
import { focusRing } from "./DashboardKit.jsx";

const DAY_MS = 86400000;

const CTA_BASE =
  "inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[9px] border px-4 text-xs font-semibold transition active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 sm:flex-none";

// Small info chip (workers, tasks, end date)
function Chip({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-linesoft bg-card2 px-2 py-0.5 text-[11px] font-medium text-ink2">
      <Icon size={12} strokeWidth={1.8} className="text-ink3" />
      {children}
    </span>
  );
}

function PlanBanner() {
  const { user, isLoading, mySubscription } = useContext(context);
  const [now] = useState(() => Date.now());
  const [dismissed, setDismissed] = useState(false);

  // Only managers see this banner
  if (!user || user.role !== "manager") return null;

  if (isLoading) {
    return (
      <div className="flex items-center gap-3 rounded-[12px] border border-line bg-card px-4 py-3">
        <Loader size={16} className="animate-spin text-ink3" />
        <p className="text-xs font-medium text-ink3">Loading plan details...</p>
      </div>
    );
  }

  // mySubscription is the live source; user.subscription is only a fallback
  // (and only when it is a full object, not a bare id).
  const fallback =
    user.subscription && typeof user.subscription === "object"
      ? user.subscription
      : null;

  const subscription = mySubscription || fallback;
  if (!subscription) return null;

  const {
    plan = "free",
    status = "active",
    workerLimit = 0,
    taskLimit = 0,
    endsAt,
  } = subscription;

  const planName = String(plan).trim().toLowerCase();
  const isFree = planName === "free";
  const isPro = planName === "pro";

  const endDate = endsAt ? new Date(endsAt) : null;
  const hasEndDate = endDate && !Number.isNaN(endDate.getTime());

  const isExpired = isFree
    ? false
    : String(status).trim().toLowerCase() !== "active" ||
      (hasEndDate && now >= endDate.getTime());

  const daysLeft =
    !isFree && !isExpired && hasEndDate
      ? Math.max(0, Math.ceil((endDate.getTime() - now) / DAY_MS))
      : null;
  const endingSoon = daysLeft !== null && daysLeft <= 7;

  // An expired warning can't be hidden; everything else can
  if (dismissed && !isExpired) return null;

  const endText = hasEndDate
    ? endDate.toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

  // One small style set per state
  const look = isExpired
    ? {
        shell: "border-[var(--pv-dashboard-rose-border)] bg-rosebg/60",
        icon: "bg-rosebg text-[var(--pv-dashboard-rose-text)]",
        dot: "bg-rose",
        status: "text-[var(--pv-dashboard-rose-text)]",
        cta: "border-[var(--pv-dashboard-rose-cta-border)] bg-[var(--color-rose)] text-[var(--pv-dashboard-rose-cta-text)] hover:bg-[var(--pv-dashboard-rose-cta-hover)]",
        label: "Renew plan",
      }
    : endingSoon
      ? {
          shell: "border-[var(--pv-dashboard-amber-border)] bg-amberbg/60",
          icon: "bg-amberbg text-[var(--pv-dashboard-amber-text)]",
          dot: "bg-amber",
          status: "text-[var(--pv-dashboard-amber-text)]",
          cta: "border-[var(--pv-dashboard-amber-cta-border)] bg-[var(--color-amber)] text-[var(--pv-dashboard-amber-cta-text)] hover:bg-[var(--pv-dashboard-amber-cta-border)]",
          label: "Renew",
        }
      : {
          shell: "border-line bg-card",
          icon: "bg-accentsoft text-[var(--pv-dashboard-accent-icon)]",
          dot: isPro ? "bg-sage" : "bg-accent",
          status: "text-ink2",
          cta: "border-btnborder bg-btn text-[var(--pv-dashboard-button-text)] hover:bg-accentdeep",
          label: isPro ? "Manage plan" : "Upgrade",
        };

  const statusText = isExpired ? "Expired" : "Active";

  return (
    <section
      aria-label="Your subscription"
      className={`rounded-[12px] border px-4 py-3 shadow-[0_1px_2px_var(--pv-shadow-hairline)] ${look.shell}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Plan info */}
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] ring-1 ring-black/5 ${look.icon}`}
          >
            {isExpired ? (
              <AlertCircle size={17} strokeWidth={1.8} />
            ) : (
              <Crown size={17} strokeWidth={1.8} />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <h3 className="font-display text-sm font-semibold capitalize text-ink">
                {planName} plan
              </h3>

              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${look.status}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${look.dot}`} />
                {statusText}
              </span>

              {endingSoon && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amberbg px-2 py-0.5 text-[10.5px] font-semibold text-[var(--pv-dashboard-amber-text)]">
                  <Clock size={11} />
                  {daysLeft === 0
                    ? "Ends today"
                    : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`}
                </span>
              )}
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Chip icon={Users}>{workerLimit} workers</Chip>
              <Chip icon={ClipboardList}>{taskLimit} tasks</Chip>
              <Chip icon={CalendarDays}>
                {isFree ? "Lifetime access" : `${isExpired ? "Ended" : "Ends"} ${endText}`}
              </Chip>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          <Link to="/manager/plans" className={`${CTA_BASE} ${look.cta} shadow-sm`}>
            {look.label}
            <ArrowUpRight size={14} strokeWidth={2.25} />
          </Link>

          {!isExpired && (
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Hide plan banner"
              title="Hide for now"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] text-ink3 transition hover:bg-card2 hover:text-ink ${focusRing}`}
            >
              <X size={15} strokeWidth={1.8} />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

export default PlanBanner;