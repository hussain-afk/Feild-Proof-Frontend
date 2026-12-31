import { useCallback, useContext, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import {
  AlertCircle, CalendarDays, Check, CheckCircle2, Clock3, Loader2,
  Minus, Plus, RefreshCw, Send, X, XCircle,
} from "lucide-react";

import { context } from "../../../context/context.jsx";
import { socket } from "../../../services/socket.js";
import { applyLeave, cancelLeave, getMyLeave } from "../../../api/leave.api.js";
import {
  addDaysToDateStr, leaveDaysText, leaveRangeText, todayDateStr,
} from "../../../utils/leaveDates.js";
import {
  btnGhost, btnPrimary, Card, CardTitle, PageHead, Pill, SoftBox, focusRing,
} from "../../DashboardKit.jsx";

const MAX_DAYS = 30;
const MAX_REASON = 300;
const QUICK_DAYS = [1, 2, 3, 5, 10];
const QUICK_REASONS = ["Family event", "Not feeling well", "Personal errand", "Travel"];

const labelClass = "mb-1.5 block text-xs font-medium text-ink2";
const fieldClass =
  "w-full rounded-[10px] border border-line bg-card px-3 text-[13px] text-ink placeholder:text-ink3 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15 aria-[invalid=true]:border-rose-500";
const chipClass = (active) =>
  `rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition ${focusRing} ${
    active
      ? "border-accent bg-accentsoft text-ink"
      : "border-line bg-card text-ink3 hover:border-accent/50 hover:text-ink"
  }`;
const stepperClass = `flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-line bg-card text-ink2 transition hover:bg-card2 disabled:opacity-40 ${focusRing}`;

const STEPS = [
  { title: "You apply", text: "Choose your dates and add a short reason." },
  { title: "Your manager decides", text: "The request appears on their Leave Requests page." },
  { title: "You get notified", text: "The decision arrives in your notifications." },
];

const formatDay = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "short", day: "numeric", month: "short",
  });

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 flex items-center gap-1 text-[11px] text-rose-600">
      <AlertCircle className="h-3 w-3 shrink-0" /> {message}
    </p>
  );
}

