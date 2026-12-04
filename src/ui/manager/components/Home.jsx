import {
  useContext,
  useState,
  useMemo,
  useCallback,
  useRef,
  useDeferredValue,
  memo,
} from "react";
import Modal from "../../Modal";
import LoadingState from "../../LoadingState.jsx";
import { context } from "../../../context/context.jsx";
import useTasks from "../../../hooks/useTasks.jsx";
import ManagerTaskCard from "./TaskCard.jsx";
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
} from "lucide-react";
import PlanBanner from "../../PlanBanner.jsx";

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
  pending: {
    label: "Pending",
    badge: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  },
  "in-progress": {
    label: "In progress",
    badge: "bg-sky-500/10 text-sky-400 border-sky-500/20",
  },
  completed: {
    label: "Completed",
    badge: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  },
  approved: {
    label: "Approved",
    badge: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  },
  rejected: {
    label: "Rejected",
    badge: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  },
};

const FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "in-progress", label: "In progress" },
  { key: "completed", label: "Completed" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

const inputClass =
  "w-full h-10 px-3 rounded-lg bg-[#0b1220] border border-slate-800 text-sm text-slate-200 placeholder:text-slate-600 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20";

const labelClass = "block text-xs font-medium text-slate-300 mb-1.5";

const getId = (user) => user?._id || user?.id;

const hasCoordinates = (loc) =>
  [loc?.latitude, loc?.longitude].every(
    (v) => v !== "" && v != null && Number.isFinite(Number(v))
  );

const isManager = (user) => user?.role?.toLowerCase() === "manager";

const normalizeStatus = (status) => String(status || "pending").toLowerCase();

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

  const toggleWorker = useCallback((id) => {
    setFormError("");
    setFormData((prev) => {
      const set = new Set(prev.assignedWorker);
      set.has(id) ? set.delete(id) : set.add(id);
      return { ...prev, assignedWorker: [...set] };
    });
  }, []);

  const selectableUsers = filteredUsers.filter((u) => !isManager(u));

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

    if (addLocation && !hasCoordinates(formData.siteLocation)) {
      setFormError("Pick the site on the map, or turn off the site location.");
      return;
    }

    setFormError("");
    setIsSubmitting(true);

    try {
      // images hain to FormData, warna normal object
      if (taskImages.length > 0) {
        const data = new FormData();

        data.append("title", formData.title);
        data.append("description", formData.description || "");
        data.append("dueDate", formData.dueDate);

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
        const taskWithoutLocation = { ...formData };
        delete taskWithoutLocation.siteLocation;
        const payload = addLocation ? formData : taskWithoutLocation;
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

  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const statusKey = normalizeStatus(selectedTask?.status);
  const selectedStatus = STATUS[statusKey] || STATUS.pending;
  const selectedLoc = selectedTask?.siteLocation;
  const hasCoords = hasCoordinates(selectedLoc);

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
      <div className="min-h-full text-slate-100">
        <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-500">{today}</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Field operations
              </h1>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-400">
                Create tasks, assign workers and track work at each site.
              </p>
            </div>

            <div className="flex w-full items-center gap-3 sm:w-auto sm:shrink-0">
              <button
                type="button"
                onClick={() => setIsCreateTaskModalOpen(true)}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 text-sm font-semibold text-white shadow-lg shadow-sky-950/20 transition-all duration-200 hover:bg-sky-500 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0f17] sm:flex-none"
              >
                <Plus className="h-4 w-4" />
                Create task
              </button>
            </div>
          </header>

          <PlanBanner />

          <section
            aria-label="Task summary"
            className="mb-8 grid grid-cols-3 gap-3 sm:gap-4 lg:grid-cols-6"
          >
            <StatCard
              label="Total tasks"
              value={counts.all}
              hint={`${counts.completed} completed`}
              icon={ListTodo}
              tone="slate"
            />
            <StatCard
              label="Pending"
              value={counts.pending}
              hint={percentOfTotal(counts.pending)}
              icon={Clock3}
              tone="amber"
            />
            <StatCard
              label="In progress"
              value={counts["in-progress"]}
              hint={percentOfTotal(counts["in-progress"])}
              icon={PlayCircle}
              tone="sky"
            />
            <StatCard
              label="Completed"
              value={counts.completed}
              hint={percentOfTotal(counts.completed)}
              icon={CheckCircle2}
              tone="emerald"
            />
            <StatCard
              label="Approved"
              value={counts.approved}
              hint={percentOfTotal(counts.approved)}
              icon={CheckCircle2}
              tone="emerald"
            />
            <StatCard
              label="Rejected"
              value={counts.rejected}
              hint={percentOfTotal(counts.rejected)}
              icon={XCircle}
              tone="rose"
            />
          </section>

          <section aria-label="Tasks">
            <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">All tasks</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Showing {visibleTasks.length} of {counts.all} task
                  {counts.all !== 1 ? "s" : ""}
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="search"
                    value={taskSearch}
                    onChange={(e) => setTaskSearch(e.target.value)}
                    placeholder="Search by title or site"
                    aria-label="Search tasks"
                    className={`${inputClass} pl-9`}
                  />
                </div>

                <div
                  role="tablist"
                  aria-label="Filter by status"
                  className="flex overflow-x-auto rounded-lg border border-slate-800 bg-[#0f1624] p-1"
                >
                  {FILTERS.map((f) => {
                    const active = statusFilter === f.key;
                    return (
                      <button
                        key={f.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setStatusFilter(f.key)}
                        className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${active
                            ? "bg-slate-800 text-white"
                            : "text-slate-400 hover:text-slate-200"
                          }`}
                      >
                        {f.label}
                        <span
                          className={`rounded px-1.5 text-[10px] ${active
                              ? "bg-slate-700 text-slate-200"
                              : "text-slate-500"
                            }`}
                        >
                          {f.key === "all" ? counts.all : counts[f.key] || 0}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {allTasks.length === 0 ? (
              <EmptyState
                icon={ListTodo}
                title="No tasks yet"
                text="Create your first field task to assign workers to a site and start tracking their check-ins."
                actionLabel="Create first task"
                onAction={() => setIsCreateTaskModalOpen(true)}
              />
            ) : visibleTasks.length === 0 ? (
              <EmptyState
                icon={Search}
                title="No matching tasks"
                text="Try a different search term or choose another status filter."
                actionLabel="Clear filters"
                onAction={() => {
                  setTaskSearch("");
                  setStatusFilter("all");
                }}
              />
            ) : (
              <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visibleTasks.map((taskItem) => (
                  <ManagerTaskCard
                    key={taskItem._id || taskItem.id}
                    task={taskItem}
                    onViewDetails={setSelectedTask}
                    onSeeLive={setLiveTask}
                  />
                ))}
              </div>
            )}
          </section>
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
                Description <span className="text-slate-500">(optional)</span>
              </label>
              <textarea
                id="task-desc"
                rows={3}
                value={formData.description}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="Add instructions, safety notes or what proof is needed."
                className={`${inputClass} h-auto resize-none py-2.5`}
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

            <div className="mb-1.5 flex items-center justify-between">
              <span className={`${labelClass} mb-0`}>Field workers</span>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-400">
                  {formData.assignedWorker.length} selected
                </span>
                {formData.assignedWorker.length > 0 && (
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="text-[11px] text-slate-400 transition hover:text-white"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="relative mb-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={workerSearch}
                onChange={(e) => setWorkerSearch(e.target.value)}
                placeholder="Search by name or role"
                aria-label="Search workers"
                className={`${inputClass} pl-9`}
              />
            </div>

            <div className="overflow-hidden rounded-lg border border-slate-800">
              <div className="max-h-64 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 z-10 bg-[#111827]">
                    <tr className="text-left text-[11px] text-slate-400">
                      <th className="w-10 px-3 py-2">
                        <input
                          type="checkbox"
                          aria-label="Select all workers"
                          checked={allSelected}
                          onChange={toggleSelectAll}
                          className="h-4 w-4 cursor-pointer accent-sky-600"
                        />
                      </th>
                      <th className="px-3 py-2 font-medium">Worker</th>
                      <th className="px-3 py-2 font-medium">Role</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredUsers.length === 0 && (
                      <tr>
                        <td
                          colSpan={3}
                          className="px-3 py-8 text-center text-xs text-slate-500"
                        >
                          No workers match your search.
                        </td>
                      </tr>
                    )}

                    {filteredUsers.map((user) => (
                      <WorkerRow
                        key={getId(user)}
                        user={user}
                        checked={selectedSet.has(getId(user))}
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

          {/* ---- Add images (UI only) ---- */}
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
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700 bg-[#0b1220] text-sm font-medium text-slate-300 transition hover:border-sky-500/40 hover:bg-sky-500/5 hover:text-sky-300"
          >
            <Plus className="h-4 w-4" />
            Add images
            {taskImages.length > 0 && (
              <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] text-sky-400">
                {taskImages.length}
              </span>
            )}
          </button>

          {taskImages.length > 0 && (
            <ul className="space-y-1.5 rounded-lg border border-slate-800 bg-[#0b1220] p-2">
              {taskImages.map((file, index) => (
                <li
                  key={`${file.name}-${index}`}
                  className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs text-slate-300"
                >
                  <span className="truncate">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => removeTaskImage(index)}
                    className="shrink-0 text-slate-500 transition hover:text-rose-400"
                    aria-label="Remove image"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs text-red-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="flex gap-2 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={closeCreateModal}
              disabled={isSubmitting}
              className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800 text-sm font-medium text-slate-300 transition hover:bg-slate-700 disabled:opacity-50"
            >
              <X className="h-4 w-4" />
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-sky-600 text-sm font-medium text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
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
                <h3 className="text-lg font-semibold text-white">
                  {selectedTask.title}
                </h3>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium ${selectedStatus.badge}`}
                >
                  {selectedStatus.label}
                </span>
              </div>

              <p className="mt-2 text-sm leading-relaxed text-slate-400">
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
                <div className="rounded-lg border border-slate-800 bg-[#0b1220] p-3">
                  <p className="mb-2 text-xs text-slate-500">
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
                          className="group relative aspect-square overflow-hidden rounded-lg border border-slate-800 bg-[#111827]"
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
                </div>
              );
            })()}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InfoBox title="Assigned workers">
                {getWorkers(selectedTask).length === 0 ? (
                  <p className="text-sm font-medium text-slate-200">
                    Unassigned
                  </p>
                ) : (
                  <div className="mt-1 max-h-32 space-y-2 overflow-y-auto">
                    {getWorkers(selectedTask).map((w, i) => (
                      <div
                        key={getId(w) || i}
                        className="flex items-center gap-2"
                      >
                        <Avatar user={w} size="w-6 h-6" />
                        <span className="truncate text-sm text-slate-200">
                          {w.name}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </InfoBox>

              <InfoBox title="Due date">
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 text-slate-500" />
                  <p className="text-sm font-medium text-slate-200">
                    {formatDateTime(selectedTask.dueDate)}
                  </p>
                </div>
              </InfoBox>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#0b1220] p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-sky-400" />
                  <span className="text-sm font-medium text-slate-200">
                    Site location
                  </span>
                </div>

                {hasCoords && (
                  <a
                    href={`https://www.google.com/maps?q=${selectedLoc.latitude},${selectedLoc.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 transition hover:text-sky-300"
                  >
                    Open in Maps
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <p className="text-sm text-slate-300">
                {hasCoords
                  ? selectedLoc?.name || "Site location"
                  : "No site location was set for this task."}
              </p>

              {hasCoords && (
                <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-slate-800 pt-3">
                  <div>
                    <dt className="text-[11px] text-slate-500">Latitude</dt>
                    <dd className="mt-0.5 text-xs text-slate-300">
                      {selectedLoc?.latitude || "N/A"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-500">Longitude</dt>
                    <dd className="mt-0.5 text-xs text-slate-300">
                      {selectedLoc?.longitude || "N/A"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-500">
                      Check-in radius
                    </dt>
                    <dd className="mt-0.5 text-xs text-slate-300">
                      {selectedLoc?.radiusInMeters || 100} m
                    </dd>
                  </div>
                </dl>
              )}
            </div>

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
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/20"
                >
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  See live
                </button>
              )}

            <button
              type="button"
              onClick={() => setSelectedTask(null)}
              className="h-10 w-full rounded-lg border border-slate-700 bg-slate-800 text-sm font-medium text-slate-300 transition hover:bg-slate-700"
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

function Avatar({ user, size = "w-8 h-8" }) {
  const [failed, setFailed] = useState(false);
  const pic = user?.profilePic || user?.avatar || user?.image || user?.photo;

  if (pic && !failed) {
    return (
      <img
        src={pic}
        alt={user?.name || "User"}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={`${size} shrink-0 rounded-full border border-slate-700 object-cover`}
      />
    );
  }

  const initials = (user?.name || "?")
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-[11px] font-semibold text-sky-300`}
    >
      {initials}
    </div>
  );
}

const WorkerRow = memo(function WorkerRow({ user, checked, onToggle }) {
  const id = getId(user);
  const disabled = isManager(user);

  return (
    <tr
      onClick={() => !disabled && onToggle(id)}
      className={`border-t border-slate-800 transition-colors ${disabled
          ? "cursor-not-allowed opacity-50"
          : checked
            ? "cursor-pointer bg-sky-500/10"
            : "cursor-pointer hover:bg-slate-800/50"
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
          className="h-4 w-4 cursor-pointer accent-sky-600 disabled:cursor-not-allowed"
        />
      </td>

      <td className="px-3 py-2">
        <div className="flex items-center gap-3">
          <Avatar user={user} />
          <div className="min-w-0">
            <p className="truncate text-slate-200">{user.name}</p>
            {user.email && (
              <p className="truncate text-[11px] text-slate-500">{user.email}</p>
            )}
          </div>
        </div>
      </td>

      <td className="px-3 py-2 capitalize text-slate-400">
        {user.role || "Worker"}
        {disabled && (
          <span className="block text-[10px] normal-case text-slate-500">
            Managers can&apos;t be assigned
          </span>
        )}
      </td>
    </tr>
  );
});

const TONES = {
  slate: { value: "text-white", icon: "text-slate-300", bg: "bg-slate-800" },
  amber: {
    value: "text-amber-400",
    icon: "text-amber-400",
    bg: "bg-amber-500/10",
  },
  sky: { value: "text-sky-400", icon: "text-sky-400", bg: "bg-sky-500/10" },
  emerald: {
    value: "text-emerald-400",
    icon: "text-emerald-400",
    bg: "bg-emerald-500/10",
  },
  rose: {
    value: "text-rose-400",
    icon: "text-rose-400",
    bg: "bg-rose-500/10",
  },
};

function StatCard({ label, value, hint, icon: Icon, tone = "slate" }) {
  const t = TONES[tone] || TONES.slate;

  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-slate-800 bg-[#111827] p-3 sm:p-4 lg:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 truncate text-[11px] font-medium text-slate-400 sm:text-xs lg:text-sm">
          {label}
        </p>
        <div
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg sm:h-8 sm:w-8 lg:h-9 lg:w-9 ${t.bg}`}
        >
          <Icon className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${t.icon}`} />
        </div>
      </div>

      <p
        className={`mt-2 text-xl font-semibold tabular-nums tracking-tight sm:mt-3 sm:text-2xl lg:text-3xl ${t.value}`}
      >
        {value ?? 0}
      </p>

      <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-slate-500 sm:text-xs">
        {hint}
      </p>
    </div>
  );
}

function Panel({ children }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#0e1522] p-4">
      {children}
    </div>
  );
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
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/10">
        <Icon className="h-4 w-4 text-sky-400" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
        <p className="text-xs text-slate-500">{subtitle}</p>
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
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${checked ? "bg-sky-600" : "bg-slate-700"
        }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-[22px]" : "translate-x-0.5"
          }`}
      />
    </button>
  );
}

function InfoBox({ title, children }) {
  return (
    <div className="rounded-lg border border-slate-800 bg-[#0b1220] p-3">
      <p className="mb-1.5 text-xs text-slate-500">{title}</p>
      {children}
    </div>
  );
}

function EmptyState({ icon: Icon, title, text, actionLabel, onAction }) {
  return (
    <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#111827]/60 px-6 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-800">
        <Icon className="h-5 w-5 text-slate-400" />
      </div>
      <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500">
        {text}
      </p>
      <button
        type="button"
        onClick={onAction}
        className="mt-5 inline-flex h-9 items-center gap-2 rounded-lg bg-sky-600 px-4 text-xs font-medium text-white transition hover:bg-sky-500"
      >
        {actionLabel.toLowerCase().includes("create") && (
          <Plus className="h-3.5 w-3.5" />
        )}
        {actionLabel}
      </button>
    </div>
  );
}

export default Home;