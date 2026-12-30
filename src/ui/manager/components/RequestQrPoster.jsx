import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Download, Loader2, X } from "lucide-react";

import { createQrPoster } from "../../../utils/qrPosterImage.js";
import { focusRing } from "../../DashboardKit.jsx";

const downloadButton = `inline-flex h-10 items-center justify-center gap-2 rounded-[9px] border border-btnborder bg-btn px-4 text-xs font-semibold text-[var(--pv-dashboard-button-text)] shadow-[0_1px_2px_var(--pv-shadow-button)] transition hover:bg-accentdeep disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;

// Poster image banata hai (mount par hamesha fresh state se start hota hai).
function PosterContent({ onClose, formLink, businessName }) {
  const [poster, setPoster] = useState(null);
  const [error, setError] = useState("");

  const loading = !poster && !error;

  useEffect(() => {
    let cancelled = false;

    createQrPoster({ formLink, businessName })
      .then((result) => {
        if (!cancelled) setPoster(result);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.message || "Could not create the poster image.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [formLink, businessName]);

  const handleDownload = () => {
    if (!poster?.dataUrl) return;

    try {
      const link = document.createElement("a");
      link.href = poster.dataUrl;
      link.download = poster.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Poster image downloaded");
    } catch {
      toast.error("Could not download the poster.");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="QR poster preview"
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-line bg-card p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-ink">
              QR poster
            </h2>
            <p className="mt-0.5 text-xs text-ink3">
              Download the image and share or print it.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR poster"
            className={`flex h-8 w-8 items-center justify-center rounded-lg text-ink3 transition hover:bg-card2 hover:text-ink ${focusRing}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-line bg-card2/50">
          {loading ? (
            <div className="flex h-72 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-ink3" />
            </div>
          ) : error ? (
            <div className="flex h-72 items-center justify-center px-6 text-center text-xs text-[var(--pv-dashboard-rose-text)]">
              {error}
            </div>
          ) : (
            <img
              src={poster.dataUrl}
              alt="QR poster: scan to send a request"
              className="mx-auto block max-h-[52vh] w-auto max-w-full"
            />
          )}
        </div>

        <button
          type="button"
          onClick={handleDownload}
          disabled={!poster?.dataUrl || loading}
          className={`${downloadButton} mt-4 w-full`}
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {loading ? "Preparing..." : "Download image"}
        </button>
      </div>
    </div>
  );
}

// QR poster image ka preview + download modal.
function RequestQrPoster({ open, onClose, formLink, businessName }) {
  if (!open) return null;

  return (
    <PosterContent
      key={formLink}
      onClose={onClose}
      formLink={formLink}
      businessName={businessName}
    />
  );
}

export default RequestQrPoster;
