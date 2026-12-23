import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import { context } from "../context/context";
import {
  Crown,
  Users,
  ClipboardList,
  CalendarDays,
  ArrowUpRight,
  AlertCircle,
  Clock,
  Sparkles,
  X,
  Loader,
} from "lucide-react";
import { focusRing } from "./DashboardKit.jsx";

const DAY_MS = 86400000;

const CTA_BASE =
  "inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-[9px] border px-4 text-xs font-semibold transition active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40";

function Stat({ icon: Icon, label, value, tone }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-[10px] border border-linesoft bg-card px-3 py-2.5">
      <div
        className={`flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] ${tone}`}
      >
        <Icon size={14} strokeWidth={1.7} />
      </div>
      <div className="min-w-0">
        <p className="truncate text-[10.5px] text-ink3">{label}</p>
        <p
          title={String(value)}
          className="truncate font-display text-[12.5px] font-semibold tabular-nums text-ink"
        >
          {value}
        </p>
      </div>
    </div>
  );
}

function PlanBanner() {
  const { user, isLoading, mySubscription } = useContext(context);
  const [now] = useState(() => Date.now());
  const [dismissed, setDismissed] = useState(false);

  if (!user || user.role !== "manager") return null;

  // mySubscription is the canonical source and stays live via socket events.
  // user.subscription is only a fallback, and only when it is populated
  // (on a fresh SPA login the API can return a bare ObjectId, not the plan).
  const populatedUserSubscription =
    user.subscription && typeof user.subscription === "object"
      ? user.subscription
      : null;

  const subscription = mySubscription || populatedUserSubscription;
  if (!subscription) return null;

  const {
    plan = "free",
    status = "active",
    workerLimit = 0,
    taskLimit = 0,
    endsAt,
  } = subscription;

  const normalizedPlan = String(plan).trim().toLowerCase();
  const normalizedStatus = String(status).trim().toLowerCase();

  const isFree = normalizedPlan === "free";
  const isPro = normalizedPlan === "pro";

  const expiryDate = endsAt ? new Date(endsAt) : null;
  const validDate = expiryDate && !Number.isNaN(expiryDate.getTime());

  const isExpired = isFree
    ? false
    : normalizedStatus !== "active" ||
      (validDate && now >= expiryDate.getTime());

  const displayStatus = isFree
    ? "Active"
    : isExpired
      ? "Expired"
      : normalizedStatus;

  const duration = isFree
    ? "Lifetime"
    : validDate
      ? expiryDate.toLocaleDateString("en-US", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "—";

  // Days left until the plan ends (only for active paid plans with a date)
  const daysLeft =
    !isFree && !isExpired && validDate
      ? Math.max(0, Math.ceil((expiryDate.getTime() - now) / DAY_MS))
      : null;
  const expiringSoon = daysLeft !== null && daysLeft <= 7;

  // How much of the plan period has passed (needs a start date from the API)
  const startRaw =
    subscription.startsAt ||
    subscription.startedAt ||
    subscription.createdAt;
  const startDate = startRaw ? new Date(startRaw) : null;
  const validStart = startDate && !Number.isNaN(startDate.getTime());
  const progress =
    !isFree && !isExpired && validDate && validStart && expiryDate > startDate
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(
              ((now - startDate.getTime()) /
                (expiryDate.getTime() - startDate.getTime())) *
                100
            )
          )
        )
      : null;

  // Users can hide the banner for this visit, but never an expired warning
  if (dismissed && !isExpired) return null;

  const theme = isExpired
    ? {
        shell: "border-[var(--pv-dashboard-rose-border)] bg-rosebg/70",
        iconWrap: "bg-rosebg text-[var(--pv-dashboard-rose-text)]",
        badge: "bg-rosebg text-[var(--pv-dashboard-rose-text)]",
        dot: "bg-rose",
        cta: "border-[var(--pv-dashboard-rose-cta-border)] bg-[var(--color-rose)] text-[var(--pv-dashboard-rose-cta-text)] hover:bg-[var(--pv-dashboard-rose-cta-hover)]",
        stat: "bg-rosebg text-[var(--pv-dashboard-rose-text)]",
        description: "Your plan has expired. Upgrade to keep full access.",
      }
    : expiringSoon
      ? {
          shell: "border-[var(--pv-dashboard-amber-border)] bg-amberbg/70",
          iconWrap: "bg-amberbg text-[var(--pv-dashboard-amber-text)]",
          badge: "bg-amberbg text-[var(--pv-dashboard-amber-text)]",
          dot: "bg-amber",
          cta: "border-[var(--pv-dashboard-amber-cta-border)] bg-[var(--color-amber)] text-[var(--pv-dashboard-amber-cta-text)] hover:bg-[var(--pv-dashboard-amber-cta-border)]",
          stat: "bg-amberbg text-[var(--pv-dashboard-amber-text)]",
          description:
            "Your plan is ending soon. Renew to avoid any interruption.",
        }
      : isPro
        ? {
            shell: "border-line bg-card",
            iconWrap: "bg-accentsoft text-[var(--pv-dashboard-accent-icon)]",
            badge: "bg-sagebg text-[var(--pv-dashboard-sage-text)]",
            dot: "bg-sage",
            cta: "border-btnborder bg-btn text-[var(--pv-dashboard-button-text)] hover:bg-accentdeep",
            stat: "bg-card2 text-[var(--pv-dashboard-blue-text)]",
            description: "Premium access is active for your team.",
          }
        : {
            shell: "border-line bg-card",
            iconWrap: "bg-accentsoft text-[var(--pv-dashboard-accent-icon)]",
            badge: "bg-accentsoft text-[var(--pv-dashboard-blue-text)]",
            dot: "bg-accent",
            cta: "border-btnborder bg-btn text-[var(--pv-dashboard-button-text)] hover:bg-accentdeep",
            stat: "bg-card2 text-[var(--pv-dashboard-blue-text)]",
            description: "Free plan with lifetime access.",
          };

  const ctaLabel = isExpired
    ? "Renew plan"
    : expiringSoon
      ? "Renew"
      : isPro
        ? "Manage"
        : "Upgrade";

  if (isLoading) {
    return (
      <div className="flex items-center gap-3 rounded-[14px] border border-line bg-card p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-accentsoft text-[var(--pv-dashboard-accent-icon)]">
          <Loader size={18} className="animate-spin" />
        </div>
        <p className="text-xs font-medium text-ink3">Loading plan details...</p>
      </div>
    );
  }

  return (
    <section
      aria-label="Your subscription"
      className={`rounded-[14px] border p-4 shadow-[0_1px_2px_var(--pv-shadow-hairline)] ${theme.shell}`}
    >
      {/* top row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] ${theme.iconWrap}`}
          >
            {isExpired ? (
              <AlertCircle size={19} strokeWidth={1.8} />
            ) : (
              <Crown size={19} strokeWidth={1.8} />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-[13px] font-semibold capitalize tracking-tight text-ink">
                {normalizedPlan} plan
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-semibold capitalize ${theme.badge}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${theme.dot}`} />
                {displayStatus}
              </span>
              {daysLeft !== null && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                    expiringSoon
                      ? "bg-amberbg text-[var(--pv-dashboard-amber-text)]"
                      : "bg-card2 text-ink3"
                  }`}
                >
                  <Clock size={11} />
                  {daysLeft === 0
                    ? "Ends today"
                    : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-ink3">{theme.description}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Link to="/manager/plans" className={`${CTA_BASE} ${theme.cta}`}>
            {ctaLabel}
            <ArrowUpRight size={14} strokeWidth={2.25} />
          </Link>
          {!isExpired && (
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Hide plan banner"
              title="Hide for now"
              className={`flex h-[34px] w-[34px] items-center justify-center rounded-[9px] text-ink3 transition hover:bg-card2 hover:text-ink ${focusRing}`}
            >
              <X size={15} strokeWidth={1.8} />
            </button>
          )}
        </div>
      </div>

      {progress !== null && (
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between text-[10.5px] text-ink3">
            <span>Plan period</span>
            <span className="tabular-nums">{progress}% used</span>
          </div>
          <div
            role="progressbar"
            aria-label="Plan period used"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1 overflow-hidden rounded-full bg-[var(--pv-dashboard-progress-track)]"
          >
            <div
              className={`h-full rounded-full transition-all duration-700 ${theme.dot}`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {isFree && (
        <p className="mt-3 flex items-center gap-2 rounded-[10px] border border-linesoft bg-card2 px-3 py-2 text-[11px] text-ink2">
          <Sparkles size={13} className="shrink-0 text-accent" strokeWidth={1.8} />
          Need more workers or tasks? Upgrade to raise your limits.
        </p>
      )}

      {/* stats */}
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <Stat icon={Users} label="Workers" value={workerLimit} tone={theme.stat} />
        <Stat
          icon={ClipboardList}
          label="Tasks"
          value={taskLimit}
          tone={theme.stat}
        />
        <Stat
          icon={CalendarDays}
          label={isFree ? "Duration" : isExpired ? "Ended" : "Ends"}
          value={duration}
          tone={theme.stat}
        />
      </div>
    </section>
  );
}

export default PlanBanner;
