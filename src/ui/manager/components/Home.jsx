import {
  useContext,
  useState,
  useMemo,
  useCallback,
  useRef,
  useDeferredValue,
  memo,
} from "react";
import { NavLink } from "react-router-dom";
import Modal from "../../Modal";
import LoadingState from "../../LoadingState.jsx";
import { context } from "../../../context/context.jsx";
import useTasks from "../../../hooks/useTasks.jsx";
import LiveTrackingModal from "./LiveTrackingModal.jsx";
import LocationPicker from "./LocationPicker.jsx";
import {
  FileText,
  UserCheck,
  MapPin,
  Plus,
  X,
  CheckCircle2,
  Clock3,
  ListTodo,
  Loader2,
  Search,
  AlertCircle,
  ExternalLink,
  CalendarClock,
  PlayCircle,
  XCircle,
  Users,
  BadgeCheck,
  Eye,
  ArrowRight,
  Radio,
} from "lucide-react";
import PlanBanner from "../../PlanBanner.jsx";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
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
  Segmented,
  SoftBox,
  InitialsAvatar,
  ChartCard,
  NoData,
  LegendDot,
  EmptyPanel,
  chartTooltip,
  axisTick,
} from "../../DashboardKit.jsx";

/* ------------------------------------------------------------------ */
/* Constants and helpers                                                */
/* ------------------------------------------------------------------ */

const emptyForm = {
  title: "",
  description: "",
  assignedWorker: [],
  dueDate: "",
  siteLocation: {
    name: "",
    latitude: "",
    longitude: "",
    radiusInMeters: 100,
  },
};

const STATUS = {
  pending: { label: "Pending", tone: "amber" },
  "in-progress": { label: "In progress", tone: "blue" },
  completed: { label: "Completed", tone: "sage" },
  approved: { label: "Approved", tone: "sage" },
  rejected: { label: "Rejected", tone: "rose" },
  overdue: { label: "Expired", tone: "rose" },
};

const FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "in-progress", label: "In progress" },
  { key: "completed", label: "Completed" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "overdue", label: "Expired" },
];

const RANGE_OPTIONS = [
  { id: 7, label: "7D" },
  { id: 14, label: "14D" },
  { id: 30, label: "30D" },
];

const PIN_POSITIONS = [
  { left: "46%", top: "38%", bg: "var(--color-sage)" },
  { left: "61%", top: "55%", bg: "var(--pv-dashboard-chart-blue)" },
  { left: "32%", top: "60%", bg: "var(--color-amber)" },
  { left: "55%", top: "24%", bg: "var(--pv-dashboard-chart-violet)" },
];

const inputClass = inputSoft;

const labelClass = "mb-1.5 block text-[11px] font-medium text-ink3";

const getId = (user) => user?._id || user?.id;

const hasCoordinates = (loc) =>
  [loc?.latitude, loc?.longitude].every(
    (v) => v !== "" && v != null && Number.isFinite(Number(v))
  );

// datetime-local me timezone nahi hota. Yahan browser ke local time (PKT) ko
// ISO UTC me bhejte hain taake UTC server par bhi wahi waqt store ho.
const toDueDateISO = (value) => {
  if (!value) return value;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
};

const isManager = (user) => user?.role?.toLowerCase() === "manager";

// Approved leave par maujood worker ko assign nahi kiya ja sakta.
const isOnLeave = (user) => Boolean(user?.onLeaveNow);

const normalizeStatus = (status) =>
  String(status || "pending").toLowerCase().replace(/_/g, "-");

const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "Not specified";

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

