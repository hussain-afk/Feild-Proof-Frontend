import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  Check,
  Clock3,
  Loader2,
  Megaphone,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";

import LoadingState from "../../LoadingState.jsx";
import { socket } from "../../../services/socket.js";
import { formatTimeAgo } from "../../../utils/inviteUtils.js";
import {
  Card,
  CardTitle,
  EmptyPanel,
  PageHead,
  Pill,
  btnGhost,
  btnIconSoft,
  btnPrimary,
  focusRing,
} from "../../DashboardKit.jsx";
import {
  createWarning,
  deleteWarning,
  getWarnings,
} from "../../../api/warning.api.js";

const MAX_MESSAGE_LENGTH = 500;
const ACTIVE_MS = 24 * 60 * 60 * 1000;

const TEMPLATES = [
  {
    label: "Maintenance",
    text: "Proovix will be under maintenance tonight from 11:00 PM to 11:30 PM. Please save your work before then.",
  },
  {
    label: "Service issue",
    text: "We are aware of a temporary service issue and our team is working on a fix. Please try again in a few minutes.",
  },
  {
    label: "Payment delay",
    text: "Manual payment approvals may take longer than usual today. Your plan will be activated as soon as it is approved.",
  },
];

// Warning created time + 24h TTL
const expiresAt = (warning) =>
  new Date(new Date(warning.createdAt).getTime() + ACTIVE_MS);

const expiryLabel = (warning) => {
  const when = expiresAt(warning);
  const sameDay = when.toDateString() === new Date().toDateString();

  return sameDay
    ? when.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : when.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
};

