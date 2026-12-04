import { useRef, useState } from "react";
import {
  MapPin,
  Calendar,
  User,
  Navigation,
  CheckCircle2,
  Map as MapIcon,
  Camera,
  X,
  UploadCloud,
  Image as ImageIcon,
  LogOut,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import Modal from "../../Modal.jsx";

const MAX_IMAGE_MB = 10;

const hasSiteLocation = (loc) => {
  if (!loc) return false;
  const { latitude, longitude } = loc;
  if (
    latitude === "" ||
    latitude == null ||
    longitude === "" ||
    longitude == null
  ) {
    return false;
  }

  const lat = Number(latitude);
  const lng = Number(longitude);
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    !(lat === 0 && lng === 0)
  );
};

const formatDate = (dateValue) => {
  if (!dateValue) return "No due date";

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "Invalid date";

  return date.toLocaleString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatCoordinate = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(4) : "N/A";
};

const getTaskImages = (task) => {
  const raw = Array.isArray(task?.images)
    ? task.images
    : Array.isArray(task?.taskImages)
      ? task.taskImages
      : Array.isArray(task?.photos)
        ? task.photos
        : [];

  return raw
    .map((img) =>
      typeof img === "string"
        ? img
        : img?.url || img?.secure_url || img?.path || ""
    )
    .filter(Boolean);
};

const BADGE_STYLE =
  "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium";

