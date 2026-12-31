import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Loader2,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react";

import { socket } from "../../../services/socket.js";
import {
  approveLeave,
  getTeamLeaves,
  rejectLeave,
} from "../../../api/leave.api.js";
import {
  leaveDaysText,
  leaveRangeText,
  todayDateStr,
} from "../../../utils/leaveDates.js";
import {
  InitialsAvatar,
  PageHead,
  Pill,
  Segmented,
  StatStrip,
  StatTile,
  btnGhost,
  focusRing,
} from "../../DashboardKit.jsx";

const EMPTY_DATA = { pending: [], approved: [], today: "" };
const DAY_MS = 86400000;

const baseBtn = `inline-flex h-9 items-center justify-center gap-1.5 rounded-[9px] border px-4 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;
const approveBtn = `${baseBtn} border-emerald-600 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700`;
const rejectBtn = `${baseBtn} border-rose-500/30 bg-card text-rose-600 hover:bg-rose-500/10`;
const rejectConfirmBtn = `${baseBtn} border-rose-600 bg-rose-600 text-white shadow-sm hover:bg-rose-700`;
const cancelBtn = `${baseBtn} border-line bg-card text-ink2 hover:bg-card2 hover:text-ink`;

/* ---------- Helpers ---------- */

const formatApplied = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// "YYYY-MM-DD" (ya usse lamba ISO string) ko UTC date banata hai
const parseDay = (value) => {
  const text = String(value || "").slice(0, 10);
  const date = new Date(`${text}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
};

const dayDiff = (from, to) => {
  const a = parseDay(from);
  const b = parseDay(to);
  return a && b ? Math.round((b - a) / DAY_MS) : null;
};

// "Starts in 3 days" / "Ends today" jaisa chhota text
const relativeText = (item, today) => {
  const start = dayDiff(today, item.startDate);
  const end = dayDiff(today, item.endDate);
  if (start === null || end === null) return "";

  if (start <= 0 && end >= 0) {
    return end === 0 ? "Ends today" : `Ends in ${end} day${end === 1 ? "" : "s"}`;
  }
  if (start === 1) return "Starts tomorrow";
  if (start > 1) return `Starts in ${start} days`;
  return "";
};

const matchesQuery = (item, query) =>
  `${item.name || ""} ${item.email || ""}`.toLowerCase().includes(query);

/* ---------- Small components ---------- */

function StateBox({ icon: Icon, iconClass, title, text, compact = false }) {
  return (
    <div
      className={`flex flex-col items-center rounded-[14px] border border-dashed border-line bg-card px-6 text-center ${
        compact ? "py-10" : "py-14"
      }`}
    >
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconClass}`}
      >
        <Icon className="h-5 w-5" strokeWidth={1.7} />
      </div>
      <p className="mt-4 font-display text-[15px] font-semibold text-ink">
        {title}
      </p>
      {text ? (
        <p className="mt-1 max-w-sm text-xs leading-5 text-ink3">{text}</p>
      ) : null}
    </div>
  );
}

// Section ka heading: icon + title + count + chhoti line
function SectionHead({ icon: Icon, iconClass, title, count, tone, sub }) {
  return (
    <div className="mb-3">
      <div className="flex items-center gap-2">
        <Icon className={`h-4 w-4 ${iconClass}`} strokeWidth={1.8} />
        <h2 className="font-display text-sm font-semibold text-ink">{title}</h2>
        <Pill tone={tone}>{count}</Pill>
      </div>
      {sub ? <p className="mt-1 pl-6 text-xs text-ink3">{sub}</p> : null}
    </div>
  );
}

// Chhota calendar tile: MON / 12
function DateTile({ date, highlight = false }) {
  const parsed = parseDay(date);

  return (
    <div
      className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-[11px] border ${
        highlight
          ? "border-[var(--pv-dashboard-sage-icon)]/30 bg-sagebg text-[var(--pv-dashboard-sage-text)]"
          : "border-line bg-card2 text-ink2"
      }`}
    >
      {parsed ? (
        <>
          <span className="text-[9.5px] font-semibold uppercase leading-none tracking-wider opacity-80">
            {parsed.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" })}
          </span>
          <span className="mt-0.5 font-display text-lg font-bold leading-none tabular-nums">
            {parsed.getUTCDate()}
          </span>
        </>
      ) : (
        <CalendarDays className="h-5 w-5" strokeWidth={1.7} />
      )}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10.5px] font-semibold uppercase tracking-wider text-ink3">
        {label}
      </dt>
      <dd className="mt-1 text-[13px] font-medium text-ink">{children}</dd>
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="animate-pulse rounded-[14px] border border-line bg-card p-5">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-linesoft" />
        <div className="flex-1 space-y-2">
          <div className="h-3.5 w-36 rounded bg-linesoft" />
          <div className="h-3 w-48 rounded bg-linesoft" />
        </div>
      </div>
      <div className="mt-4 h-20 rounded-xl bg-card2" />
    </div>
  );
}

