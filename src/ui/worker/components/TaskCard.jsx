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

  const sameYear = date.getFullYear() === new Date().getFullYear();

  return date.toLocaleString("en-US", {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
    hour: "numeric",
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
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-transparent px-2.5 py-[3px] text-[10.5px] font-semibold";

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
  const taskOverdue = task?.status === "overdue";

  const hasCheckedOut = myProgress ? myProgress === "checked_out" : taskDone;

  const isCheckedIn = myProgress
    ? myProgress === "checked_in"
    : task?.status === "in-progress" ||
      task?.status === "in_progress" ||
      Boolean(task?.isCheckedIn);

  // A rejected task is not locked: the worker can check in again with a new photo.
  // An expired task (due date passed) is locked for good.
  const isLocked = hasCheckedOut || taskApproved || taskOverdue;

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
          className={`${BADGE_STYLE} border-transparent bg-sagebg text-[var(--pv-dashboard-sage-text)]`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Completed
        </span>
      );
    }

    if (taskApproved) {
      return (
        <span
          className={`${BADGE_STYLE} border-transparent bg-sagebg text-[var(--pv-dashboard-sage-text)]`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Approved
        </span>
      );
    }

    if (taskRejected) {
      return (
        <span
          className={`${BADGE_STYLE} border-transparent bg-rosebg text-[var(--pv-dashboard-rose-text)]`}
        >
          <X className="h-3.5 w-3.5" />
          Rejected
        </span>
      );
    }

    if (taskOverdue) {
      return (
        <span
          className={`${BADGE_STYLE} border-transparent bg-rosebg text-[var(--pv-dashboard-rose-text)]`}
        >
          <AlertCircle className="h-3.5 w-3.5" />
          Expired
        </span>
      );
    }

    if (hasCheckedOut) {
      return (
        <span
          className={`${BADGE_STYLE} border-transparent bg-sagebg text-[var(--pv-dashboard-sage-text)]`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          You checked out
        </span>
      );
    }

    if (isCheckedIn) {
      return (
        <span
          className={`${BADGE_STYLE} border-transparent bg-accentsoft text-[var(--pv-dashboard-blue-text)]`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          Checked in
        </span>
      );
    }

    return (
      <span
        className={`${BADGE_STYLE} border-transparent bg-amberbg text-[var(--pv-dashboard-amber-text)]`}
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
      <div className="group relative flex w-full flex-col overflow-hidden rounded-[14px] border border-line bg-card shadow-[0_1px_2px_var(--pv-shadow-hairline)] transition-all duration-200 hover:border-[var(--pv-dashboard-dashed-border)]">
        {/* HEADER */}
        <div className="border-b border-linesoft px-4 py-3.5 sm:px-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="mb-1 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-ink3">
                Field task
              </p>
              <h3 className="truncate font-display text-[15px] font-semibold tracking-tight text-ink sm:text-base">
                {task?.title || "Untitled task"}
              </h3>
              <p className="mt-0.5 font-mono text-[10px] text-ink3">
                ID: #{task?._id?.slice(-6) || "N/A"}
              </p>
            </div>
            <div className="shrink-0">{getStatusBadge()}</div>
          </div>
        </div>

        {/* DESCRIPTION */}
        <div className="px-5 pt-4">
          <p className="line-clamp-2 text-xs leading-relaxed text-ink2">
            {task?.description ||
              "No description provided for this field assignment."}
          </p>
        </div>

        {/* Live location indicator - only while the worker is checked in */}
        {isCheckedIn && !hasCheckedOut && (
          <div className="px-5 pt-4">
            <div className="flex items-center gap-2.5 rounded-[10px] border border-[var(--pv-dashboard-sage-border)] bg-sagebg px-3 py-2">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sage opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-sage" />
              </span>

              <p className="text-[10.5px] font-medium text-[var(--pv-dashboard-sage-text)]">
                Live location sharing is on
              </p>

              <span className="ml-auto text-[10px] text-[var(--pv-dashboard-sage-muted)]">
                until check-out
              </span>
            </div>
          </div>
        )}

        {/* REJECTION REASON */}
        {rejectionReason && (
          <div className="px-5 pt-4">
            <div className="rounded-[10px] border border-[var(--pv-dashboard-rose-border)] bg-rosebg p-3">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--pv-dashboard-rose-text)]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Rejected - fix the issue and check in again
              </p>
              <p className="mt-1.5 break-words text-xs leading-relaxed text-[var(--pv-dashboard-rose-deep)]">
                {rejectionReason}
              </p>
            </div>
          </div>
        )}

        {/* EXPIRED */}
        {taskOverdue && (
          <div className="px-5 pt-4">
            <div className="rounded-[10px] border border-[var(--pv-dashboard-rose-border)] bg-rosebg p-3">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--pv-dashboard-rose-text)]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Task expired
              </p>
              <p className="mt-1.5 break-words text-xs leading-relaxed text-[var(--pv-dashboard-rose-deep)]">
                The due date has passed, so check-in and check-out are no longer
                available for this task.
              </p>
            </div>
          </div>
        )}

        {/* LOCATION */}
        <div className="px-5 pt-4">
          <div className="rounded-[10px] border border-linesoft bg-card2/60 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-accentsoft">
                  <MapPin className="h-3.5 w-3.5 text-[var(--pv-dashboard-accent-icon)]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-ink3">
                    Work location
                  </p>
                  <p className="mt-0.5 truncate text-[11.5px] font-semibold text-ink">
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
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border border-line bg-card text-ink3 transition hover:bg-card2 hover:text-ink"
                  title="Open Google Maps"
                  aria-label="Open in Google Maps"
                >
                  <MapIcon className="h-4 w-4" />
                </a>
              )}
            </div>

            {hasLocation ? (
              <div className="mt-3 grid grid-cols-3 gap-3 border-t border-linesoft pt-3">
                <div>
                  <p className="text-[9.5px] uppercase tracking-[0.06em] text-ink3">
                    Latitude
                  </p>
                  <p className="mt-1 font-mono text-[10.5px] text-ink2">
                    {formatCoordinate(location.latitude)}
                  </p>
                </div>
                <div>
                  <p className="text-[9.5px] uppercase tracking-[0.06em] text-ink3">
                    Longitude
                  </p>
                  <p className="mt-1 font-mono text-[10.5px] text-ink2">
                    {formatCoordinate(location.longitude)}
                  </p>
                </div>
                <div>
                  <p className="text-[9.5px] uppercase tracking-[0.06em] text-ink3">
                    Radius
                  </p>
                  <p className="mt-1 font-mono text-[10.5px] text-ink2">
                    {location.radiusInMeters ?? 100}m
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-3 border-t border-linesoft pt-3 text-[11px] text-ink3">
                Your distance from a site is not checked for this task.
              </p>
            )}
          </div>
        </div>

        {/* TASK INFO */}
        <div className="px-5 py-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex min-w-0 items-center gap-2.5 rounded-[10px] border border-linesoft bg-card2/60 p-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-slatebg">
                <Calendar className="h-3.5 w-3.5 text-ink3" />
              </div>
              <div className="min-w-0">
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-ink3">
                  Due date
                </p>
                <p className="mt-0.5 truncate text-[11px] text-ink2">
                  {formatDate(task?.dueDate)}
                </p>
              </div>
            </div>

            <div className="flex min-w-0 items-center gap-2.5 rounded-[10px] border border-linesoft bg-card2/60 p-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-slatebg">
                <User className="h-3.5 w-3.5 text-ink3" />
              </div>
              <div className="min-w-0">
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-ink3">
                  Assigned by
                </p>
                <p className="mt-0.5 truncate text-[11px] text-ink2">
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
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink3">
              {isCheckedIn
                ? "Completion / check-out proof photo"
                : taskRejected
                  ? "New arrival photo for re-check-in"
                  : "Check-in arrival photo"}
              <span className="normal-case tracking-normal text-[var(--color-rose)]">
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
                className="group relative flex h-[52px] w-full cursor-pointer items-center justify-between gap-3 overflow-hidden rounded-[10px] border border-dashed border-[var(--pv-dashboard-dashed-border)] bg-card px-3 transition-all hover:border-[var(--pv-dashboard-input-border-hover)] hover:bg-card2/50 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15 focus:outline-none"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-accentsoft">
                    <Camera className="h-3.5 w-3.5 text-[var(--pv-dashboard-accent-icon)]" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-medium text-ink2 transition group-hover:text-accent">
                      {isCheckedIn
                        ? "Select work proof photo"
                        : taskRejected
                          ? "Select a new arrival photo"
                          : "Select site arrival photo"}
                    </p>
                    <p className="text-[10px] text-ink3">
                      JPG, PNG or WEBP · max {MAX_IMAGE_MB} MB
                    </p>
                  </div>
                </div>

                <span className="shrink-0 rounded-[7px] border border-line bg-card px-2.5 py-1.5 text-[10.5px] font-semibold text-ink2">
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
              <div className="flex h-[52px] w-full items-center justify-between gap-3 rounded-[10px] border border-line bg-card2/60 px-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-accentsoft">
                    <ImageIcon className="h-3.5 w-3.5 text-[var(--pv-dashboard-accent-icon)]" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-medium text-ink">
                      {imageFile.name}
                    </p>
                    <p className="text-[10px] text-[var(--pv-dashboard-sage-text)]">Photo selected</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRemoveImage}
                  disabled={isProcessing}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-line bg-card text-ink3 transition hover:border-[var(--pv-dashboard-rose-border-hover)] hover:bg-rosebg hover:text-[var(--pv-dashboard-rose-text)] disabled:opacity-50"
                  title="Remove photo"
                  aria-label="Remove photo"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {imageError && (
              <p role="alert" className="mt-2 text-[11px] text-[var(--pv-dashboard-rose-text)]">
                {imageError}
              </p>
            )}
          </div>
        )}

        {/* ACTIONS */}
        <div className="mt-auto border-t border-linesoft bg-card2/40 px-4 py-3.5 sm:px-5">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDetailsOpen(true)}
              className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[9px] border border-line bg-card text-xs font-medium text-ink2 transition hover:bg-card2 hover:text-ink"
            >
              <ExternalLink className="h-3.5 w-3.5 text-ink3" strokeWidth={1.7} />
              View details
            </button>

            <button
              type="button"
              onClick={handleActionClick}
              disabled={disabled}
              className={`flex h-10 flex-[1.4] items-center justify-center gap-1.5 rounded-[9px] text-xs font-semibold transition-all ${
                isLocked
                  ? "cursor-not-allowed border border-line bg-card2 text-ink3"
                  : !imageFile
                    ? "cursor-not-allowed border border-line bg-card2 text-ink3"
                    : isCheckedIn
                      ? "border border-[var(--pv-dashboard-rose-cta-border)] bg-[var(--color-rose)] text-[var(--pv-dashboard-rose-cta-text)] hover:bg-[var(--pv-dashboard-rose-cta-hover)] active:scale-[0.99]"
                      : "border border-btnborder bg-btn text-[var(--pv-dashboard-button-text)] hover:bg-accentdeep active:scale-[0.99]"
              }`}
            >
              {taskOverdue ? (
                <>
                  <AlertCircle className="h-4 w-4 text-[var(--pv-dashboard-rose-text)]" />
                  Expired
                </>
              ) : taskApproved ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[var(--pv-dashboard-sage-text)]" />
                  Approved
                </>
              ) : hasCheckedOut ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[var(--pv-dashboard-sage-text)]" />
                  {taskDone ? "Completed" : "Checked out"}
                </>
              ) : isProcessing ? (
                <>
                  <Navigation className="h-4 w-4 animate-spin" />
                  {isCheckedIn ? "Checking out..." : "Checking in..."}
                </>
              ) : !imageFile ? (
                <>
                  <UploadCloud className="h-4 w-4 text-ink3" />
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
              className="mt-3 flex items-start gap-2.5 rounded-[10px] border border-[var(--pv-dashboard-rose-border)] bg-rosebg px-3 py-2.5 text-[11px] text-[var(--pv-dashboard-rose-deep)]"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span className="leading-relaxed">{actionError}</span>
            </div>
          )}

          {!isLocked && !imageFile && !actionError && (
            <p className="mt-2 text-center text-[10.5px] text-[var(--pv-dashboard-amber-text)]">
              {taskRejected
                ? "This task was rejected. Add a new proof photo and check in again."
                : "Please capture or attach a proof photo first."}
            </p>
          )}
        </div>
      </div>

      {/* Details modal */}
      <Modal
        isOpen={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="Task details"
        subtitle={task?._id ? `ID: ${task._id}` : "Task information"}
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <h4 className="font-display text-[15px] font-semibold text-ink">
              {task?.title || "Untitled task"}
            </h4>
            <div className="shrink-0">{getStatusBadge()}</div>
          </div>

          <p className="text-xs leading-relaxed text-ink2">
            {task?.description || "No description provided for this task."}
          </p>

          {rejectionReason && (
            <div className="rounded-[10px] border border-[var(--pv-dashboard-rose-border)] bg-rosebg p-3">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--pv-dashboard-rose-text)]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Rejection reason
              </p>
              <p className="mt-1.5 break-words text-xs leading-relaxed text-[var(--pv-dashboard-rose-deep)]">
                {rejectionReason}
              </p>
              <p className="mt-2 text-[10.5px] text-[var(--pv-dashboard-rose-deep)]">
                Add a new proof photo and check in again.
              </p>
            </div>
          )}

          {taskImages.length > 0 ? (
            <div className="rounded-[10px] border border-linesoft bg-card2/60 p-3">
              <p className="mb-2 text-[10.5px] font-medium text-ink3">
                Task images ({taskImages.length})
              </p>
              <div className="grid grid-cols-3 gap-2">
                {taskImages.map((src, index) => (
                  <a
                    key={`${src}-${index}`}
                    href={src}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="aspect-square overflow-hidden rounded-lg border border-line bg-card"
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
            <div className="rounded-[10px] border border-dashed border-[var(--pv-dashboard-dashed-border)] bg-card2/50 px-3 py-4 text-center text-[11px] text-ink3">
              No reference images attached to this task.
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-[10px] border border-linesoft bg-card2/60 p-3">
              <p className="text-[10.5px] uppercase tracking-[0.06em] text-ink3">Due date</p>
              <p className="mt-1 text-xs font-medium text-ink">
                {formatDate(task?.dueDate)}
              </p>
            </div>
            <div className="rounded-[10px] border border-linesoft bg-card2/60 p-3">
              <p className="text-[10.5px] uppercase tracking-[0.06em] text-ink3">Assigned by</p>
              <p className="mt-1 text-xs font-medium text-ink">
                {task?.createdBy?.name ||
                  task?.createdBy?.username ||
                  "Manager"}
              </p>
            </div>
          </div>

          <div className="rounded-[10px] border border-linesoft bg-card2/60 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[var(--pv-dashboard-accent-icon)]" />
                <span className="text-xs font-semibold text-ink">
                  Site location
                </span>
              </div>
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:text-accentdeep"
                >
                  Maps
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            <p className="text-xs text-ink2">
              {hasLocation
                ? location?.name || "Site location"
                : "No site location was set for this task."}
            </p>

            {hasLocation && (
              <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-linesoft pt-3">
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.06em] text-ink3">Latitude</dt>
                  <dd className="mt-0.5 font-mono text-[10.5px] text-ink2">
                    {formatCoordinate(location.latitude)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.06em] text-ink3">Longitude</dt>
                  <dd className="mt-0.5 font-mono text-[10.5px] text-ink2">
                    {formatCoordinate(location.longitude)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.06em] text-ink3">Radius</dt>
                  <dd className="mt-0.5 font-mono text-[10.5px] text-ink2">
                    {location.radiusInMeters ?? 100} m
                  </dd>
                </div>
              </dl>
            )}
          </div>

          <button
            type="button"
            onClick={() => setDetailsOpen(false)}
            className="h-10 w-full rounded-[9px] border border-line bg-card text-xs font-medium text-ink2 transition hover:bg-card2 hover:text-ink"
          >
            Close
          </button>
        </div>
      </Modal>
    </>
  );
};

export default WorkerTaskCard;