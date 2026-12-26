import { useCallback, useContext, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { AlertTriangle, Check, Loader2, Trash2, X } from "lucide-react";

import { context } from "../context/context.jsx";
import { socket } from "../services/socket.js";
import { deleteWarning, getWarnings } from "../api/warning.api.js";
import { formatTimeAgo } from "../utils/inviteUtils.js";
import { focusRing } from "./DashboardKit.jsx";

const DISMISS_KEY = "pv_dismissed_warnings";
const POLL_MS = 60 * 1000;
const MIN_FETCH_GAP = 5 * 1000;

const readDismissed = () => {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(DISMISS_KEY) || "[]");
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch {
    return new Set();
  }
};

const persistDismissed = (ids) => {
  try {
    sessionStorage.setItem(DISMISS_KEY, JSON.stringify([...ids]));
  } catch {
    // Storage block ho to dismissal sirf isi page tak rahegi.
  }
};

// In-flow site-wide warning bar — content ko cover nahi karta.
// Sab roles + visitors dekhte hain; admin ko inline remove ka option milta hai.
function WarningBanner({ className = "" }) {
  const { user } = useContext(context);
  const isAdmin = user?.role === "admin";

  const [warnings, setWarnings] = useState([]);
  const [dismissed, setDismissed] = useState(readDismissed);
  const [confirmId, setConfirmId] = useState("");
  const [busyId, setBusyId] = useState("");

  const alive = useRef(true);
  const inFlight = useRef(false);
  const lastFetchAt = useRef(0);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const load = useCallback(async (force = false) => {
    if (inFlight.current) return;

    const now = Date.now();
    if (!force && now - lastFetchAt.current < MIN_FETCH_GAP) return;

    inFlight.current = true;
    lastFetchAt.current = now;

    try {
      const data = await getWarnings();
      if (!alive.current) return;

      const next = Array.isArray(data?.warnings) ? data.warnings : [];
      setWarnings(next);

      // Purane dismissed ids hatao taake storage chhota rahe.
      const activeIds = new Set(next.map((warning) => String(warning._id)));
      setDismissed((prev) => {
        const kept = [...prev].filter((id) => activeIds.has(id));
        if (kept.length === prev.size) return prev;
        const nextSet = new Set(kept);
        persistDismissed(nextSet);
        return nextSet;
      });
    } catch {
      // Banner network error par kuch nahi dikhata.
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    const initial = setTimeout(() => {
      void load(true);
    }, 0);

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, POLL_MS);

    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    const onFocus = () => {
      void load();
    };
    const onSocketUpdate = () => {
      void load(true);
    };
    const onConnect = () => {
      void load(true);
    };

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);
    socket.on("warnings:updated", onSocketUpdate);
    socket.on("connect", onConnect);

    return () => {
      clearTimeout(initial);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
      socket.off("warnings:updated", onSocketUpdate);
      socket.off("connect", onConnect);
    };
  }, [load]);

  const dismiss = (id) => {
    setDismissed((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      persistDismissed(next);
      return next;
    });

    if (confirmId === id) setConfirmId("");
  };

  const removeWarning = async (id) => {
    if (!isAdmin || !id) return;

    setBusyId(id);

    try {
      const data = await deleteWarning(id);
      toast.success(data?.message || "Warning removed.");
      setWarnings((prev) => prev.filter((warning) => warning._id !== id));
      setConfirmId("");
    } catch (error) {
      toast.error(error?.message || "Could not remove the warning.");
    } finally {
      setBusyId("");
    }
  };

  const visible = warnings.filter(
    (warning) => !dismissed.has(String(warning._id))
  );

  if (!visible.length) return null;

  return (
    <section
      aria-label="Important warnings"
      aria-live="polite"
      className={`relative z-20 w-full border-b border-[var(--pv-dashboard-amber-border)] bg-amberbg text-ink ${className}`}
    >
      <ul className="mx-auto flex w-full max-w-6xl flex-col divide-y divide-[var(--pv-dashboard-amber-border)] px-4 sm:px-6">
        {visible.map((warning) => {
          const id = String(warning._id);
          const isConfirming = confirmId === id;
          const isBusy = busyId === id;

          return (
            <li
              key={id}
              role="alert"
              className="flex flex-wrap items-start gap-x-3 gap-y-2 py-2.5"
            >
              <AlertTriangle
                className="mt-[3px] h-4 w-4 shrink-0 text-[var(--pv-dashboard-amber-icon)]"
                strokeWidth={1.9}
              />

              {/* Message (inline): Notice + text + time */}
              <p className="min-w-[12rem] flex-1 whitespace-pre-line break-words text-[13px] leading-5 text-ink">
                <span className="mr-1.5 font-semibold text-[var(--pv-dashboard-amber-text)]">
                  Notice:
                </span>
                {warning.message}
                <span className="ml-2 whitespace-nowrap text-[11px] text-ink3">
                  · {formatTimeAgo(warning.createdAt)}
                </span>
              </p>

              {/* Actions */}
              <div className="ml-auto flex shrink-0 items-center gap-1">
                {isAdmin ? (
                  isConfirming ? (
                    <>
                      <button
                        type="button"
                        onClick={() => removeWarning(warning._id)}
                        disabled={isBusy}
                        className={`inline-flex h-7 items-center gap-1 rounded-md border border-[var(--pv-dashboard-rose-border)] bg-rosebg px-2.5 text-[11px] font-semibold text-[var(--pv-dashboard-rose-text)] transition hover:border-[var(--pv-dashboard-rose-border-hover)] disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Check className="h-3 w-3" strokeWidth={2.4} />
                        )}
                        Confirm remove
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId("")}
                        disabled={isBusy}
                        className={`inline-flex h-7 items-center rounded-md px-2.5 text-[11px] font-medium text-ink2 transition hover:bg-card/60 hover:text-ink disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmId(id)}
                      disabled={Boolean(busyId)}
                      aria-label="Remove this warning"
                      title="Remove warning for everyone"
                      className={`inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-[11px] font-medium text-ink2 transition hover:bg-rosebg hover:text-[var(--pv-dashboard-rose-text)] disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
                    >
                      <Trash2 className="h-3 w-3" strokeWidth={1.8} />
                      Remove
                    </button>
                  )
                ) : null}

                <button
                  type="button"
                  onClick={() => dismiss(id)}
                  aria-label="Dismiss warning"
                  title="Dismiss for this tab"
                  className={`flex h-7 w-7 items-center justify-center rounded-md text-ink3 transition hover:bg-card/60 hover:text-ink ${focusRing}`}
                >
                  <X className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default WarningBanner;