const dayKey = (date) =>
  `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */

function Home() {
  const [selectedTask, setSelectedTask] = useState(null);
  const [liveTask, setLiveTask] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [workerSearch, setWorkerSearch] = useState("");
  const [formError, setFormError] = useState("");
  const [addLocation, setAddLocation] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [statusFilter, setStatusFilter] = useState("all");
  const [taskSearch, setTaskSearch] = useState("");
  const [chartRange, setChartRange] = useState(14);

  const [taskImages, setTaskImages] = useState([]);

  const imageInputRef = useRef(null);

  const openImagePicker = () => {
    imageInputRef.current?.click();
  };

  const onImagesSelected = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // sirf images
    const onlyImages = files.filter((f) => f.type.startsWith("image/"));
    setTaskImages((prev) => [...prev, ...onlyImages]);

    // same file dubara select ho sake
    e.target.value = "";
  };

  const removeTaskImage = (index) => {
    setTaskImages((prev) => prev.filter((_, i) => i !== index));
  };

  const {
    user,
    myWorkers = [],
    allTasks = [],
    isCreateTaskModalOpen,
    setIsCreateTaskModalOpen,
    isLoading,
  } = useContext(context);

  const { handleCreateTask } = useTasks();

  const counts = useMemo(() => {
    const c = {
      all: allTasks.length,
      pending: 0,
      "in-progress": 0,
      completed: 0,
      approved: 0,
      rejected: 0,
      overdue: 0,
    };

    allTasks.forEach((t) => {
      const key = normalizeStatus(t.status);
      if (c[key] !== undefined) c[key] += 1;
    });

    return c;
  }, [allTasks]);

  const percentOfTotal = (n) =>
    counts.all
      ? `${Math.round(((n || 0) / counts.all) * 100)}% of all tasks`
      : "No tasks yet";

  const visibleTasks = useMemo(() => {
    const text = taskSearch.trim().toLowerCase();
    return allTasks.filter((t) => {
      const matchStatus =
        statusFilter === "all" || normalizeStatus(t.status) === statusFilter;
      const matchText =
        !text ||
        `${t.title || ""} ${t.siteLocation?.name || ""}`
          .toLowerCase()
          .includes(text);
      return matchStatus && matchText;
    });
  }, [allTasks, statusFilter, taskSearch]);

  /* ---------------- Chart data (real tasks) ---------------- */

  const activityData = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const days = Array.from({ length: chartRange }, (_, index) => {
      const day = new Date(today);
      day.setDate(today.getDate() - (chartRange - 1 - index));
      return day;
    });

    const created = {};
    const due = {};

    allTasks.forEach((task) => {
      if (task.createdAt) {
        const d = new Date(task.createdAt);
        if (!Number.isNaN(d.getTime())) {
          const k = dayKey(d);
          created[k] = (created[k] || 0) + 1;
        }
      }
      if (task.dueDate) {
        const d = new Date(task.dueDate);
        if (!Number.isNaN(d.getTime())) {
          const k = dayKey(d);
          due[k] = (due[k] || 0) + 1;
        }
      }
    });

    return days.map((day) => ({
      label: day.toLocaleDateString("en-US", {
        day: "2-digit",
        month: "short",
      }),
      created: created[dayKey(day)] || 0,
      due: due[dayKey(day)] || 0,
    }));
  }, [allTasks, chartRange]);

  const teamPreview = useMemo(
    () => (Array.isArray(myWorkers) ? myWorkers.slice(0, 4) : []),
    [myWorkers]
  );

  const resetForm = () => {
    setFormData(emptyForm);
    setWorkerSearch("");
    setFormError("");
    setAddLocation(true);
    setTaskImages([]);
  };

  const closeCreateModal = () => {
    resetForm();
    setIsCreateTaskModalOpen(false);
  };

  const updateLocation = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      siteLocation: { ...prev.siteLocation, [field]: value },
    }));
  };

  const deferredSearch = useDeferredValue(workerSearch);

  const filteredUsers = useMemo(() => {
    const text = deferredSearch.toLowerCase();
    return myWorkers.filter((u) =>
      `${u.name} ${u.role || ""}`.toLowerCase().includes(text)
    );
  }, [myWorkers, deferredSearch]);

  const selectedSet = useMemo(
    () => new Set(formData.assignedWorker),
    [formData.assignedWorker]
  );

  const toggleWorker = useCallback(
    (id) => {
      const target = myWorkers.find((u) => getId(u) === id);
      if (isManager(target) || isOnLeave(target)) return;

      setFormError("");
      setFormData((prev) => {
        const set = new Set(prev.assignedWorker);
        set.has(id) ? set.delete(id) : set.add(id);
        return { ...prev, assignedWorker: [...set] };
      });
    },
    [myWorkers]
  );

  const selectableUsers = filteredUsers.filter(
    (u) => !isManager(u) && !isOnLeave(u)
  );

  const allSelected =
    selectableUsers.length > 0 &&
    selectableUsers.every((u) => selectedSet.has(getId(u)));

  const toggleSelectAll = () => {
    const ids = selectableUsers.map(getId);
    setFormData((prev) => ({
      ...prev,
      assignedWorker: allSelected
        ? prev.assignedWorker.filter((id) => !ids.includes(id))
        : [...new Set([...prev.assignedWorker, ...ids])],
    }));
  };

  const clearSelection = () =>
    setFormData((prev) => ({ ...prev, assignedWorker: [] }));

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.assignedWorker.length === 0) {
      setFormError("Select at least one worker to assign this task.");
      return;
    }

    if (
      formData.assignedWorker.some((id) =>
        isOnLeave(myWorkers.find((u) => getId(u) === id))
      )
    ) {
      setFormError(
        "A selected worker is on leave. Remove them before assigning this task."
      );
      return;
    }

    if (addLocation && !hasCoordinates(formData.siteLocation)) {
      setFormError("Pick the site on the map, or turn off the site location.");
      return;
    }

    setFormError("");
    setIsSubmitting(true);

    // Server UTC par chalta hai — local datetime ko timezone ke saath bhejo.
    const dueDateISO = toDueDateISO(formData.dueDate);

    try {
      // images hain to FormData, warna normal object
      if (taskImages.length > 0) {
        const data = new FormData();

        data.append("title", formData.title);
        data.append("description", formData.description || "");
        data.append("dueDate", dueDateISO);

        formData.assignedWorker.forEach((id) => {
          data.append("assignedWorker", id);
        });

        if (addLocation) {
          data.append("siteLocation[name]", formData.siteLocation.name || "");
          data.append(
            "siteLocation[latitude]",
            String(formData.siteLocation.latitude ?? "")
          );
          data.append(
            "siteLocation[longitude]",
            String(formData.siteLocation.longitude ?? "")
          );
          data.append(
            "siteLocation[radiusInMeters]",
            String(formData.siteLocation.radiusInMeters ?? 100)
          );
        }

        taskImages.forEach((file) => {
          data.append("images", file);
        });

        await handleCreateTask(data);
      } else {
        const taskWithDueDate = { ...formData, dueDate: dueDateISO };
        const taskWithoutLocation = { ...taskWithDueDate };
        delete taskWithoutLocation.siteLocation;
        const payload = addLocation ? taskWithDueDate : taskWithoutLocation;
        await handleCreateTask(payload);
      }

      closeCreateModal();
    } catch (error) {
      console.error("Create task error:", error);
      setFormError(
        "Could not create the task. Check your details and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const getWorkers = (task) => {
    const list = Array.isArray(task.assignedWorker)
      ? task.assignedWorker
      : task.assignedWorker
        ? [task.assignedWorker]
        : [];

    return list.map((w) =>
      typeof w === "object"
        ? w
        : myWorkers.find((u) => getId(u) === w) || { name: "Unknown" }
    );
  };

  const selectedKey = normalizeStatus(selectedTask?.status);
  const selectedStatus = STATUS[selectedKey] || STATUS.pending;
  const selectedLoc = selectedTask?.siteLocation;
  const hasCoords = hasCoordinates(selectedLoc);

  const filtersWithCounts = useMemo(
    () =>
      FILTERS.map((f) => ({
        ...f,
        count: f.key === "all" ? counts.all : counts[f.key] || 0,
      })),
    [counts]
  );

  if (isLoading) {
    return (
      <LoadingState
        message="Loading workspace"
        subtext="Syncing your field operations"
      />
    );
  }

  return (
    <>
      <div className="min-h-full text-ink">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-4 p-4 sm:px-6 sm:py-[22px] lg:px-7">
          {/* ================= GREETING HEAD ================= */}
          <PageHead
            title={`${greetingWord()}, ${displayName(user)}`}
            sub="Here's what your field team is doing today."
          >
            <span className={chipGhost}>
              <Users className="h-3.5 w-3.5 text-ink3" strokeWidth={1.7} />
              {myWorkers.length} worker{myWorkers.length === 1 ? "" : "s"}
            </span>
            <button
              type="button"
              onClick={() => setIsCreateTaskModalOpen(true)}
              className={btnPrimary}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
              Assign task
            </button>
          </PageHead>

          <PlanBanner />

          {/* ================= STAT STRIP ================= */}
          <StatStrip columns={6}>
            <StatTile
              icon={ListTodo}
              tone="slate"
              label="Total tasks"
              value={counts.all}
              hint={`${counts.completed} completed`}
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
            <StatTile
              icon={BadgeCheck}
              tone="sage"
              label="Approved"
              value={counts.approved}
              hint={percentOfTotal(counts.approved)}
            />
            <StatTile
              icon={XCircle}
              tone="rose"
              label="Rejected"
              value={counts.rejected}
              hint={percentOfTotal(counts.rejected)}
            />
          </StatStrip>

          {/* ================= CHART + TEAM ================= */}
          <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1.62fr_1fr]">
            <ChartCard
              title="Task activity"
              sub={`Tasks created and due, last ${chartRange} days`}
              right={
                <Segmented
                  label="Chart range"
                  options={RANGE_OPTIONS}
                  value={chartRange}
                  onChange={setChartRange}
                />
              }
              bodyClass="px-[10px] pb-3 pt-0 sm:pl-[6px] sm:pr-3"
            >
              <div className="flex items-center gap-3.5 px-2 pb-1 pt-0.5 sm:px-3">
                <LegendDot color="var(--pv-dashboard-chart-sage)">Created</LegendDot>
                <LegendDot color="var(--pv-dashboard-chart-blue)">Due</LegendDot>
              </div>

              {allTasks.length === 0 ? (
                <NoData
                  label="Task activity shows up as soon as you create tasks"
                  className="h-[198px]"
                />
              ) : (
                <div
                  className="h-[198px]"
                  role="img"
                  aria-label={`Tasks created and due per day, last ${chartRange} days`}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={activityData}
                      margin={{ top: 8, right: 10, left: -18, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="mgrCreatedFill"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="var(--pv-dashboard-chart-area)"
                            stopOpacity={0.2}
                          />
                          <stop
                            offset="100%"
                            stopColor="var(--pv-dashboard-chart-area)"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="var(--pv-dashboard-chart-grid)" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={axisTick}
                        axisLine={false}
                        tickLine={false}
                        minTickGap={26}
                      />
                      <YAxis
                        tick={axisTick}
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip {...chartTooltip} />
                      <Area
                        type="monotone"
                        dataKey="created"
                        name="Created"
                        stroke="var(--pv-dashboard-chart-sage)"
                        strokeWidth={2}
                        fill="url(#mgrCreatedFill)"
                        dot={false}
                        activeDot={{ r: 3.5, strokeWidth: 2, stroke: "var(--color-card)" }}
                      />
                      <Line
                        type="monotone"
                        dataKey="due"
                        name="Due"
                        stroke="var(--pv-dashboard-chart-blue)"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 3.5, strokeWidth: 2, stroke: "var(--color-card)" }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartCard>

            {/* ---------- Your team ---------- */}
            <Card className="flex min-w-0 flex-col">
              <CardTitle
                title="Your team"
                sub={`${myWorkers.length} worker${myWorkers.length === 1 ? "" : "s"} on your team`}
                right={
                  <NavLink
                    to="/manager/available-workers"
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold text-accent transition hover:text-accentdeep ${focusRing} rounded`}
                  >
                    View all
                    <ArrowRight className="h-3 w-3" strokeWidth={2} />
                  </NavLink>
                }
              />

              <div className="px-[18px] pt-1">
                <div className="fp-soft-grid relative h-[112px] overflow-hidden rounded-[10px] border border-linesoft">
                  <div className="absolute left-1/2 top-1/2 h-[108px] w-[108px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-dashed border-[var(--pv-dashboard-radar-ring)] bg-[var(--pv-dashboard-radar-fill)]">
                    <div className="absolute inset-[22px] rounded-full border border-[var(--pv-dashboard-radar-ring-soft)]" />
                  </div>

                  {teamPreview.map((worker, index) => {
                    const pos = PIN_POSITIONS[index % PIN_POSITIONS.length];
                    return (
                      <span
                        key={getId(worker) || index}
                        aria-hidden="true"
                        className="absolute h-[16px] w-[16px] -rotate-45 rounded-[50%_50%_50%_0] border-2 border-card shadow-[0_1px_3px_var(--pv-shadow-marker)]"
                        style={{
                          left: pos.left,
                          top: pos.top,
                          background: pos.bg,
                        }}
                      >
                        <span className="absolute inset-[3px] rounded-full bg-card" />
                      </span>
                    );
                  })}

                  <span className="absolute bottom-2 left-2.5 rounded-full border border-line bg-card/90 px-2 py-0.5 text-[9.5px] font-medium text-ink3">
                    {myWorkers.length} on team
                  </span>
                </div>
              </div>

              {teamPreview.length === 0 ? (
                <div className="flex flex-1 flex-col items-start px-[18px] pb-5 pt-4">
                  <p className="text-[11.5px] leading-relaxed text-ink3">
                    No workers on your team yet. Invite or add workers to start
                    assigning field tasks.
                  </p>
                  <NavLink
                    to="/manager/available-workers"
                    className={`mt-3 ${btnGhost} h-8 px-3 text-[11px]`}
                  >
                    Find workers
                  </NavLink>
                </div>
              ) : (
                <ul className="flex flex-col px-[18px] pb-3 pt-1">
                  {teamPreview.map((worker, index) => {
                    const id = getId(worker) || index;
                    const role = String(worker.role || "worker").toLowerCase();
                    const onLeave = isOnLeave(worker);
                    return (
                      <li
                        key={id}
                        className={`flex items-center gap-2.5 border-t border-linesoft py-2 first:border-t-0 ${
                          onLeave ? "opacity-80" : ""
                        }`}
                      >
                        <InitialsAvatar
                          name={worker.name}
                          src={worker.avatar || worker.profilePic}
                          fallback="W"
                          className="h-[26px] w-[26px] text-[9.5px]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11.5px] font-semibold leading-[1.25] text-ink">
                            {worker.name || "Unnamed worker"}
                          </p>
                          <p className="truncate text-[10px] text-ink3">
                            {worker.email || "Field worker"}
                          </p>
                        </div>
                        {onLeave ? (
                          <Pill tone="amber" dot>
                            On Leave
                          </Pill>
                        ) : (
                          <Pill tone={role === "manager" ? "blue" : "sage"}>
                            {role.charAt(0).toUpperCase() + role.slice(1)}
                          </Pill>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </section>

          {/* ================= ALL TASKS TABLE ================= */}
          <Card className="overflow-hidden">
            <div className="flex flex-col gap-3 px-[18px] pb-3 pt-4 xl:flex-row xl:items-start xl:justify-between">
              <div className="min-w-0">
                <h2 className="font-display text-[13.5px] font-semibold leading-snug text-ink">
                  All tasks
                </h2>
                <p className="mt-0.5 text-[11px] text-ink3">
                  Showing {visibleTasks.length} of {counts.all} task
                  {counts.all !== 1 ? "s" : ""}
                </p>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="relative w-full sm:w-[210px]">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink3"
                    strokeWidth={1.7}
                  />
                  <input
                    type="search"
                    value={taskSearch}
                    onChange={(e) => setTaskSearch(e.target.value)}
                    placeholder="Search by title or site"
                    aria-label="Search tasks"
                    className={`${inputClass} pl-8`}
                  />
                </div>

                <div
                  role="tablist"
                  aria-label="Filter by status"
                  className="flex max-w-full gap-0.5 self-start overflow-x-auto rounded-lg bg-[var(--pv-dashboard-segment-bg)] p-0.5"
                >
                  {filtersWithCounts.map((f) => {
                    const active = statusFilter === f.key;
                    return (
                      <button
                        key={f.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setStatusFilter(f.key)}
                        className={`shrink-0 rounded-md px-2.5 py-1.5 text-[10.5px] transition ${focusRing} ${
                          active
                            ? "bg-card font-semibold text-ink2 shadow-[0_1px_2px_var(--pv-shadow-control)]"
                            : "font-medium text-ink3 hover:text-ink2"
                        }`}
                      >
                        {f.label}
                        <span className="ml-1 tabular-nums opacity-70">
                          {f.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {allTasks.length === 0 ? (
              <div className="p-4 pt-1">
                <EmptyPanel
                  icon={ListTodo}
                  title="No tasks yet"
                  text="Create your first field task to assign workers to a site and start tracking their check-ins."
                  actionLabel="Create first task"
                  onAction={() => setIsCreateTaskModalOpen(true)}
                />
              </div>
            ) : visibleTasks.length === 0 ? (
              <div className="p-4 pt-1">
                <EmptyPanel
                  icon={Search}
                  title="No matching tasks"
                  text="Try a different search term or choose another status filter."
                  actionLabel="Clear filters"
                  onAction={() => {
                    setTaskSearch("");
                    setStatusFilter("all");
                  }}
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="fp-table min-w-[780px]">
                  <thead>
                    <tr>
                      <th className="fp-th">Task</th>
                      <th className="fp-th">Workers</th>
                      <th className="fp-th">Site</th>
                      <th className="fp-th">Due</th>
                      <th className="fp-th">Status</th>
                      <th className="fp-th">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleTasks.map((task) => {
                      const workers = getWorkers(task);
                      const key = normalizeStatus(task.status);
                      const meta = STATUS[key] || STATUS.pending;
                      const canLive =
                        key === "in-progress" &&
                        hasCoordinates(task.siteLocation);

                      return (
                        <tr
                          key={task._id || task.id}
                          className="transition-colors hover:bg-card2/60"
                        >
                          <td className="fp-td">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] bg-[var(--pv-dashboard-chart-grid)]">
                                <FileText
                                  className="h-[13px] w-[13px] text-[var(--pv-dashboard-icon-muted)]"
                                  strokeWidth={1.6}
                                />
                              </span>
                              <div className="min-w-0">
                                <p
                                  title={task.title}
                                  className="max-w-[220px] truncate text-[11.5px] font-semibold leading-[1.25] text-ink"
                                >
                                  {task.title || "Untitled task"}
                                </p>
                                <p className="max-w-[220px] truncate text-[10px] text-ink3">
                                  {task.description || `#${String(task._id || "").slice(-6)}`}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="fp-td">
                            {workers.length === 0 ? (
                              <span className="text-[11px] text-ink3">
                                Unassigned
                              </span>
                            ) : (
                              <div className="flex items-center gap-2">
                                <div className="flex -space-x-1.5">
                                  {workers.slice(0, 2).map((w, i) => (
                                    <InitialsAvatar
                                      key={getId(w) || i}
                                      name={w.name}
                                      src={w.avatar || w.profilePic}
                                      fallback="W"
                                      title={w.name}
                                      className="h-[22px] w-[22px] text-[8.5px] ring-2 ring-card"
                                    />
                                  ))}
                                </div>
                                <span
                                  title={workers.map((w) => w.name).join(", ")}
                                  className="max-w-[140px] truncate text-[11px] text-ink2"
                                >
                                  {workers
                                    .slice(0, 2)
                                    .map((w) => String(w.name || "Worker").split(" ")[0])
                                    .join(", ")}
                                  {workers.length > 2
                                    ? ` +${workers.length - 2}`
                                    : ""}
                                </span>
                              </div>
                            )}
                          </td>

                          <td className="fp-td">
                            <span
                              title={task.siteLocation?.name || ""}
                              className="block max-w-[150px] truncate"
                            >
                              {task.siteLocation?.name || "—"}
                            </span>
                          </td>

                          <td className="fp-td">
                            <span className="whitespace-nowrap tabular-nums">
                              {formatDueShort(task.dueDate)}
                            </span>
                          </td>

                          <td className="fp-td">
                            <Pill tone={meta.tone} dot>
                              {meta.label}
                            </Pill>
                          </td>

                          <td className="fp-td">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedTask(task)}
                                className={`inline-flex h-[26px] items-center gap-1 rounded-[7px] border border-line bg-transparent px-2.5 text-[10.5px] font-semibold text-ink2 transition hover:bg-card2 hover:text-ink ${focusRing}`}
                              >
                                <Eye className="h-[11px] w-[11px]" strokeWidth={2} />
                                View
                              </button>
                              {canLive && (
                                <button
                                  type="button"
                                  onClick={() => setLiveTask(task)}
                                  className={`inline-flex h-[26px] items-center gap-1 rounded-[7px] border border-[var(--pv-dashboard-button-soft-border)] bg-[var(--pv-dashboard-button-soft)] px-2.5 text-[10.5px] font-semibold text-[var(--pv-dashboard-button-text-alt)] transition hover:bg-accentdeep ${focusRing}`}
                                >
                                  <Radio className="h-[11px] w-[11px]" strokeWidth={2.2} />
                                  Live
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* ================= LIVE TRACKING MODAL ================= */}
      <LiveTrackingModal
        isOpen={Boolean(liveTask)}
        task={liveTask}
        onClose={() => setLiveTask(null)}
      />

      {/* ================= CREATE TASK MODAL ================= */}
      <Modal
        isOpen={isCreateTaskModalOpen}
        onClose={closeCreateModal}
        title="Create task"
        subtitle="Describe the work, choose who does it and where."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Panel>
            <SectionTitle
              icon={FileText}
              title="Task information"
              subtitle="What needs to be done"
            />

            <div className="mb-3">
              <label htmlFor="task-title" className={labelClass}>
                Task title
              </label>
              <input
                id="task-title"
                type="text"
                required
                value={formData.title}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="e.g. Inspect generator at Site B"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="task-desc" className={labelClass}>
                Description <span className="text-ink3">(optional)</span>
              </label>
              <textarea
                id="task-desc"
                rows={3}
                value={formData.description}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="Add instructions, safety notes or what proof is needed."
                className={`${inputClass} h-auto resize-none py-2.5 leading-relaxed`}
              />
            </div>
          </Panel>

          <Panel>
            <SectionTitle
              icon={UserCheck}
              title="Assignment"
              subtitle="Pick the workers and set a deadline"
            />

            <div className="mb-4">
              <label htmlFor="task-due" className={labelClass}>
                Due date and time
              </label>
              <input
                id="task-due"
                type="datetime-local"
                required
                value={formData.dueDate}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, dueDate: e.target.value }))
                }
                className={inputClass}
              />
            </div>

            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className={`${labelClass} mb-0`}>Field workers</span>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-accentsoft px-2 py-0.5 text-[10.5px] font-semibold text-[var(--pv-dashboard-blue-text)]">
                  {formData.assignedWorker.length} selected
                </span>
                {formData.assignedWorker.length > 0 && (
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="text-[11px] text-ink3 transition hover:text-ink"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="relative mb-2">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink3"
                strokeWidth={1.7}
              />
              <input
                type="text"
                value={workerSearch}
                onChange={(e) => setWorkerSearch(e.target.value)}
                placeholder="Search by name or role"
                aria-label="Search workers"
                className={`${inputClass} pl-8`}
              />
            </div>

            <div className="overflow-hidden rounded-[10px] border border-line bg-card">
              <div className="max-h-64 overflow-y-auto [scrollbar-color:var(--pv-dashboard-scrollbar)_transparent] [scrollbar-width:thin]">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 z-10 bg-card2">
                    <tr className="text-left text-[10px] uppercase tracking-[0.06em] text-ink3">
                      <th className="w-10 px-3 py-2">
                        <input
                          type="checkbox"
                          aria-label="Select all workers"
                          checked={allSelected}
                          onChange={toggleSelectAll}
                          className="h-3.5 w-3.5 cursor-pointer accent-[var(--color-accent)]"
                        />
                      </th>
                      <th className="px-3 py-2 font-semibold">Worker</th>
                      <th className="px-3 py-2 font-semibold">Role</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredUsers.length === 0 && (
                      <tr>
                        <td
                          colSpan={3}
                          className="px-3 py-8 text-center text-[11.5px] text-ink3"
                        >
                          No workers match your search.
                        </td>
                      </tr>
                    )}

                    {filteredUsers.map((worker) => (
                      <WorkerRow
                        key={getId(worker)}
                        user={worker}
                        checked={selectedSet.has(getId(worker))}
                        onToggle={toggleWorker}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Panel>

          <Panel>
            <SectionTitle
              icon={MapPin}
              title="Site location and geofence"
              subtitle={
                addLocation
                  ? "Workers can only check in inside this area"
                  : "No location will be saved for this task"
              }
              className={addLocation ? "mb-4" : ""}
              action={
                <Toggle
                  checked={addLocation}
                  onChange={setAddLocation}
                  label="Add a site location"
                />
              }
            />

            {addLocation && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="site-name" className={labelClass}>
                    Site or venue name
                  </label>
                  <input
                    id="site-name"
                    type="text"
                    required
                    value={formData.siteLocation.name}
                    onChange={(e) => updateLocation("name", e.target.value)}
                    placeholder="e.g. Zaitoon Ashraf IT Park"
                    className={inputClass}
                  />
                </div>

                <LocationPicker
                  siteLocation={formData.siteLocation}
                  setFormData={setFormData}
                />

                <div>
                  <label htmlFor="site-radius" className={labelClass}>
                    Allowed check-in radius
                  </label>
                  <select
                    id="site-radius"
                    value={formData.siteLocation.radiusInMeters}
                    onChange={(e) =>
                      updateLocation("radiusInMeters", Number(e.target.value))
                    }
                    className={`${inputClass} cursor-pointer`}
                  >
                    <option value={50}>50 m, very small area</option>
                    <option value={100}>100 m, single building</option>
                    <option value={250}>250 m, small campus or ground</option>
                    <option value={500}>
                      500 m, recommended for large sites
                    </option>
                    <option value={1000}>1 km, wide area</option>
                  </select>
                </div>
              </div>
            )}
          </Panel>

          {/* ---- Add images ---- */}
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={onImagesSelected}
          />

          <button
            type="button"
            onClick={openImagePicker}
            className={`flex h-10 w-full items-center justify-center gap-2 rounded-[10px] border border-dashed border-[var(--pv-dashboard-dashed-border)] bg-card2/60 text-xs font-medium text-ink2 transition hover:border-[var(--pv-dashboard-dashed-border-hover)] hover:bg-accentsoft/40 hover:text-accent ${focusRing}`}
          >
            <Plus className="h-4 w-4" strokeWidth={1.8} />
            Add images
            {taskImages.length > 0 && (
              <span className="rounded-full bg-accentsoft px-2 py-0.5 text-[10.5px] font-semibold text-[var(--pv-dashboard-blue-text)]">
                {taskImages.length}
              </span>
            )}
          </button>

          {taskImages.length > 0 && (
            <ul className="space-y-1 rounded-[10px] border border-line bg-card2/60 p-2">
              {taskImages.map((file, index) => (
                <li
                  key={`${file.name}-${index}`}
                  className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-[11.5px] text-ink2"
                >
                  <span className="truncate">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => removeTaskImage(index)}
                    className="shrink-0 rounded-md p-1 text-ink3 transition hover:bg-rosebg hover:text-[var(--pv-dashboard-rose-text)]"
                    aria-label="Remove image"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[10px] border border-[var(--pv-dashboard-rose-border)] bg-rosebg px-3 py-2.5 text-[11.5px] text-[var(--pv-dashboard-rose-deep-alt)]"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
              <span>{formError}</span>
            </div>
          )}

          <div className="flex gap-2 border-t border-linesoft pt-4">
            <button
              type="button"
              onClick={closeCreateModal}
              disabled={isSubmitting}
              className={`${btnGhost} h-10 flex-1`}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`${btnPrimary} h-10 flex-1`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" strokeWidth={2.2} />
                  Create task
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* ================= TASK DETAILS MODAL ================= */}
      <Modal
        isOpen={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        title="Task details"
        subtitle={`Task ID: ${selectedTask?._id || "N/A"}`}
      >
        {selectedTask && (
          <div className="space-y-4">
            <div>
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-[15px] font-semibold leading-snug text-ink">
                  {selectedTask.title}
                </h3>
                <Pill tone={selectedStatus.tone} dot className="mt-0.5 shrink-0">
                  {selectedStatus.label}
                </Pill>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-ink2">
                {selectedTask.description ||
                  "No description provided for this task."}
              </p>
            </div>

            {/* Task images */}
            {(() => {
              const imgs = Array.isArray(selectedTask.images)
                ? selectedTask.images
                : Array.isArray(selectedTask.taskImages)
                  ? selectedTask.taskImages
                  : Array.isArray(selectedTask.photos)
                    ? selectedTask.photos
                    : [];

              if (imgs.length === 0) return null;

              return (
                <SoftBox className="p-3">
                  <p className="mb-2 text-[10.5px] font-medium text-ink3">
                    Task images ({imgs.length})
                  </p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {imgs.map((img, index) => {
                      const src =
                        typeof img === "string"
                          ? img
                          : img?.url || img?.secure_url || img?.path || "";

                      if (!src) return null;

                      return (
                        <a
                          key={src + index}
                          href={src}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group relative aspect-square overflow-hidden rounded-lg border border-line bg-card"
                        >
                          <img
                            src={src}
                            alt={`Task image ${index + 1}`}
                            className="h-full w-full object-cover transition group-hover:opacity-90"
                            loading="lazy"
                          />
                        </a>
                      );
                    })}
                  </div>
                </SoftBox>
              );
            })()}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InfoBox title="Assigned workers">
                {getWorkers(selectedTask).length === 0 ? (
                  <p className="text-[11.5px] font-medium text-ink">
                    Unassigned
                  </p>
                ) : (
                  <div className="mt-1 max-h-32 space-y-1.5 overflow-y-auto [scrollbar-color:var(--pv-dashboard-scrollbar)_transparent] [scrollbar-width:thin]">
                    {getWorkers(selectedTask).map((w, i) => (
                      <div
                        key={getId(w) || i}
                        className="flex items-center gap-2"
                      >
                        <InitialsAvatar
                          name={w.name}
                          src={w.avatar || w.profilePic}
                          fallback="W"
                          className="h-6 w-6 text-[9px]"
                        />
                        <span className="truncate text-[11.5px] text-ink">
                          {w.name}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </InfoBox>

              <InfoBox title="Due date">
                <div className="flex items-center gap-2">
                  <CalendarClock
                    className="h-3.5 w-3.5 shrink-0 text-ink3"
                    strokeWidth={1.7}
                  />
                  <p className="text-[11.5px] font-medium text-ink">
                    {formatDateTime(selectedTask.dueDate)}
                  </p>
                </div>
              </InfoBox>
            </div>

            <SoftBox className="p-4">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-accent" strokeWidth={1.8} />
                  <span className="text-[11.5px] font-semibold text-ink">
                    Site location
                  </span>
                </div>

                {hasCoords && (
                  <a
                    href={`https://www.google.com/maps?q=${selectedLoc.latitude},${selectedLoc.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent transition hover:text-accentdeep"
                  >
                    Open in Maps
                    <ExternalLink className="h-3 w-3" strokeWidth={1.8} />
                  </a>
                )}
              </div>

              <p className="text-xs text-ink2">
                {hasCoords
                  ? selectedLoc?.name || "Site location"
                  : "No site location was set for this task."}
              </p>

              {hasCoords && (
                <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-linesoft pt-3">
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.06em] text-ink3">
                      Latitude
                    </dt>
                    <dd className="mt-0.5 font-mono text-[11px] text-ink2">
                      {selectedLoc?.latitude || "N/A"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.06em] text-ink3">
                      Longitude
                    </dt>
                    <dd className="mt-0.5 font-mono text-[11px] text-ink2">
                      {selectedLoc?.longitude || "N/A"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.06em] text-ink3">
                      Check-in radius
                    </dt>
                    <dd className="mt-0.5 text-[11px] text-ink2">
                      {selectedLoc?.radiusInMeters || 100} m
                    </dd>
                  </div>
                </dl>
              )}
            </SoftBox>

            {["in-progress", "in_progress"].includes(
              normalizeStatus(selectedTask.status)
            ) &&
              hasCoords && (
                <button
                  type="button"
                  onClick={() => {
                    const taskForLive = selectedTask;
                    setSelectedTask(null);
                    setLiveTask(taskForLive);
                  }}
                  className={`flex h-10 w-full items-center justify-center gap-2 rounded-[9px] border border-[var(--pv-dashboard-sage-border)] bg-sagebg text-xs font-semibold text-[var(--pv-dashboard-sage-text)] transition hover:bg-[var(--pv-dashboard-sage-border-hover)] ${focusRing}`}
                >
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sage opacity-60" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-sage" />
                  </span>
                  See live location
                </button>
              )}

            <button
              type="button"
              onClick={() => setSelectedTask(null)}
              className={`${btnGhost} h-10 w-full`}
            >
              Close
            </button>
          </div>
        )}
      </Modal>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Small reusable components                                            */
/* ------------------------------------------------------------------ */

const WorkerRow = memo(function WorkerRow({ user, checked, onToggle }) {
  const id = getId(user);
  const onLeave = isOnLeave(user);
  const disabled = isManager(user) || onLeave;

  return (
    <tr
      onClick={() => !disabled && onToggle(id)}
      className={`border-t border-linesoft transition-colors ${
        disabled
          ? "cursor-not-allowed opacity-50"
          : checked
            ? "cursor-pointer bg-accentsoft/50"
            : "cursor-pointer hover:bg-card2"
      }`}
    >
      <td className="w-10 px-3 py-2">
        <input
          type="checkbox"
          aria-label={`Select ${user.name}`}
          checked={checked}
          disabled={disabled}
          onChange={() => onToggle(id)}
          onClick={(e) => e.stopPropagation()}
          className="h-3.5 w-3.5 cursor-pointer accent-[var(--color-accent)] disabled:cursor-not-allowed"
        />
      </td>

      <td className="px-3 py-2">
        <div className="flex items-center gap-2.5">
          <InitialsAvatar
            name={user.name}
            src={user.avatar || user.profilePic}
            fallback="W"
            className="h-7 w-7 text-[9.5px]"
          />
          <div className="min-w-0">
            <p className="truncate text-[11.5px] font-medium text-ink">
              {user.name}
            </p>
            {user.email && (
              <p className="truncate text-[10px] text-ink3">{user.email}</p>
            )}
          </div>
        </div>
      </td>

      <td className="px-3 py-2 capitalize text-[11px] text-ink3">
        {user.role || "Worker"}
        {onLeave && (
          <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-amberbg px-2 py-0.5 text-[9.5px] font-semibold normal-case tracking-normal text-[var(--pv-dashboard-amber-text)]">
            On Leave
          </span>
        )}
        {isManager(user) && (
          <span className="block text-[10px] normal-case text-ink3">
            Managers can&apos;t be assigned
          </span>
        )}
      </td>
    </tr>
  );
});

function Panel({ children }) {
  return <SoftBox className="p-4">{children}</SoftBox>;
}

function SectionTitle({
  icon: Icon,
  title,
  subtitle,
  action,
  className = "mb-4",
}) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-accentsoft">
        <Icon className="h-4 w-4 text-[var(--pv-dashboard-accent-icon)]" strokeWidth={1.7} />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-[12.5px] font-semibold text-ink">
          {title}
        </h3>
        <p className="text-[10.5px] text-ink3">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
        checked ? "bg-accent" : "bg-[var(--pv-dashboard-toggle-off)]"
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-card shadow-[0_1px_2px_var(--pv-shadow-marker)] transition-transform ${
          checked ? "translate-x-[22px]" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

function InfoBox({ title, children }) {
  return (
    <SoftBox className="p-3">
      <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.06em] text-ink3">
        {title}
      </p>
      {children}
    </SoftBox>
  );
}

export default Home;