/* ---------- Page ---------- */

function LeaveRequests() {
  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [deciding, setDeciding] = useState(null); // { id, action }
  const [confirmRejectId, setConfirmRejectId] = useState(null); // reject se pehle confirm
  const [query, setQuery] = useState("");
  const [approvedFilter, setApprovedFilter] = useState("all");

  const alive = useRef(true);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setLoadError("");
    }

    try {
      const res = await getTeamLeaves();
      if (!alive.current) return;

      setData({
        pending: Array.isArray(res?.pending) ? res.pending : [],
        approved: Array.isArray(res?.approved) ? res.approved : [],
        today: res?.today || "",
      });
      setLoadError("");
    } catch (error) {
      if (!alive.current) return;
      if (!silent) {
        setLoadError(error?.message || "Could not load leave requests.");
      }
    } finally {
      if (alive.current) {
        setLoaded(true);
        if (!silent) setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    alive.current = true;

    const initialTimer = window.setTimeout(() => {
      void load();
    }, 0);

    const onUpdated = () => void load({ silent: true });

    socket.on("leave:updated", onUpdated);
    socket.on("connect", onUpdated);

    return () => {
      alive.current = false;
      window.clearTimeout(initialTimer);
      socket.off("leave:updated", onUpdated);
      socket.off("connect", onUpdated);
    };
  }, [load]);

  const handleDecide = async (item, action) => {
    if (deciding) return;

    const workerId = item.workerId;
    setDeciding({ id: workerId, action });

    try {
      const api = action === "approve" ? approveLeave : rejectLeave;
      const res = await api(workerId);

      // Turant list update karo, phir server se sync kar lo.
      setData((prev) => {
        const pending = prev.pending.filter((row) => row.workerId !== workerId);
        let approved = prev.approved;

        if (action === "approve") {
          approved = prev.approved.some((row) => row.workerId === workerId)
            ? prev.approved.map((row) =>
                row.workerId === workerId ? { ...row, status: "approved" } : row
              )
            : [{ ...item, status: "approved" }, ...prev.approved];
        }

        return { ...prev, pending, approved };
      });

      // Sidebar badge ko batao ke count badal gaya hai.
      window.dispatchEvent(new Event("leave:changed"));

      toast.success(
        res?.message ||
          (action === "approve" ? "Leave approved." : "Leave request rejected.")
      );
      void load({ silent: true });
    } catch (error) {
      toast.error(error?.message || "Could not update this leave request.");
      void load({ silent: true });
    } finally {
      setDeciding(null);
      setConfirmRejectId(null);
    }
  };

  const today = data.today || todayDateStr();
  const q = query.trim().toLowerCase();

  const isNow = (item) => item.startDate <= today && item.endDate >= today;
  const onLeaveNowCount = data.approved.filter(isNow).length;

  const pending = q ? data.pending.filter((i) => matchesQuery(i, q)) : data.pending;
  const approved = data.approved
    .filter((item) => (q ? matchesQuery(item, q) : true))
    .filter((item) =>
      approvedFilter === "now"
        ? isNow(item)
        : approvedFilter === "upcoming"
        ? !isNow(item)
        : true
    );

  const anyBusy = Boolean(deciding);
  const hasAnyData = data.pending.length + data.approved.length > 0;

  return (
    <div className="min-h-full p-4 text-ink sm:p-6 lg:p-8">
      <div className="mx-auto max-w-4xl">
        <PageHead
          title="Leave requests"
          sub="Approve or reject time-off requests from your team. Workers are notified instantly."
        >
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className={btnGhost}
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Refresh
          </button>
        </PageHead>

        <StatStrip columns={3} className="mt-6">
          <StatTile
            icon={Clock3}
            tone="amber"
            label="Pending approval"
            value={data.pending.length}
            hint="Waiting for your decision"
          />
          <StatTile
            icon={CalendarDays}
            tone="sage"
            label="Approved & upcoming"
            value={data.approved.length}
            hint="Today or later"
          />
          <StatTile
            icon={Users}
            tone="blue"
            label="On leave now"
            value={onLeaveNowCount}
            hint="Approved for today"
          />
        </StatStrip>

        {loadError && !loading ? (
          <div
            role="alert"
            className="mt-6 flex flex-col items-center rounded-[14px] border border-line bg-card px-6 py-12 text-center"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rosebg text-[var(--pv-dashboard-rose-text)]">
              <AlertCircle className="h-5 w-5" strokeWidth={1.7} />
            </div>
            <p className="mt-4 font-display text-[15px] font-semibold text-ink">
              Could not load leave requests
            </p>
            <p className="mt-1 max-w-sm text-xs leading-5 text-ink3">
              {loadError}
            </p>
            <button
              type="button"
              onClick={() => void load()}
              className={`${btnGhost} mt-4`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try again
            </button>
          </div>
        ) : loading && !loaded ? (
          <div role="status" aria-live="polite" className="mt-6 space-y-3">
            <span className="sr-only">Loading leave requests...</span>
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : (
          <>
            {/* Search */}
            {hasAnyData && (
              <div className="relative mt-6 sm:max-w-sm">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink3" />
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by worker name or email"
                  aria-label="Search leave requests"
                  className="h-10 w-full rounded-[10px] border border-line bg-card pl-10 pr-10 text-xs text-ink placeholder:text-ink3 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className={`absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-ink3 transition hover:bg-card2 hover:text-ink ${focusRing}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            <div className="mt-6 space-y-8">
              {/* ---------- Pending ---------- */}
              <section aria-label="Pending leave requests">
                <SectionHead
                  icon={Clock3}
                  iconClass="text-[var(--pv-dashboard-amber-text)]"
                  title="Pending approval"
                  count={pending.length}
                  tone="amber"
                  sub="Review each request and approve or reject it."
                />

                {data.pending.length === 0 ? (
                  <StateBox
                    icon={CheckCircle2}
                    iconClass="bg-sagebg text-[var(--pv-dashboard-sage-icon)]"
                    title="You're all caught up"
                    text="New leave requests from your team will appear here for approval."
                  />
                ) : pending.length === 0 ? (
                  <StateBox
                    icon={Search}
                    iconClass="bg-card2 text-ink3"
                    title="No matching requests"
                    text="Try a different name or email."
                    compact
                  />
                ) : (
                  <ul className="space-y-3">
                    {pending.map((item) => {
                      const isApproving =
                        deciding?.id === item.workerId &&
                        deciding?.action === "approve";
                      const isRejecting =
                        deciding?.id === item.workerId &&
                        deciding?.action === "reject";
                      const confirming = confirmRejectId === item.workerId;
                      const applied = formatApplied(item.appliedAt);

                      return (
                        <li
                          key={item.workerId}
                          className="overflow-hidden rounded-[14px] border border-line bg-card shadow-[0_1px_2px_var(--pv-shadow-hairline)]"
                        >
                          {/* Header */}
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4 sm:px-5">
                            <InitialsAvatar
                              name={item.name}
                              src={item.avatar}
                              fallback="W"
                              className="h-10 w-10 text-[12px]"
                            />

                            <div className="min-w-0 flex-1 basis-40">
                              <p className="truncate text-[14px] font-semibold text-ink">
                                {item.name}
                              </p>
                              <p className="truncate text-[11.5px] text-ink3">
                                {item.email}
                              </p>
                            </div>

                            <Pill tone="amber" dot>
                              Pending
                            </Pill>
                          </div>

                          {/* Details */}
                          <div className="border-t border-linesoft bg-card2/50 px-4 py-4 sm:px-5">
                            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                              <Field label="Dates">
                                {leaveRangeText(item.startDate, item.endDate)}
                              </Field>
                              <Field label="Duration">
                                {leaveDaysText(item.days)}
                              </Field>
                              {applied ? (
                                <Field label="Sent">{applied}</Field>
                              ) : null}
                            </dl>

                            <div className="mt-4 border-t border-linesoft pt-3">
                              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-ink3">
                                Reason
                              </p>
                              <p className="mt-1 whitespace-pre-line break-words text-[13px] leading-relaxed text-ink2">
                                {item.reason || "No reason provided."}
                              </p>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex flex-col-reverse gap-2 border-t border-linesoft px-4 py-3 sm:flex-row sm:items-center sm:justify-end sm:px-5">
                            {confirming ? (
                              <>
                                <p className="text-xs text-ink3 sm:mr-auto">
                                  Reject this leave request?
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRejectId(null)}
                                  disabled={anyBusy}
                                  className={`${cancelBtn} w-full sm:w-auto`}
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDecide(item, "reject")}
                                  disabled={anyBusy}
                                  className={`${rejectConfirmBtn} w-full sm:w-auto`}
                                >
                                  {isRejecting ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <X className="h-3.5 w-3.5" />
                                  )}
                                  {isRejecting ? "Rejecting…" : "Yes, reject"}
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRejectId(item.workerId)}
                                  disabled={anyBusy}
                                  className={`${rejectBtn} w-full sm:w-auto`}
                                >
                                  <X className="h-3.5 w-3.5" />
                                  Reject
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDecide(item, "approve")}
                                  disabled={anyBusy}
                                  className={`${approveBtn} w-full sm:w-auto`}
                                >
                                  {isApproving ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Check className="h-3.5 w-3.5" />
                                  )}
                                  {isApproving ? "Approving…" : "Approve"}
                                </button>
                              </>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* ---------- Approved & upcoming ---------- */}
              <section aria-label="Approved leave">
                <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                  <SectionHead
                    icon={CalendarDays}
                    iconClass="text-[var(--pv-dashboard-sage-icon)]"
                    title="Approved & upcoming"
                    count={approved.length}
                    tone="sage"
                    sub="Know who is away, now and in the coming days."
                  />

                  {data.approved.length > 0 && (
                    <Segmented
                      label="Filter approved leave"
                      value={approvedFilter}
                      onChange={setApprovedFilter}
                      options={[
                        { id: "all", label: "All" },
                        { id: "now", label: "On leave now" },
                        { id: "upcoming", label: "Upcoming" },
                      ]}
                    />
                  )}
                </div>

                {data.approved.length === 0 ? (
                  <StateBox
                    icon={CalendarDays}
                    iconClass="bg-accentsoft text-[var(--pv-dashboard-accent-icon)]"
                    title="No approved leave coming up"
                    text="Approved leaves from today onwards will show here so you know who is away."
                    compact
                  />
                ) : approved.length === 0 ? (
                  <StateBox
                    icon={Search}
                    iconClass="bg-card2 text-ink3"
                    title="Nothing to show"
                    text="No approved leave matches this search or filter."
                    compact
                  />
                ) : (
                  <ul className="space-y-2.5">
                    {approved.map((item) => {
                      const now = isNow(item);
                      const relative = relativeText(item, today);

                      return (
                        <li
                          key={item.workerId}
                          className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[14px] border bg-card px-4 py-3.5 shadow-[0_1px_2px_var(--pv-shadow-hairline)] sm:px-5 ${
                            now ? "border-[var(--pv-dashboard-sage-icon)]/30" : "border-line"
                          }`}
                        >
                          <DateTile date={item.startDate} highlight={now} />

                          <div className="min-w-0 flex-1 basis-44">
                            <div className="flex items-center gap-2">
                              <InitialsAvatar
                                name={item.name}
                                src={item.avatar}
                                fallback="W"
                                className="h-6 w-6 text-[9px]"
                              />
                              <p className="truncate text-[13.5px] font-semibold text-ink">
                                {item.name}
                              </p>
                            </div>
                            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[11.5px] text-ink3">
                              <span className="font-medium text-ink2">
                                {leaveRangeText(item.startDate, item.endDate)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{leaveDaysText(item.days)}</span>
                            </p>
                            {item.reason ? (
                              <p
                                className="mt-0.5 truncate text-[11px] text-ink3"
                                title={item.reason}
                              >
                                {item.reason}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex shrink-0 flex-col items-end gap-1">
                            <Pill tone={now ? "sage" : "blue"} dot>
                              {now ? "On leave now" : "Upcoming"}
                            </Pill>
                            {relative ? (
                              <span className="text-[11px] text-ink3">{relative}</span>
                            ) : null}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default LeaveRequests;