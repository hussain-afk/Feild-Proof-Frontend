import { useContext, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import { context } from "../../../context/context";
import useVerification from "../../../hooks/useVerification";
import useLiveLocationSharing from "../../../hooks/useLiveLocationSharing";
import useAuth from "../../../hooks/useAuth";

import WorkerTaskCard from "./TaskCard";

import {
  CheckCircle2,
  Clock3,
  Inbox,
  ListTodo,
  PlayCircle,
  Loader2,
  AlertCircle,
  CalendarDays,
  CreditCard,
  Wallet,
  ArrowRight,
} from "lucide-react";

import Modal from "../../Modal";
import LoadingState from "../../LoadingState.jsx";
import {
  btnPrimary,
  btnGhost,
  chipGhost,
  inputSoft,
  focusRing,
  displayName,
  greetingWord,
  Card,
  CardTitle,
  PageHead,
  Pill,
  StatStrip,
  StatTile,
  ChartCard,
  NoData,
  EmptyPanel,
  chartTooltip,
  axisTick,
} from "../../DashboardKit.jsx";

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

const inputClass = inputSoft;

const labelClass = "mb-1.5 block text-[11px] font-medium text-ink3";

// GPS accuracy limit
const MAX_GPS_ACCURACY = import.meta.env.DEV ? Infinity : 100;

const GEO_ERRORS = {
  1: "Location permission is blocked. Allow location for this site in your browser settings, then try again.",
  2: "Your location is not available. Turn on GPS (location) on your phone and try again.",
  3: "Getting your location took too long. Go to an open area and try again.",
};

const STATUS_META = {
  pending: { label: "Pending", tone: "amber" },
  "in-progress": { label: "In progress", tone: "blue" },
  completed: { label: "Completed", tone: "sage" },
  approved: { label: "Approved", tone: "sage" },
  rejected: { label: "Rejected", tone: "rose" },
  overdue: { label: "Expired", tone: "rose" },
};

const normalizeStatus = (status) =>
  String(status || "pending").toLowerCase().replace(/_/g, "-");

const statusMeta = (status) =>
  STATUS_META[normalizeStatus(status)] || STATUS_META.pending;

const dayKey = (date) =>
  `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

const formatDueShort = (value) => {
  if (!value) return "No due date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No due date";
  return date.toLocaleString("en-US", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
};

// Check whether task has a valid site location
const hasSiteLocation = (task) => {
  const lat = task?.siteLocation?.latitude;
  const lng = task?.siteLocation?.longitude;

  if (lat === "" || lat == null || lng === "" || lng == null) {
    return false;
  }

  const latitude = Number(lat);
  const longitude = Number(lng);

  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    !(latitude === 0 && longitude === 0)
  );
};

// Get current GPS position
const getPosition = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported"));
      return;
    }

    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 0,
    });
  });

/* ------------------------------------------------------------------ */
/* Worker Dashboard                                                   */
/* ------------------------------------------------------------------ */

function WorkerDashboard() {
  const { updatePayment } = useAuth();
  const { verifyCheckIn, verifyCheckOut } = useVerification();

  const {
    myTasks,
    user,
    paymentModalOpen,
    setPaymentModalOpen,
    isLoading,
  } = useContext(context);

  // Payment modal state
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountHolderName, setAccountHolderName] = useState("");
  const [jazzcashOrEasypaisaNumber, setJazzcashOrEasypaisaNumber] =
    useState("jazzcash");

  const [paymentError, setPaymentError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Tasks
  const tasks = useMemo(
    () => (Array.isArray(myTasks) ? myTasks : []),
    [myTasks]
  );
  useLiveLocationSharing(tasks);

  // Task counts
  const counts = useMemo(() => {
    const result = {
      pending: 0,
      "in-progress": 0,
      completed: 0,
      overdue: 0,
    };

    tasks.forEach((task) => {
      const key = normalizeStatus(task.status);
      if (result[key] !== undefined) {
        result[key] += 1;
      }
    });

    return result;
  }, [tasks]);

  const percentOfTotal = (n) =>
    tasks.length
      ? `${Math.round(((n || 0) / tasks.length) * 100)}% of all tasks`
      : "No tasks yet";

  // Deadlines over the next 7 days (real due dates)
  const deadlineData = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const days = Array.from({ length: 7 }, (_, index) => {
      const day = new Date(today);
      day.setDate(today.getDate() + index);
      return day;
    });

    const dueCount = {};
    tasks.forEach((task) => {
      if (!task.dueDate) return;
      const date = new Date(task.dueDate);
      if (Number.isNaN(date.getTime())) return;
      const key = dayKey(date);
      dueCount[key] = (dueCount[key] || 0) + 1;
    });

    return days.map((day, index) => ({
      label:
        index === 0
          ? "Today"
          : day.toLocaleDateString("en-US", { weekday: "short" }),
      value: dueCount[dayKey(day)] || 0,
    }));
  }, [tasks]);

  const hasDeadlines = deadlineData.some((day) => day.value > 0);

  // Next up: active tasks sorted by nearest due date
  const nextUp = useMemo(() => {
    const active = tasks.filter((task) => {
      const key = normalizeStatus(task.status);
      return key === "pending" || key === "in-progress";
    });

    return [...active]
      .sort((a, b) => {
        const aTime = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
        const bTime = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
        return (Number.isNaN(aTime) ? Infinity : aTime) -
          (Number.isNaN(bTime) ? Infinity : bTime);
      })
      .slice(0, 4);
  }, [tasks]);

  // Payment details status
  const payment = user?.paymentMethod || null;
  const hasPayment = Boolean(
    payment?.bankName && payment?.accountHolderName && payment?.accountNumber
  );
  const maskedAccount = payment?.accountNumber
    ? `••••${String(payment.accountNumber).slice(-4)}`
    : "";

  // Dates
  const todayShort = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  /* ---------------- Payment ---------------- */

  const closePaymentModal = () => {
    setPaymentError("");
    setPaymentModalOpen(false);
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();

    if (
      !bankName.trim() ||
      !accountNumber.trim() ||
      !accountHolderName.trim() ||
      !jazzcashOrEasypaisaNumber
    ) {
      setPaymentError("Fill in all payment details before saving.");
      return;
    }

    if (!user?._id) {
      setPaymentError("User information is unavailable. Please try again.");
      return;
    }

    setPaymentError("");
    setIsSaving(true);

    try {
      await updatePayment(
        user._id,
        bankName,
        accountNumber,
        accountHolderName,
        jazzcashOrEasypaisaNumber
      );

      setPaymentModalOpen(false);
    } catch (error) {
      console.error("Payment update error:", error);
      setPaymentError("Could not save your details. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  /* ---------------- Check in / out ---------------- */

  /**
   * Rules:
   * 1. If task has site location, GPS is required.
   * 2. If task has no site location, GPS is optional.
   * 3. If GPS accuracy is weak for a location-based task,
   *    check-in/check-out will not continue.
   */

  const runWithLocation = async (
    taskId,
    imageFile,
    action,
    actionName
  ) => {
    const task = tasks.find(
      (item) => String(item._id) === String(taskId)
    );

    const needsLocation = hasSiteLocation(task);

    // Empty strings are used instead of null for FormData
    let latitude = "";
    let longitude = "";
    let gpsAccuracy = "";

    // Get GPS position
    let position = null;

    try {
      position = await getPosition();
    } catch (geoError) {
      if (needsLocation) {
        throw new Error(
          GEO_ERRORS[geoError.code] ||
            `Your device could not give a location, so you cannot ${actionName} here.`,
          { cause: geoError }
        );
      }

      // GPS is optional when the task has no site location
    }

    if (position) {
      const {
        latitude: lat,
        longitude: lng,
        accuracy,
      } = position.coords;

      if (needsLocation && accuracy > MAX_GPS_ACCURACY) {
        throw new Error(
          `Your GPS signal is weak (accurate to about ${Math.round(
            accuracy
          )} m). Move to an open area, wait a few seconds and try again.`
        );
      }

      latitude = lat;
      longitude = lng;
      gpsAccuracy = Math.round(accuracy);
    }

    // Send request to backend
    try {
      return await action(
        taskId,
        latitude,
        longitude,
        imageFile,
        gpsAccuracy
      );
    } catch (error) {
      throw new Error(
        error?.response?.data?.message ||
          `Could not complete ${actionName}. Please try again.`,
        { cause: error }
      );
    }
  };

  const handleCheckIn = (id, imageFile) =>
    runWithLocation(id, imageFile, verifyCheckIn, "check in");

  const handleCheckOut = (id, imageFile) =>
    runWithLocation(id, imageFile, verifyCheckOut, "check out");

  /* ---------------- Loading ---------------- */

  if (isLoading) {
    return (
      <LoadingState
        message="Loading tasks"
        subtext="Syncing your workspace"
      />
    );
  }

  /* ---------------- Dashboard UI ---------------- */

  return (
    <>
      <div className="min-h-full text-ink">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-4 p-4 sm:px-6 sm:py-[22px] lg:px-7">
          {/* ================= GREETING HEAD ================= */}
          <PageHead
            title={`${greetingWord()}, ${displayName(user)}`}
            sub="Check in at each site and upload proof of your work."
          >
            <span className={chipGhost}>
              <CalendarDays className="h-3.5 w-3.5 text-ink3" strokeWidth={1.7} />
              {todayShort}
            </span>
            <button
              type="button"
              onClick={() => setPaymentModalOpen(true)}
              className={btnPrimary}
            >
              <CreditCard className="h-3.5 w-3.5" strokeWidth={2} />
              Payment details
            </button>
          </PageHead>

          {/* ================= STAT STRIP ================= */}
          <StatStrip columns={4}>
            <StatTile
              icon={ListTodo}
              tone="slate"
              label="Total"
              value={tasks.length}
              hint={`${counts.completed} completed${
                counts.overdue ? ` · ${counts.overdue} expired` : ""
              }`}
            />
            <StatTile
              icon={Clock3}
              tone="amber"
              label="Pending"
              value={counts.pending}
              hint={percentOfTotal(counts.pending)}
            />
            <StatTile
              icon={PlayCircle}
              tone="blue"
              label="In progress"
              value={counts["in-progress"]}
              hint={percentOfTotal(counts["in-progress"])}
            />
            <StatTile
              icon={CheckCircle2}
              tone="sage"
              label="Completed"
              value={counts.completed}
              hint={percentOfTotal(counts.completed)}
            />
          </StatStrip>

          {/* ================= DEADLINES + NEXT UP ================= */}
          <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1.62fr_1fr]">
            <ChartCard
              title="Deadlines ahead"
              sub="Your tasks due over the next 7 days"
              bodyClass="px-[10px] pb-3 pt-1 sm:pl-[6px] sm:pr-3"
            >
              {tasks.length === 0 || !hasDeadlines ? (
                <NoData
                  label={
                    tasks.length === 0
                      ? "No tasks assigned yet"
                      : "No deadlines in the next 7 days"
                  }
                  className="h-[198px]"
                />
              ) : (
                <div
                  className="h-[198px]"
                  role="img"
                  aria-label="Tasks due per day over the next 7 days"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={deadlineData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid stroke="var(--pv-dashboard-chart-grid)" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={axisTick}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={axisTick}
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip {...chartTooltip} />
                      <Bar
                        dataKey="value"
                        name="Tasks due"
                        fill="var(--pv-dashboard-chart-bar)"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={34}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartCard>

            {/* ---------- Next up + payment status ---------- */}
            <Card className="flex min-w-0 flex-col">
              <CardTitle
                title="Next up"
                sub={`${nextUp.length} active task${nextUp.length === 1 ? "" : "s"} nearest in due date`}
              />

              {nextUp.length === 0 ? (
                <div className="px-[18px] pb-3 pt-2">
                  <p className="text-[11.5px] leading-relaxed text-ink3">
                    {tasks.length === 0
                      ? "Nothing assigned yet. New tasks from your manager will appear here."
                      : "You're all caught up. No pending or in-progress tasks right now."}
                  </p>
                </div>
              ) : (
                <ul className="flex flex-col px-[18px] pb-2">
                  {nextUp.map((task) => {
                    const meta = statusMeta(task.status);
                    return (
                      <li
                        key={task._id}
                        className="flex items-center gap-2.5 border-t border-linesoft py-2.5 first:border-t-0 first:pt-1"
                      >
                        <div className="min-w-0 flex-1">
                          <p
                            title={task.title}
                            className="truncate text-[11.5px] font-semibold leading-[1.25] text-ink"
                          >
                            {task.title || "Untitled task"}
                          </p>
                          <p className="mt-0.5 truncate text-[10px] text-ink3">
                            {task.siteLocation?.name || "No site location"} ·{" "}
                            {formatDueShort(task.dueDate)}
                          </p>
                        </div>
                        <Pill tone={meta.tone}>{meta.label}</Pill>
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="mt-auto px-[18px] pb-[18px] pt-2">
                <div className="rounded-[10px] border border-linesoft bg-card2/70 px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <Wallet className="h-3.5 w-3.5 shrink-0 text-ink3" strokeWidth={1.7} />
                    <span className="text-[11.5px] font-semibold text-ink">
                      Payment details
                    </span>
                    <Pill tone={hasPayment ? "sage" : "amber"} className="ml-auto">
                      {hasPayment ? "Saved" : "Missing"}
                    </Pill>
                  </div>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-ink3">
                    {hasPayment
                      ? `${payment.bankName} · ${maskedAccount}`
                      : "Add your bank or wallet details so payouts can reach you."}
                  </p>
                  <button
                    type="button"
                    onClick={() => setPaymentModalOpen(true)}
                    className={`mt-2 inline-flex items-center gap-1 rounded text-[11px] font-semibold text-accent transition hover:text-accentdeep ${focusRing}`}
                  >
                    {hasPayment ? "Update details" : "Add payment details"}
                    <ArrowRight className="h-3 w-3" strokeWidth={2} />
                  </button>
                </div>
              </div>
            </Card>
          </section>

          {/* ================= ASSIGNED TASKS ================= */}
          <section aria-label="Assigned tasks" className="flex flex-col gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-[14px] font-semibold leading-snug text-ink">
                Assigned to you
              </h2>
              <p className="mt-0.5 text-[11px] text-ink3">
                {tasks.length} task{tasks.length !== 1 ? "s" : ""}
              </p>
            </div>

            {tasks.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {tasks.map((task) => (
                  <WorkerTaskCard
                    key={task._id}
                    task={task}
                    onCheckIn={handleCheckIn}
                    onCheckOut={handleCheckOut}
                  />
                ))}
              </div>
            ) : (
              <EmptyPanel
                icon={Inbox}
                title="No tasks assigned"
                text="New site tasks from your manager appear here as soon as they are assigned. You will also get a notification."
              />
            )}
          </section>
        </div>
      </div>

      {/* ================= PAYMENT MODAL ================= */}

      <Modal
        isOpen={paymentModalOpen}
        onClose={closePaymentModal}
        title="Add payment details"
        subtitle="We need these to send you your payments."
      >
        <form onSubmit={handlePaymentSubmit} className="space-y-4">
          <div>
            <label htmlFor="bank-name" className={labelClass}>
              Bank name
            </label>

            <input
              id="bank-name"
              type="text"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="e.g. Meezan Bank"
              autoComplete="off"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="account-number" className={labelClass}>
              Account number or IBAN
            </label>

            <input
              id="account-number"
              type="text"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="PK00 XXXX 0000 0000 0000 0000"
              autoComplete="off"
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="holder-name" className={labelClass}>
              Account holder name
            </label>

            <input
              id="holder-name"
              type="text"
              value={accountHolderName}
              onChange={(e) => setAccountHolderName(e.target.value)}
              placeholder="Name as shown on your account"
              autoComplete="name"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="wallet" className={labelClass}>
              Mobile wallet
            </label>

            <select
              id="wallet"
              value={jazzcashOrEasypaisaNumber || "jazzcash"}
              onChange={(e) =>
                setJazzcashOrEasypaisaNumber(e.target.value)
              }
              className={`${inputClass} cursor-pointer`}
            >
              <option value="jazzcash">JazzCash</option>
              <option value="easypaisa">Easypaisa</option>
            </select>
          </div>

          {paymentError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[10px] border border-[var(--pv-dashboard-rose-border)] bg-rosebg px-3 py-2.5 text-[11.5px] text-[var(--pv-dashboard-rose-deep-alt)]"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
              <span>{paymentError}</span>
            </div>
          )}

          <div className="flex gap-2 border-t border-linesoft pt-4">
            <button
              type="button"
              onClick={closePaymentModal}
              disabled={isSaving}
              className={`${btnGhost} h-10 flex-1`}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className={`${btnPrimary} h-10 flex-1`}
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save details"
              )}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default WorkerDashboard;