function Progress({ approved }) {
  const stages = ["Request sent", "Manager review", "Approved"];
  const current = approved ? 3 : 1;
  return (
    <ol className="mt-5 grid grid-cols-3" aria-label="Request progress">
      {stages.map((name, i) => (
        <li
          key={name}
          aria-current={i === current ? "step" : undefined}
          className="relative flex flex-col items-center gap-1.5 text-center"
        >
          {i > 0 && (
            <span
              className={`absolute right-1/2 top-3 h-0.5 w-full -translate-y-1/2 ${
                i <= current ? "bg-accent" : "bg-line"
              }`}
            />
          )}
          <span
            className={`relative flex h-6 w-6 items-center justify-center rounded-full border-2 bg-card ${
              i <= current ? "border-accent text-accent" : "border-line text-ink3"
            }`}
          >
            {i < current ? (
              <Check className="h-3 w-3" strokeWidth={3} />
            ) : (
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
            )}
          </span>
          <span className={`text-[11px] ${i <= current ? "font-medium text-ink" : "text-ink3"}`}>
            {name}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Fact({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-ink3">{label}</dt>
      <dd className="mt-0.5 text-[13px] font-semibold text-ink">{children}</dd>
    </div>
  );
}

function LeavePage() {
  const { user } = useContext(context);

  const [leave, setLeave] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [startDate, setStartDate] = useState(() => todayDateStr());
  const [days, setDays] = useState("1");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setLoadError("");
    }
    try {
      const data = await getMyLeave();
      setLeave(data?.leave || null);
      setLoadError("");
    } catch (error) {
      if (!silent) setLoadError(error?.message || "Could not load your leave.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialTimer = window.setTimeout(() => void load(), 0);
    const onUpdated = () => {
      setConfirmCancel(false);
      void load({ silent: true });
    };
    socket.on("leave:updated", onUpdated);
    socket.on("connect", onUpdated);
    return () => {
      window.clearTimeout(initialTimer);
      socket.off("leave:updated", onUpdated);
      socket.off("connect", onUpdated);
    };
  }, [load]);

  const today = todayDateStr();
  const dayNum = Number(days);
  const daysValid = Number.isInteger(dayNum) && dayNum >= 1 && dayNum <= MAX_DAYS;
  const startValid = /^\d{4}-\d{2}-\d{2}$/.test(startDate);
  const endDate = startValid && daysValid ? addDaysToDateStr(startDate, dayNum - 1) : "";

  const status = leave?.status;
  const isPending = status === "pending";
  const isApproved = status === "approved";
  const isRejected = status === "rejected";
  const isEnded = isApproved && leave.endDate < today;
  const isActiveNow = isApproved && leave.startDate <= today && !isEnded;
  const showForm = (!isPending && !isApproved) || isEnded;
  const managerName = user?.managerId?.name || "your manager";

  const view = isPending
    ? { Icon: Clock3, title: "Waiting for approval", tone: "amber", pill: "Pending",
        chip: "bg-amberbg text-[var(--pv-dashboard-amber-text)]",
        text: `Sent to ${managerName}. You’ll be notified when they decide.` }
    : isRejected
      ? { Icon: XCircle, title: "Request not approved", tone: "slate", pill: "Rejected",
          chip: "bg-rosebg text-[var(--pv-dashboard-rose-text)]",
          text: "You can send a new request below." }
      : { Icon: CheckCircle2,
          title: isEnded ? "Your last leave" : "Leave approved",
          tone: isEnded ? "slate" : isActiveNow ? "sage" : "blue",
          pill: isEnded ? "Completed" : isActiveNow ? "On leave now" : "Upcoming",
          chip: "bg-sagebg text-[var(--pv-dashboard-sage-icon)]",
          text: isEnded
            ? "This leave is over. You can request new leave below."
            : isActiveNow
              ? "You’re on approved leave today."
              : "Your time off is confirmed." };

  const clearError = (key) => setErrors((prev) => ({ ...prev, [key]: "" }));
  const changeDays = (value) => {
    setDays(String(value));
    clearError("days");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const next = {};
    if (!startValid) next.start = "Choose a start date.";
    else if (startDate < today) next.start = "The start date can’t be in the past.";
    if (!daysValid) next.days = `Enter a whole number from 1 to ${MAX_DAYS}.`;
    if (!reason.trim()) next.reason = "Add a short reason for your manager.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      const data = await applyLeave({ startDate, days: dayNum, reason: reason.trim() });
      setLeave(data?.leave || null);
      setReason("");
      setDays("1");
      toast.success(data?.message || "Leave request sent to your manager.");
    } catch (error) {
      toast.error(error?.message || "Could not send leave request.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (cancelling) return;
    setCancelling(true);
    try {
      const data = await cancelLeave();
      setLeave(null);
      toast.success(data?.message || "Leave request cancelled.");
    } catch (error) {
      toast.error(error?.message || "Could not cancel leave request.");
      void load({ silent: true });
    } finally {
      setCancelling(false);
      setConfirmCancel(false);
    }
  };

  let content;

  if (loading) {
    content = (
      <div role="status" className="mt-6 space-y-4 motion-safe:animate-pulse">
        <span className="sr-only">Loading your leave status…</span>
        <div className="h-28 rounded-[14px] border border-line bg-card" />
        <div className="h-80 rounded-[14px] border border-line bg-card" />
      </div>
    );
  } else if (loadError) {
    content = (
      <Card className="mt-6 flex flex-col items-center px-6 py-12 text-center">
        <AlertCircle className="h-7 w-7 text-[var(--pv-dashboard-rose-text)]" />
        <p className="mt-3 font-display text-[15px] font-semibold">Could not load your leave</p>
        <p className="mt-1 max-w-sm text-xs leading-5 text-ink3">{loadError}</p>
        <button type="button" onClick={() => void load()} className={`${btnGhost} mt-4`}>
          <RefreshCw className="h-3.5 w-3.5" /> Try again
        </button>
      </Card>
    );
  } else {
    content = (
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-5">
          {leave && (isPending || isApproved || isRejected) && (
            <Card className="p-4 sm:p-6">
              <div className="flex items-start gap-3">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${view.chip}`}>
                  <view.Icon className="h-5 w-5" strokeWidth={1.8} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-base font-semibold">{view.title}</h2>
                    <Pill tone={view.tone} dot>{view.pill}</Pill>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-ink3">{view.text}</p>
                </div>
              </div>

              {(isPending || (isApproved && !isEnded)) && <Progress approved={isApproved} />}

              <SoftBox className="mt-5 p-4">
                <dl className="grid gap-4 sm:grid-cols-3">
                  <Fact label="Dates">{leaveRangeText(leave.startDate, leave.endDate)}</Fact>
                  <Fact label="Duration">{leaveDaysText(leave.days)}</Fact>
                  <Fact label="Manager">{managerName}</Fact>
                </dl>
                <div className="mt-4 border-t border-linesoft pt-3">
                  <p className="text-[11px] text-ink3">Reason</p>
                  <p className="mt-1 whitespace-pre-line break-words text-[13px] leading-relaxed text-ink2">
                    {leave.reason}
                  </p>
                </div>
              </SoftBox>

              {isPending && (
                <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                  {confirmCancel ? (
                    <>
                      <p className="mr-auto text-xs font-medium">Cancel this request?</p>
                      <button type="button" disabled={cancelling} onClick={() => setConfirmCancel(false)} className={btnGhost}>
                        Keep request
                      </button>
                      <button
                        type="button"
                        disabled={cancelling}
                        onClick={() => void handleCancel()}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-[9px] bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 ${focusRing}`}
                      >
                        {cancelling && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {cancelling ? "Cancelling…" : "Yes, cancel it"}
                      </button>
                    </>
                  ) : (
                    <button type="button" onClick={() => setConfirmCancel(true)} className={btnGhost}>
                      <X className="h-3.5 w-3.5" /> Cancel request
                    </button>
                  )}
                </div>
              )}
            </Card>
          )}

          {showForm && (
            <Card>
              <CardTitle title="Request leave" sub={`Your request goes to ${managerName}.`} />
              <form onSubmit={handleSubmit} noValidate className="space-y-5 px-[18px] pb-5 pt-2">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="leave-start" className={labelClass}>Start date</label>
                    <input
                      id="leave-start"
                      type="date"
                      min={today}
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        clearError("start");
                      }}
                      aria-invalid={Boolean(errors.start)}
                      aria-describedby={errors.start ? "start-error" : undefined}
                      className={`${fieldClass} h-10`}
                    />
                    <FieldError id="start-error" message={errors.start} />
                  </div>
                  <div>
                    <label htmlFor="leave-days" className={labelClass}>Number of days</label>
                    <div className="flex gap-2">
                      <button type="button" aria-label="One day less" disabled={!daysValid || dayNum <= 1} onClick={() => changeDays(dayNum - 1)} className={stepperClass}>
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        id="leave-days"
                        type="number"
                        min="1"
                        max={MAX_DAYS}
                        inputMode="numeric"
                        value={days}
                        onChange={(e) => changeDays(e.target.value)}
                        aria-invalid={Boolean(errors.days)}
                        aria-describedby={errors.days ? "days-error" : undefined}
                        className={`${fieldClass} h-10 min-w-0 text-center tabular-nums`}
                      />
                      <button type="button" aria-label="One day more" disabled={!daysValid || dayNum >= MAX_DAYS} onClick={() => changeDays(dayNum + 1)} className={stepperClass}>
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <FieldError id="days-error" message={errors.days} />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2" role="group" aria-label="Quick durations">
                  {QUICK_DAYS.map((n) => (
                    <button key={n} type="button" aria-pressed={dayNum === n} onClick={() => changeDays(n)} className={chipClass(dayNum === n)}>
                      {leaveDaysText(n)}
                    </button>
                  ))}
                </div>

                <SoftBox className="p-4">
                  {endDate ? (
                    <dl aria-live="polite" className="grid grid-cols-3 gap-3">
                      <Fact label="First day">{formatDay(startDate)}</Fact>
                      <Fact label="Last day">{formatDay(endDate)}</Fact>
                      <Fact label="Total">{leaveDaysText(dayNum)}</Fact>
                    </dl>
                  ) : (
                    <p className="flex items-center gap-2 text-xs text-ink3">
                      <CalendarDays className="h-4 w-4" /> Choose a start date and number of days to preview your leave.
                    </p>
                  )}
                </SoftBox>

                <div>
                  <label htmlFor="leave-reason" className={labelClass}>Reason</label>
                  <div className="mb-2 flex flex-wrap gap-2">
                    {QUICK_REASONS.map((text) => (
                      <button
                        key={text}
                        type="button"
                        aria-pressed={reason === text}
                        onClick={() => {
                          setReason(text);
                          clearError("reason");
                        }}
                        className={chipClass(reason === text)}
                      >
                        {text}
                      </button>
                    ))}
                  </div>
                  <textarea
                    id="leave-reason"
                    rows={4}
                    maxLength={MAX_REASON}
                    value={reason}
                    onChange={(e) => {
                      setReason(e.target.value);
                      clearError("reason");
                    }}
                    aria-invalid={Boolean(errors.reason)}
                    aria-describedby={errors.reason ? "reason-error" : undefined}
                    placeholder="Tell your manager why you need the time off"
                    className={`${fieldClass} min-h-[96px] resize-y py-2.5 leading-relaxed`}
                  />
                  <div className="flex items-start justify-between gap-3">
                    <FieldError id="reason-error" message={errors.reason} />
                    <p className="ml-auto mt-1.5 text-[11px] tabular-nums text-ink3">
                      {reason.length}/{MAX_REASON}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end border-t border-linesoft pt-4">
                  <button type="submit" disabled={submitting} className={`${btnPrimary} h-10 w-full justify-center px-6 sm:w-auto`}>
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    {submitting ? "Sending…" : "Send request"}
                  </button>
                </div>
              </form>
            </Card>
          )}
        </div>

        <aside>
          <Card className="p-5">
            <h2 className="font-display text-sm font-semibold">How it works</h2>
            <ol className="mt-4">
              {STEPS.map((step, i) => (
                <li key={step.title} className="relative flex gap-3 pb-5 last:pb-0">
                  {i < STEPS.length - 1 && <span className="absolute bottom-0 left-3 top-6 w-px bg-line" />}
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accentsoft text-[11px] font-semibold text-ink">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-xs font-semibold">{step.title}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-ink3">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </aside>
      </div>
    );
  }

  return (
    <div className="min-h-full p-4 text-ink sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl">
        <PageHead title="Leave" sub="Request time off and track your manager’s decision." />
        {content}
      </div>
    </div>
  );
}

export default LeavePage;