const WorkerTaskCard = ({ task, onCheckIn, onCheckOut }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imageError, setImageError] = useState("");
  const [actionError, setActionError] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(false);

  const processingRef = useRef(false);

  const myProgress = task?.myProgress;
  const taskDone = task?.status === "completed";
  const taskRejected = task?.status === "rejected";
  const taskApproved = task?.status === "approved";

  const hasCheckedOut = myProgress ? myProgress === "checked_out" : taskDone;

  const isCheckedIn = myProgress
    ? myProgress === "checked_in"
    : task?.status === "in-progress" ||
      task?.status === "in_progress" ||
      Boolean(task?.isCheckedIn);

  // Rejected task ab locked nahi — worker dobara check-in kar sakta hai
  const isLocked = hasCheckedOut || taskApproved;

  const rejectionReason = taskRejected ? task?.rejectionReason || "" : "";

  const location = task?.siteLocation;
  const hasLocation = hasSiteLocation(location);
  const mapsUrl = hasLocation
    ? `https://maps.google.com/?q=${location.latitude},${location.longitude}`
    : null;

  const taskImages = getTaskImages(task);
  const photoInputId = `task-photo-${task?._id || "worker"}`;

  const getStatusBadge = () => {
    if (taskDone) {
      return (
        <span
          className={`${BADGE_STYLE} border-emerald-500/25 bg-emerald-500/10 text-emerald-300`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Completed
        </span>
      );
    }

    if (taskApproved) {
      return (
        <span
          className={`${BADGE_STYLE} border-emerald-500/25 bg-emerald-500/10 text-emerald-300`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Approved
        </span>
      );
    }

    if (taskRejected) {
      return (
        <span
          className={`${BADGE_STYLE} border-rose-500/25 bg-rose-500/10 text-rose-300`}
        >
          <X className="h-3.5 w-3.5" />
          Rejected
        </span>
      );
    }

    if (hasCheckedOut) {
      return (
        <span
          className={`${BADGE_STYLE} border-emerald-500/25 bg-emerald-500/10 text-emerald-300`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          You checked out
        </span>
      );
    }

    if (isCheckedIn) {
      return (
        <span
          className={`${BADGE_STYLE} border-sky-500/25 bg-sky-500/10 text-sky-300`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
          Checked in
        </span>
      );
    }

    return (
      <span
        className={`${BADGE_STYLE} border-amber-500/25 bg-amber-500/10 text-amber-300`}
      >
        <AlertCircle className="h-3.5 w-3.5" />
        Pending check-in
      </span>
    );
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setImageError("Please choose an image file (JPG, PNG or WEBP).");
      return;
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      setImageError(`Photo is too large. Choose one under ${MAX_IMAGE_MB} MB.`);
      return;
    }

    setImageError("");
    setActionError("");
    setImageFile(file);
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImageError("");
  };

  const handleActionClick = async () => {
    if (processingRef.current || isLocked || !imageFile) return;

    processingRef.current = true;
    setIsProcessing(true);
    setActionError("");

    try {
      if (isCheckedIn) {
        await onCheckOut?.(task._id, imageFile);
      } else {
        await onCheckIn?.(task._id, imageFile);
      }
      handleRemoveImage();
    } catch (error) {
      setActionError(
        error?.response?.data?.message ||
          error?.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      processingRef.current = false;
      setIsProcessing(false);
    }
  };

  const disabled = isProcessing || isLocked || !imageFile;

  return (
    <>
      <div className="group relative flex w-full flex-col overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0c1220] transition-all duration-200 hover:border-slate-700/80">
        {/* HEADER */}
        <div className="border-b border-slate-800/80 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="mb-1 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Field task
              </p>
              <h3 className="truncate text-base font-semibold tracking-tight text-white sm:text-lg">
                {task?.title || "Untitled task"}
              </h3>
              <p className="mt-0.5 font-mono text-[10px] text-slate-600">
                ID: #{task?._id?.slice(-6) || "N/A"}
              </p>
            </div>
            <div className="shrink-0">{getStatusBadge()}</div>
          </div>
        </div>

        {/* DESCRIPTION */}
        <div className="px-5 pt-4">
          <p className="line-clamp-2 text-sm leading-relaxed text-slate-400">
            {task?.description ||
              "No description provided for this field assignment."}
          </p>
        </div>

                {/* LIVE LOCATION INDICATOR — sirf jab worker abhi checked-in ho */}
        {isCheckedIn && !hasCheckedOut && (
          <div className="px-5 pt-4">
            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>

              <p className="text-[11px] font-medium text-emerald-300">
                Live location sharing is on
              </p>

              <span className="ml-auto text-[10px] text-emerald-300/70">
                until check-out
              </span>
            </div>
          </div>
        )}

        {/* REJECTION REASON */}
        {rejectionReason && (
          <div className="px-5 pt-4">
            <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-rose-300">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Rejected — please fix and check in again
              </p>
              <p className="mt-1.5 break-words text-sm leading-relaxed text-rose-200/90">
                {rejectionReason}
              </p>
            </div>
          </div>
        )}

        {/* LOCATION */}
        <div className="px-5 pt-4">
          <div className="rounded-xl border border-slate-800/80 bg-[#0a0f1a] p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-500/20 bg-sky-500/10">
                  <MapPin className="h-4 w-4 text-sky-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                    Work location
                  </p>
                  <p className="mt-0.5 truncate text-sm font-medium text-slate-200">
                    {hasLocation
                      ? location?.name || "Site location"
                      : "No site location for this task"}
                  </p>
                </div>
              </div>

              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-800/80 text-slate-400 transition hover:bg-slate-700 hover:text-white"
                  title="Open Google Maps"
                  aria-label="Open in Google Maps"
                >
                  <MapIcon className="h-4 w-4" />
                </a>
              )}
            </div>

            {hasLocation ? (
              <div className="mt-3.5 grid grid-cols-3 gap-3 border-t border-slate-800/80 pt-3.5">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-600">
                    Latitude
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-slate-400">
                    {formatCoordinate(location.latitude)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-600">
                    Longitude
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-slate-400">
                    {formatCoordinate(location.longitude)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-600">
                    Radius
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-slate-400">
                    {location.radiusInMeters ?? 100}m
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-3.5 border-t border-slate-800/80 pt-3.5 text-xs text-slate-500">
                Your distance from a site is not checked for this task.
              </p>
            )}
          </div>
        </div>

        {/* TASK INFO */}
        <div className="px-5 py-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-800/60 bg-[#0a0f1a]/60 p-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800/80">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-medium uppercase tracking-wider text-slate-600">
                  Due date
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-300">
                  {formatDate(task?.dueDate)}
                </p>
              </div>
            </div>

            <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-800/60 bg-[#0a0f1a]/60 p-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800/80">
                <User className="h-3.5 w-3.5 text-slate-400" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-medium uppercase tracking-wider text-slate-600">
                  Assigned by
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-300">
                  {task?.createdBy?.name ||
                    task?.createdBy?.username ||
                    "Manager"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* PROOF UPLOAD */}
        {!isLocked && (
          <div className="px-5 pb-4">
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              {isCheckedIn
                ? "Completion / check-out proof photo"
                : taskRejected
                  ? "New arrival photo for re-check-in"
                  : "Check-in arrival photo"}
              <span className="normal-case tracking-normal text-rose-400">
                {" "}
                * required
              </span>
            </p>

            {!imageFile ? (
              <label
                htmlFor={photoInputId}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    document.getElementById(photoInputId)?.click();
                  }
                }}
                className="group relative flex h-12 w-full cursor-pointer items-center justify-between gap-3 overflow-hidden rounded-xl border border-dashed border-slate-700/80 bg-[#0a0f1a] px-3.5 transition-all hover:border-sky-500/50 focus-within:border-sky-500/60 focus-within:ring-2 focus-within:ring-sky-500/15 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-500/20 bg-sky-500/10">
                    <Camera className="h-4 w-4 text-sky-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-300 transition group-hover:text-sky-300">
                      {isCheckedIn
                        ? "Select work proof photo"
                        : taskRejected
                          ? "Select a new arrival photo"
                          : "Select site arrival photo"}
                    </p>
                    <p className="text-[10px] text-slate-600">
                      JPG, PNG or WEBP · max {MAX_IMAGE_MB} MB
                    </p>
                  </div>
                </div>

                <span className="shrink-0 rounded-lg border border-sky-500/25 bg-sky-500/10 px-2.5 py-1.5 text-[11px] font-medium text-sky-400">
                  Choose
                </span>

                <input
                  id={photoInputId}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="flex h-12 w-full items-center justify-between gap-3 rounded-xl border border-sky-500/30 bg-[#0a0f1a] px-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-500/20 bg-sky-500/10">
                    <ImageIcon className="h-4 w-4 text-sky-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-300">
                      {imageFile.name}
                    </p>
                    <p className="text-[10px] text-emerald-400">Photo selected</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRemoveImage}
                  disabled={isProcessing}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-500/20 bg-rose-500/10 text-rose-400 transition hover:bg-rose-500/20 disabled:opacity-50"
                  title="Remove photo"
                  aria-label="Remove photo"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {imageError && (
              <p role="alert" className="mt-2 text-xs text-rose-400">
                {imageError}
              </p>
            )}
          </div>
        )}

        {/* ACTIONS */}
        <div className="border-t border-slate-800/80 bg-[#0a0f1a]/40 px-5 py-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDetailsOpen(true)}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
            >
              <ExternalLink className="h-4 w-4 text-slate-400" />
              View details
            </button>

            <button
              type="button"
              onClick={handleActionClick}
              disabled={disabled}
              className={`flex h-11 flex-[1.4] items-center justify-center gap-2 rounded-xl text-sm font-medium transition-all ${
                isLocked
                  ? "cursor-not-allowed border border-slate-700/80 bg-slate-800/60 text-slate-500"
                  : !imageFile
                    ? "cursor-not-allowed border border-slate-700/80 bg-slate-800/60 text-slate-500"
                    : isCheckedIn
                      ? "bg-rose-600 text-white shadow-lg shadow-rose-600/20 hover:bg-rose-500 active:scale-[0.99]"
                      : "bg-sky-600 text-white shadow-lg shadow-sky-600/20 hover:bg-sky-500 active:scale-[0.99]"
              }`}
            >
              {taskApproved ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Approved
                </>
              ) : hasCheckedOut ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  {taskDone ? "Completed" : "Checked out"}
                </>
              ) : isProcessing ? (
                <>
                  <Navigation className="h-4 w-4 animate-spin" />
                  Locating...
                </>
              ) : !imageFile ? (
                <>
                  <UploadCloud className="h-4 w-4 text-slate-500" />
                  {taskRejected ? "Photo needed to retry" : "Need photo"}
                </>
              ) : isCheckedIn ? (
                <>
                  <LogOut className="h-4 w-4" />
                  Check out
                </>
              ) : taskRejected ? (
                <>
                  <Navigation className="h-4 w-4" />
                  Check in again
                </>
              ) : (
                <>
                  <Navigation className="h-4 w-4" />
                  Check in
                </>
              )}
            </button>
          </div>

          {actionError && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span className="leading-relaxed">{actionError}</span>
            </div>
          )}

          {!isLocked && !imageFile && !actionError && (
            <p className="mt-2.5 text-center text-[11px] text-amber-400/80">
              {taskRejected
                ? "Task reject hua hai — naya photo laga kar dobara check in karein."
                : "Please capture or attach a proof photo first."}
            </p>
          )}
        </div>
      </div>

      {/* DETAILS — tumhara Modal */}
      <Modal
        isOpen={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="Task details"
        subtitle={task?._id ? `ID: ${task._id}` : "Task information"}
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <h4 className="text-base font-semibold text-white">
              {task?.title || "Untitled task"}
            </h4>
            <div className="shrink-0">{getStatusBadge()}</div>
          </div>

          <p className="text-sm leading-relaxed text-slate-400">
            {task?.description || "No description provided for this task."}
          </p>

          {rejectionReason && (
            <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-rose-300">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Rejection reason
              </p>
              <p className="mt-1.5 break-words text-sm leading-relaxed text-rose-200/90">
                {rejectionReason}
              </p>
              <p className="mt-2 text-[11px] text-rose-300/70">
                Naya photo laga kar dobara check-in karein.
              </p>
            </div>
          )}

          {taskImages.length > 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#0b1220] p-3">
              <p className="mb-2 text-xs text-slate-500">
                Task images ({taskImages.length})
              </p>
              <div className="grid grid-cols-3 gap-2">
                {taskImages.map((src, index) => (
                  <a
                    key={`${src}-${index}`}
                    href={src}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="aspect-square overflow-hidden rounded-lg border border-slate-800 bg-[#111827]"
                  >
                    <img
                      src={src}
                      alt={`Task image ${index + 1}`}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </a>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-800 bg-[#0b1220] px-3 py-4 text-center text-xs text-slate-500">
              No reference images attached to this task.
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-[#0b1220] p-3">
              <p className="text-xs text-slate-500">Due date</p>
              <p className="mt-1 text-sm text-slate-200">
                {formatDate(task?.dueDate)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0b1220] p-3">
              <p className="text-xs text-slate-500">Assigned by</p>
              <p className="mt-1 text-sm text-slate-200">
                {task?.createdBy?.name ||
                  task?.createdBy?.username ||
                  "Manager"}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0b1220] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-sky-400" />
                <span className="text-sm font-medium text-slate-200">
                  Site location
                </span>
              </div>
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
                >
                  Maps
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            <p className="text-sm text-slate-300">
              {hasLocation
                ? location?.name || "Site location"
                : "No site location was set for this task."}
            </p>

            {hasLocation && (
              <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-slate-800 pt-3">
                <div>
                  <dt className="text-[11px] text-slate-500">Latitude</dt>
                  <dd className="mt-0.5 text-xs text-slate-300">
                    {formatCoordinate(location.latitude)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500">Longitude</dt>
                  <dd className="mt-0.5 text-xs text-slate-300">
                    {formatCoordinate(location.longitude)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500">Radius</dt>
                  <dd className="mt-0.5 text-xs text-slate-300">
                    {location.radiusInMeters ?? 100} m
                  </dd>
                </div>
              </dl>
            )}
          </div>

          <button
            type="button"
            onClick={() => setDetailsOpen(false)}
            className="h-10 w-full rounded-lg border border-slate-700 bg-slate-800 text-sm font-medium text-slate-300 transition hover:bg-slate-700"
          >
            Close
          </button>
        </div>
      </Modal>
    </>
  );
};

export default WorkerTaskCard;