import { useState } from "react";
import {
  User,
  MapPin,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ShieldCheck,
  Clock,
  Camera,
  Compass,
  Trash2,
  Loader2,
  ZoomIn,
} from "lucide-react";

import Modal from "../../Modal.jsx";

const MAX_REASON_LENGTH = 300;

const formatCoordinates = (point) => {
  const latitude = Number(point?.latitude);
  const longitude = Number(point?.longitude);

  if (!point || Number.isNaN(latitude) || Number.isNaN(longitude)) {
    return "N/A";
  }

  return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
};

const VerificationCard = ({
  verificationData,
  onApprove,
  onReject,
  onDeleteVerification,
  onSeeLive,
}) => {
  const [isRejecting, setIsRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [approving, setApproving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Image Modal States
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState("");
  const [selectedImageType, setSelectedImageType] = useState("");

  const data = Array.isArray(verificationData)
    ? verificationData[0]
    : verificationData;

  if (!data) {
    return (
      <div className="w-full rounded-2xl border border-slate-200 bg-[var(--color-white)] p-5 text-center text-xs text-slate-500">
        No verification data available.
      </div>
    );
  }

  const {
    _id,
    checkIn,
    checkOut,
    task,
    worker,
    totalHours,
    isVerified,
  } = data;

  const hasCheckIn = Boolean(
    checkIn?.time && checkIn?.photoUrl?.length > 0
  );

  const hasCheckOut = Boolean(
    checkOut?.time && checkOut?.photoUrl?.length > 0
  );

  // Worker abhi checked-in hai (check-out nahi hua) → live location available
  const isLiveNow = Boolean(checkIn?.time) && !checkOut?.time;

  const isEligibleForReview = hasCheckIn && hasCheckOut;

  const formatDate = (dateStr) => {
    if (!dateStr) return "Pending";

    const date = new Date(dateStr);

    return date.toLocaleString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const checkInPhoto = Array.isArray(checkIn?.photoUrl)
    ? checkIn.photoUrl[0]
    : checkIn?.photoUrl;

  const checkOutPhoto = Array.isArray(checkOut?.photoUrl)
    ? checkOut.photoUrl[0]
    : checkOut?.photoUrl;

  // Open Image Inside Modal
  const openImage = (imageUrl, imageType) => {
    if (!imageUrl) return;

    setSelectedImage(imageUrl);
    setSelectedImageType(imageType);
    setIsImageModalOpen(true);
  };

  // Close Image Modal
  const closeImageModal = () => {
    setIsImageModalOpen(false);
    setSelectedImage("");
    setSelectedImageType("");
  };

  const openRejectForm = () => {
    setReasonError("");
    setIsRejecting(true);
  };

    const closeRejectForm = () => {
    setIsRejecting(false);
    setReason("");
    setReasonError("");
  };

  const handleRejectSubmit = async (event) => {
    event.preventDefault();

    const cleanReason = reason.trim();

    if (!cleanReason) {
      setReasonError("Please write the reason for rejecting.");
      return;
    }

    setSubmitting(true);
    setReasonError("");

    try {
      await (onReject && onReject(data, cleanReason));
      closeRejectForm();
    } catch (error) {
      setReasonError(
        error?.response?.data?.message ||
          error?.message ||
          "Could not reject. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const busy = submitting || approving || deleting;

  const handleApprove = async () => {
    if (!isEligibleForReview || busy) return;

    setApproving(true);

    try {
      await (onApprove && onApprove(data));
    } catch {
      // Error toast hook se aa chuka hai
    } finally {
      setApproving(false);
    }
  };

  const handleDelete = async () => {
    if (busy) return;

    setDeleting(true);

    try {
      await (onDeleteVerification && onDeleteVerification(data));
    } catch {
      // Error toast hook se aa chuka hai
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="mx-auto my-3 w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-[var(--color-white)] transition-all duration-200 hover:border-slate-300">

        {/* HEADER */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-[var(--color-white)] px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-blue-500/25 bg-blue-600/10 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-blue-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Field Audit
            </span>

            <span className="shrink-0 font-mono text-[11px] text-slate-500">
              #{_id?.slice(-8)}
            </span>

            <h2 className="truncate text-sm font-semibold tracking-tight text-slate-900 sm:text-base">
              {task?.title || "Untitled Assignment"}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              className={`rounded-lg border px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider ${
                isVerified
                  ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700"
                  : "border-amber-500/25 bg-amber-500/10 text-amber-700"
              }`}
            >
              {isVerified ? "Verified" : "Pending Review"}
            </span>

            {isLiveNow && (
              <button
                type="button"
                onClick={() => onSeeLive && onSeeLive(data)}
                title="See live location"
                className="flex h-8 items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 text-[11px] font-medium text-emerald-700 transition hover:bg-emerald-500/20 active:scale-95"
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                Live
              </button>
            )}

            <button
              onClick={handleDelete}
              type="button"
              disabled={busy}
              title="Delete Verification"
              aria-label="Delete verification"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-500/20 bg-rose-500/10 text-rose-600 transition hover:bg-rose-500/20 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {deleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* WORKER & LOCATION */}
        <div className="grid grid-cols-1 border-b border-slate-200 bg-[var(--color-white)] sm:grid-cols-2">

          {/* Worker */}
          <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-3.5 sm:border-b-0 sm:border-r sm:border-slate-200">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-300 bg-slate-100 text-slate-500">
              {worker?.avatar ? (
                <img
                  src={worker.avatar}
                  alt={worker?.name ? `${worker.name} avatar` : "User avatar"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-4 w-4" />
              )}
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Field Worker
              </p>

              <p className="mt-0.5 truncate text-sm font-medium text-slate-800">
                {worker?.name || "Worker"}
              </p>

              <p className="truncate text-[11px] text-slate-500">
                {worker?.email || "No email provided"}
              </p>
            </div>
          </div>

          {/* Location */}
          <div className="flex items-center gap-3 px-5 py-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-600/10 text-blue-600">
              <MapPin className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Assigned Location
              </p>

              <p className="mt-0.5 truncate text-sm font-medium text-slate-800">
                {task?.siteLocation?.name || "Location N/A"}
              </p>

              <p className="text-[11px] text-slate-500">
                Geofence:{" "}
                <span className="font-medium text-slate-500">
                  {task?.siteLocation?.radiusInMeters || 100}m
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* CHECK-IN / CHECK-OUT PANELS */}
        <div className="grid grid-cols-1 gap-3 bg-[var(--color-white)] p-4 sm:grid-cols-2">

          {/* CHECK-IN */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[var(--color-white)] p-3.5">
            <div>
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-blue-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                  Check-In Arrival
                </span>

                <span className="font-mono text-[10px] text-slate-500">
                  {formatDate(checkIn?.time)}
                </span>
              </div>

              <div className="mb-3 flex items-center justify-between rounded-lg border border-slate-200 bg-[var(--pv-marketing-page)] px-3 py-2 text-[11px]">
                <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                  <Compass className="h-3 w-3 text-slate-500" />
                  GPS
                </span>

                <span className="truncate font-mono text-slate-400">
                  {formatCoordinates(checkIn)}
                </span>
              </div>
            </div>

            {checkInPhoto ? (
              <div className="mt-1 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-[var(--pv-marketing-page)] p-2">
                <img
                  src={checkInPhoto}
                  alt="Arrival Thumbnail"
                  className="h-10 w-10 rounded-lg border border-slate-300 object-cover"
                />

                <button
                  type="button"
                  onClick={() =>
                    openImage(checkInPhoto, "Check-In Arrival Photo")
                  }
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-blue-500/25 bg-blue-600/10 py-2 text-[11px] font-medium text-blue-700 transition hover:bg-blue-700/20 active:scale-[0.99]"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                  View Arrival Photo
                </button>
              </div>
            ) : (
              <div className="mt-1 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-200 py-3 text-[11px] font-medium text-slate-500">
                <Camera className="h-3.5 w-3.5" />
                No Arrival Photo Uploaded
              </div>
            )}
          </div>

          {/* CHECK-OUT */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[var(--color-white)] p-3.5">
            <div>
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                <span
                  className={`flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider ${
                    hasCheckOut ? "text-emerald-700" : "text-amber-700"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      hasCheckOut ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                  />
                  Check-Out Departure
                </span>

                <span className="font-mono text-[10px] text-slate-500">
                  {checkOut?.time ? formatDate(checkOut.time) : "Pending"}
                </span>
              </div>

              <div className="mb-3 flex items-center justify-between rounded-lg border border-slate-200 bg-[var(--pv-marketing-page)] px-3 py-2 text-[11px]">
                <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                  <Compass className="h-3 w-3 text-slate-500" />
                  GPS
                </span>

                <span className="truncate font-mono text-slate-400">
                  {formatCoordinates(checkOut)}
                </span>
              </div>
            </div>

            {checkOutPhoto ? (
              <div className="mt-1 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-[var(--pv-marketing-page)] p-2">
                <img
                  src={checkOutPhoto}
                  alt="Departure Thumbnail"
                  className="h-10 w-10 rounded-lg border border-slate-300 object-cover"
                />

                <button
                  type="button"
                  onClick={() =>
                    openImage(checkOutPhoto, "Check-Out Departure Photo")
                  }
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 py-2 text-[11px] font-medium text-emerald-700 transition hover:bg-emerald-500/20 active:scale-[0.99]"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                  View Departure Photo
                </button>
              </div>
            ) : (
              <div className="mt-1 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-amber-500/20 bg-amber-500/5 py-3 text-[11px] font-medium text-amber-600/80">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Check-Out Photo Missing
              </div>
            )}
          </div>
        </div>

        {/* WORKING HOURS */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-[var(--color-white)] px-5 py-2.5">
          <div className="flex items-center gap-2 text-slate-500">
            <Clock className="h-3.5 w-3.5 text-slate-500" />
            <span className="text-[11px] font-medium">
              Logged Working Time
            </span>
          </div>

          <span className="rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-900">
            {totalHours || 0} Hours
          </span>
        </div>

        {/* APPROVAL CONTROLS */}
        <div className="border-t border-slate-200 bg-[var(--color-white)] p-4">
          {!isEligibleForReview && (
            <div className="mb-3 flex items-start gap-2.5 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3.5 py-2.5 text-[11px] text-amber-700">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />

              <span className="leading-relaxed">
                Manager review disabled. Both Check-In and Check-Out must be
                completed with photo proof.
              </span>
            </div>
          )}

          {isRejecting ? (
            <form onSubmit={handleRejectSubmit} className="space-y-3">
              <label
                htmlFor={`reject-reason-${_id}`}
                className="block text-[11px] font-medium uppercase tracking-wider text-slate-500"
              >
                Reason for rejection{" "}
                <span className="normal-case tracking-normal text-rose-600">
                  *
                </span>
              </label>

              <textarea
                id={`reject-reason-${_id}`}
                required
                autoFocus
                rows={3}
                maxLength={MAX_REASON_LENGTH}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setReasonError("");
                }}
                placeholder="Why are you rejecting this verification?"
                className="w-full resize-none rounded-xl border border-slate-300 bg-[var(--pv-marketing-page)] px-3.5 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-500 transition focus:border-rose-500/50 focus:ring-2 focus:ring-rose-500/15"
              />

              <div className="text-right text-[10px] text-slate-500">
                {reason.length}/{MAX_REASON_LENGTH}
              </div>

              {reasonError && (
                <p
                  role="alert"
                  className="flex items-center gap-1.5 text-[11px] text-rose-600"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {reasonError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={closeRejectForm}
                  disabled={submitting}
                  className="flex h-10 items-center justify-center rounded-xl border border-slate-300 bg-slate-100 text-xs font-medium text-slate-400 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-rose-600 text-xs font-medium text-white shadow-lg shadow-rose-600/20 transition hover:bg-rose-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Rejecting...
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4" />
                      Confirm Reject
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={openRejectForm}
                disabled={!isEligibleForReview || approving || deleting}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition ${
                  !isEligibleForReview || approving || deleting
                    ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-500"
                    : "border-rose-500/25 bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 active:scale-[0.99]"
                }`}
              >
                <XCircle className="h-4 w-4" />
                Reject Verification
              </button>

              <button
                type="button"
                onClick={handleApprove}
                disabled={!isEligibleForReview || busy}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-medium transition ${
                  !isEligibleForReview || busy
                    ? "cursor-not-allowed bg-slate-100 text-slate-500"
                    : "bg-emerald-600 text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500 active:scale-[0.99]"
                }`}
              >
                {approving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Approving...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Approve Verification
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* FULL SCREEN IMAGE MODAL */}
      <Modal
        isOpen={isImageModalOpen}
        onClose={closeImageModal}
        title={selectedImageType || "Verification Photo"}
        subtitle="Proovix • Verification Evidence"
        maxWidth="max-w-4xl"
      >
        <div className="relative flex min-h-full flex-col items-center justify-center gap-4 sm:gap-5">

          {/* Image */}
          {selectedImage && (
            <img
              src={selectedImage}
              alt={selectedImageType || "Verification Evidence"}
              className="max-h-[62dvh] w-full rounded-xl border border-slate-200 bg-[var(--pv-marketing-page)] object-contain sm:max-h-[75dvh]"
            />
          )}

          {/* Image Info */}
          <p className="text-center text-xs text-slate-500">
            {selectedImageType} • Proovix Verification
          </p>
        </div>
      </Modal>
    </>
  );
};

export default VerificationCard;