function Warnings() {
  const [warnings, setWarnings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmId, setConfirmId] = useState("");
  const [busyId, setBusyId] = useState("");

  const loadSeq = useRef(0);

  const load = useCallback(async ({ silent = false } = {}) => {
    const seq = ++loadSeq.current;

    if (silent) setRefreshing(true);

    try {
      const data = await getWarnings();
      if (seq !== loadSeq.current) return;

      setWarnings(Array.isArray(data?.warnings) ? data.warnings : []);
      setError("");
    } catch (loadError) {
      if (seq !== loadSeq.current) return;
      setError(loadError?.message || "Could not load warnings.");
    } finally {
      if (seq === loadSeq.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);

    return () => clearTimeout(timer);
  }, [load]);

  // Live sync — doosre admin tab se add/remove hote hi list refresh
  useEffect(() => {
    let timer;

    const reload = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        void load({ silent: true });
      }, 350);
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") reload();
    };

    socket.on("warnings:updated", reload);
    socket.on("connect", reload);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearTimeout(timer);
      socket.off("warnings:updated", reload);
      socket.off("connect", reload);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  const trimmed = message.trim();
  const canSubmit =
    !submitting && trimmed.length > 0 && trimmed.length <= MAX_MESSAGE_LENGTH;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);

    try {
      const data = await createWarning(trimmed);
      toast.success(data?.message || "Warning added successfully.");
      setMessage("");

      if (data?.warning) {
        setWarnings((prev) => [
          data.warning,
          ...prev.filter((warning) => warning._id !== data.warning._id),
        ]);
      } else {
        await load({ silent: true });
      }
    } catch (submitError) {
      toast.error(submitError?.message || "Could not add the warning.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (warning) => {
    if (!warning?._id) return;

    setBusyId(warning._id);

    try {
      const data = await deleteWarning(warning._id);
      toast.success(data?.message || "Warning removed.");
      setWarnings((prev) =>
        prev.filter((item) => item._id !== warning._id)
      );
      setConfirmId("");
    } catch (removeError) {
      toast.error(removeError?.message || "Could not remove the warning.");
    } finally {
      setBusyId("");
    }
  };

  if (loading) {
    return (
      <LoadingState
        message="Loading warnings"
        subtext="Checking active site-wide notices"
      />
    );
  }

  return (
    <div className="min-h-full w-full min-w-0 overflow-x-clip text-ink">
      <div className="mx-auto flex min-w-0 max-w-6xl flex-col gap-4 p-4 sm:px-6 sm:py-[22px]">
        <PageHead
          title="Warning messages"
          sub="Send a short notice to everyone on Proovix. Only admins can add or remove warnings; each warning disappears automatically after 24 hours."
        >
          <button
            type="button"
            onClick={() => load({ silent: true })}
            disabled={refreshing}
            aria-label="Refresh warnings"
            title="Refresh warnings"
            className={`${btnIconSoft} h-10 w-10 disabled:opacity-60`}
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              strokeWidth={1.8}
            />
          </button>
        </PageHead>

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-[14px] border border-[var(--pv-dashboard-rose-border)] bg-rosebg px-4 py-3 text-xs text-[var(--pv-dashboard-rose-text)]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Could not load warnings</p>
              <p className="mt-0.5 text-ink2">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => load({ silent: true })}
              className={`shrink-0 font-semibold underline underline-offset-4 ${focusRing}`}
            >
              Try again
            </button>
          </div>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.02fr)] lg:items-start">
          {/* Add warning */}
          <Card>
            <CardTitle
              title="Add a warning"
              sub="Shown at the bottom of every page for visitors, workers, managers and admins — instantly."
            />

            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-3 px-[18px] pb-[18px]"
            >
              <div className="flex flex-wrap gap-2">
                {TEMPLATES.map((template) => (
                  <button
                    key={template.label}
                    type="button"
                    disabled={submitting}
                    onClick={() => setMessage(template.text)}
                    className={`inline-flex h-8 items-center rounded-full border border-line bg-card px-3 text-[11px] font-medium text-ink2 transition hover:border-[var(--pv-dashboard-amber-border)] hover:bg-amberbg hover:text-ink disabled:opacity-50 ${focusRing}`}
                  >
                    {template.label}
                  </button>
                ))}
              </div>

              <label htmlFor="warning-message" className="sr-only">
                Warning message
              </label>
              <textarea
                id="warning-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={MAX_MESSAGE_LENGTH}
                rows={5}
                disabled={submitting}
                placeholder="Write a short, clear notice for everyone on Proovix..."
                className="w-full resize-y rounded-xl border border-line bg-card2/60 p-3.5 text-xs leading-6 text-ink placeholder:text-ink3 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15 disabled:opacity-60"
              />

              <div className="flex items-center justify-between gap-3 text-[11px] text-ink3">
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="h-3.5 w-3.5" strokeWidth={1.7} />
                  Auto-removes 24 hours after publishing
                </span>
                <span
                  className={`tabular-nums ${
                    message.length >= 470
                      ? "font-semibold text-[var(--pv-dashboard-amber-text)]"
                      : ""
                  }`}
                >
                  {message.length}/{MAX_MESSAGE_LENGTH}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-linesoft pt-3">
                <p className="max-w-[220px] text-[10.5px] leading-4 text-ink3">
                  Everyone can see warnings. Only admins can add or remove them.
                </p>
                <button
                  type="submit"
                  disabled={!canSubmit}
                  className={`${btnPrimary} h-10 px-4 text-xs`}
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Megaphone className="h-3.5 w-3.5" strokeWidth={1.9} />
                  )}
                  {submitting ? "Publishing..." : "Publish warning"}
                </button>
              </div>
            </form>
          </Card>

          {/* Active warnings */}
          <Card>
            <CardTitle
              title="Active warnings"
              sub={
                warnings.length
                  ? `${warnings.length} live now — newest first`
                  : "Nothing is being shown right now"
              }
              right={
                warnings.length ? (
                  <Pill tone="amber" dot>
                    {warnings.length} live
                  </Pill>
                ) : null
              }
            />

            {warnings.length === 0 ? (
              <div className="px-[14px] pb-[14px]">
                <EmptyPanel
                  icon={Megaphone}
                  title="No active warnings"
                  text="When you publish a warning, it appears immediately on every Proovix page and disappears automatically after 24 hours."
                />
              </div>
            ) : (
              <ul className="divide-y divide-linesoft border-t border-linesoft">
                {warnings.map((warning) => {
                  const id = warning._id;
                  const isConfirming = confirmId === id;
                  const isBusy = busyId === id;
                  const anyBusy = Boolean(busyId);

                  return (
                    <li
                      key={id}
                      className="flex flex-col gap-3 px-[18px] py-3.5 sm:flex-row sm:items-start"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-amberbg text-[var(--pv-dashboard-amber-icon)]">
                        <AlertTriangle className="h-4 w-4" strokeWidth={1.8} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="whitespace-pre-line break-words text-xs leading-5 text-ink">
                          {warning.message}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-ink3">
                          <span>Added {formatTimeAgo(warning.createdAt)}</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock3 className="h-3 w-3" strokeWidth={1.7} />
                            Auto-removes at {expiryLabel(warning)}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5 sm:pl-2">
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRemove(warning)}
                              disabled={isBusy}
                              className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-[9px] border border-[var(--pv-dashboard-rose-border)] bg-rosebg px-3 text-[11px] font-semibold text-[var(--pv-dashboard-rose-text)] transition hover:border-[var(--pv-dashboard-rose-border-hover)] disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
                              )}
                              Confirm remove
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmId("")}
                              disabled={isBusy}
                              className={`${btnGhost} h-8 px-2.5 text-[11px]`}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmId(id)}
                            disabled={anyBusy}
                            className={`inline-flex h-8 items-center gap-1.5 rounded-[9px] border border-line bg-card px-3 text-[11px] font-medium text-ink2 transition hover:border-[var(--pv-dashboard-rose-border)] hover:bg-rosebg hover:text-[var(--pv-dashboard-rose-text)] disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                            Remove
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="flex items-start gap-2 border-t border-linesoft px-[18px] py-3 text-[10.5px] leading-4 text-ink3">
              <ShieldCheck
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--pv-dashboard-sage-icon)]"
                strokeWidth={1.8}
              />
              Only admins can add or remove warnings. Workers, managers and
              visitors can only read them.
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default Warnings;
