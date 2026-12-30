import { useCallback, useContext, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  Inbox,
  Link2,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  QrCode,
  RefreshCw,
  Sparkles,
} from "lucide-react";

import { context } from "../../../context/context.jsx";
import { socket } from "../../../services/socket.js";
import RequestQrPoster from "../components/RequestQrPoster.jsx";
import {
  getMyRequests,
  markRequestRead,
} from "../../../api/customerRequest.api.js";
import { formatTimeAgo } from "../../../utils/inviteUtils.js";
import {
  PageHead,
  Segmented,
  StatStrip,
  StatTile,
  btnGhost,
  focusRing,
} from "../../DashboardKit.jsx";

const initialsOf = (name) =>
  String(name || "?")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "?";

const fullDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const primaryButton = `inline-flex h-9 items-center justify-center gap-2 rounded-[9px] border border-btnborder bg-btn px-4 text-xs font-semibold text-[var(--pv-dashboard-button-text)] shadow-[0_1px_2px_var(--pv-shadow-button)] transition hover:bg-accentdeep disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;

// Empty / error / "all caught up" states share one layout
function StateBox({ icon: Icon, iconClass, title, text, children, dashed = true }) {
  return (
    <div
      className={`flex flex-col items-center rounded-[14px] border bg-card px-6 py-14 text-center ${
        dashed ? "border-dashed border-line" : "border-line"
      }`}
    >
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconClass}`}
      >
        <Icon className="h-5 w-5" strokeWidth={1.7} />
      </div>
      <p className="mt-4 font-display text-[15px] font-semibold text-ink">
        {title}
      </p>
      {text ? (
        <p className="mt-1 max-w-sm text-xs leading-5 text-ink3">{text}</p>
      ) : null}
      {children}
    </div>
  );
}

function RequestSkeleton() {
  return (
    <div className="animate-pulse rounded-[14px] border border-line bg-card p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 shrink-0 rounded-full bg-linesoft" />
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="h-4 w-32 rounded bg-linesoft" />
            <div className="h-3 w-16 rounded bg-linesoft" />
          </div>
          <div className="h-3 w-48 rounded bg-linesoft" />
          <div className="h-16 rounded-xl bg-card2" />
        </div>
      </div>
    </div>
  );
}

function CustomerRequests() {
  const { user } = useContext(context);

  const [requests, setRequests] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [markingId, setMarkingId] = useState(null);
  const [copied, setCopied] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [openIds, setOpenIds] = useState(() => new Set()); // jo requests khuli hain
  const [filter, setFilter] = useState("all");
  const [thisWeekCount, setThisWeekCount] = useState(0);

  const alive = useRef(true);

  const formLink = user?._id
    ? `${window.location.origin}/request/${user._id}`
    : "";

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setLoadError("");
    }

    try {
      const data = await getMyRequests();
      if (!alive.current) return;

      const list = Array.isArray(data?.requests) ? data.requests : [];
      const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

      setRequests(list);
      setThisWeekCount(
        list.filter((item) => {
          const time = new Date(item.createdAt || 0).getTime();
          return Number.isFinite(time) && time >= weekAgo;
        }).length
      );
      setUnreadCount(Number(data?.unreadCount) || 0);
      setLoadError("");
    } catch (error) {
      if (!alive.current) return;
      if (!silent) {
        setLoadError(error?.message || "Could not load requests.");
      }
    } finally {
      if (alive.current && !silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    const initialTimer = window.setTimeout(() => {
      void load();
    }, 0);

    const onNew = (payload) => {
      toast.success(
        payload?.name
          ? `New request from ${payload.name}`
          : "New customer request"
      );
      void load({ silent: true });
    };
    const onRead = () => void load({ silent: true });
    const onChanged = () => void load({ silent: true });

    socket.on("customer-request:new", onNew);
    socket.on("customer-request:read", onRead);
    socket.on("connect", onChanged);
    window.addEventListener("customer-requests:changed", onChanged);

    return () => {
      alive.current = false;
      window.clearTimeout(initialTimer);
      socket.off("customer-request:new", onNew);
      socket.off("customer-request:read", onRead);
      socket.off("connect", onChanged);
      window.removeEventListener("customer-requests:changed", onChanged);
    };
  }, [load]);

  const handleCopy = async () => {
    if (!formLink) return;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(formLink);
      } else {
        const area = document.createElement("textarea");
        area.value = formLink;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
      }

      setCopied(true);
      toast.success("Link copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Please copy the link manually.");
    }
  };

  const handleMarkRead = async (id) => {
    if (!id || markingId) return;

    const key = String(id);
    setMarkingId(key);

    try {
      const data = await markRequestRead(id);
      const updated = data?.request;

      setRequests((prev) =>
        prev.map((item) =>
          String(item._id) === key
            ? { ...item, ...(updated || {}), isRead: true }
            : item
        )
      );
      setUnreadCount((count) => Math.max(0, count - 1));
      window.dispatchEvent(new Event("customer-requests:changed"));
    } catch (error) {
      toast.error(error?.message || "Could not mark as read.");
    } finally {
      setMarkingId(null);
    }
  };

  // Request ko kholna / band karna
  const toggleOpen = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const whatsappUrl = formLink
    ? `https://wa.me/?text=${encodeURIComponent(
        `Hello! Please send your request using this form: ${formLink}`
      )}`
    : "#";

  const visibleRequests =
    filter === "unread"
      ? requests.filter((item) => !item.isRead)
      : requests;

  return (
    <div className="min-h-full p-4 text-ink sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl">
        <PageHead
          title="Customer requests"
          sub="Requests customers send through your public form. Use the details to create a task manually whenever you are ready."
        >
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className={btnGhost}
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Refresh
          </button>
        </PageHead>

        <StatStrip columns={3} className="mt-6">
          <StatTile
            icon={Inbox}
            tone="blue"
            label="Total requests"
            value={requests.length}
            hint="All time"
          />
          <StatTile
            icon={Sparkles}
            tone="amber"
            label="New"
            value={unreadCount}
            hint="Waiting to be read"
          />
          <StatTile
            icon={CalendarDays}
            tone="sage"
            label="This week"
            value={thisWeekCount}
            hint="Last 7 days"
          />
        </StatStrip>

        {/* Share card */}
        <section
          aria-label="Share your request form"
          className="mt-6 rounded-[14px] border border-line bg-card p-4 shadow-[0_1px_2px_var(--pv-shadow-hairline)] sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-accentsoft text-[var(--pv-dashboard-accent-icon)]">
                <Link2 className="h-[18px] w-[18px]" strokeWidth={1.8} />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-semibold text-ink">
                  Your request form
                </h2>
                <p className="mt-0.5 max-w-xl text-xs leading-5 text-ink3">
                  Share this link with customers. They do not need an account,
                  and their request lands right here.
                </p>
              </div>
            </div>

            {formLink && (
              <a
                href={formLink}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium text-ink2 transition hover:bg-card2 hover:text-ink ${focusRing}`}
              >
                Open form
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          {formLink && (
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                readOnly
                aria-label="Your customer request form link"
                value={formLink}
                onFocus={(event) => event.target.select()}
                className="h-10 min-w-0 flex-1 truncate rounded-[9px] border border-line bg-card2/60 px-3 text-xs text-ink2 outline-none focus:border-accent sm:text-[13px]"
              />

              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className={`${primaryButton} h-10 flex-1 sm:flex-none`}
                >
                  {copied ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  {copied ? "Copied" : "Copy link"}
                </button>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-[9px] border border-line bg-sagebg px-4 text-xs font-semibold text-[var(--pv-dashboard-sage-text)] transition hover:opacity-90 sm:flex-none ${focusRing}`}
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </a>

                <button
                  type="button"
                  onClick={() => setPosterOpen(true)}
                  className={`inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-[9px] border border-line bg-card px-4 text-xs font-semibold text-ink2 transition hover:bg-card2 hover:text-ink sm:flex-none ${focusRing}`}
                >
                  <QrCode className="h-4 w-4" />
                  QR poster
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Requests list */}
        <section aria-label="Customer requests" className="mt-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-[15px] font-semibold text-ink">
                Requests
              </h2>
              {unreadCount > 0 && (
                <span className="rounded-full bg-accentsoft px-2 py-0.5 text-[10.5px] font-semibold text-[var(--pv-dashboard-accent-strong)]">
                  {unreadCount} new
                </span>
              )}
            </div>

            <Segmented
              label="Filter requests"
              value={filter}
              onChange={setFilter}
              options={[
                { id: "all", label: `All (${requests.length})` },
                { id: "unread", label: `Unread (${unreadCount})` },
              ]}
            />
          </div>

          {loading ? (
            <div role="status" aria-live="polite" className="space-y-3">
              <span className="sr-only">Loading requests...</span>
              <RequestSkeleton />
              <RequestSkeleton />
              <RequestSkeleton />
            </div>
          ) : loadError ? (
            <div role="alert">
              <StateBox
                dashed={false}
                icon={AlertCircle}
                iconClass="bg-rosebg text-[var(--pv-dashboard-rose-text)]"
                title="Could not load requests"
                text={loadError}
              >
                <button
                  type="button"
                  onClick={() => void load()}
                  className={`${primaryButton} mt-4`}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Try again
                </button>
              </StateBox>
            </div>
          ) : requests.length === 0 ? (
            <StateBox
              icon={Inbox}
              iconClass="bg-accentsoft text-[var(--pv-dashboard-accent-icon)]"
              title="No requests yet"
              text="Share your form link above. New customer requests will appear here."
            />
          ) : visibleRequests.length === 0 ? (
            <StateBox
              icon={CheckCircle2}
              iconClass="bg-sagebg text-[var(--pv-dashboard-sage-icon)]"
              title="You're all caught up"
              text="There are no unread requests right now."
            />
          ) : (
            <ul className="space-y-3">
              {visibleRequests.map((request) => {
                const id = String(request._id);
                const isMarking = markingId === id;
                const unread = !request.isRead;
                const isOpen = openIds.has(id);
                const preview = String(request.message || "")
                  .replace(/\s+/g, " ")
                  .trim();

                return (
                  <li
                    key={id}
                    className={`overflow-hidden rounded-[14px] border bg-card transition ${
                      unread
                        ? "border-accent/40"
                        : "border-line hover:border-accent/25"
                    }`}
                  >
                    {/* Hamesha dikhne wali (band) row: click karo to khule / band ho */}
                    <button
                      type="button"
                      onClick={() => toggleOpen(id)}
                      aria-expanded={isOpen}
                      aria-controls={`request-${id}`}
                      className={`flex w-full items-start gap-3 p-4 text-left transition hover:bg-card2/40 sm:px-5 ${focusRing}`}
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-chip font-display text-sm font-semibold text-chiptext">
                        {initialsOf(request.name)}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="truncate font-display text-[15px] font-semibold text-ink">
                            {request.name || "Unknown customer"}
                          </span>

                          {unread ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-accentsoft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--pv-dashboard-accent-strong)]">
                              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                              New
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] text-ink3">
                              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--pv-dashboard-sage-icon)]" />
                              Read
                            </span>
                          )}

                          <span
                            title={fullDate(request.createdAt)}
                            className="ml-auto inline-flex shrink-0 items-center gap-1 text-[11px] text-ink3"
                          >
                            <Clock className="h-3 w-3" />
                            {formatTimeAgo(request.createdAt)}
                          </span>
                        </span>

                        {/* Band hone par message ki ek line ka preview */}
                        {!isOpen && preview && (
                          <span className="mt-1 block truncate text-xs text-ink3">
                            {preview}
                          </span>
                        )}
                      </span>

                      <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-ink3">
                        <span className="hidden sm:inline">
                          {isOpen ? "Hide" : "View"}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-300 ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </span>
                    </button>

                    {/* Khulne wala hissa */}
                    <div
                      id={`request-${id}`}
                      className={`grid transition-[grid-template-rows,visibility] duration-300 ease-out ${
                        isOpen
                          ? "visible grid-rows-[1fr]"
                          : "invisible grid-rows-[0fr]"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="border-t border-linesoft px-4 pb-4 pt-3 sm:pl-[72px] sm:pr-5">
                          {/* Contact details */}
                          {(request.phone || request.email) && (
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                              {request.phone && (
                                <a
                                  href={`tel:${request.phone}`}
                                  className={`inline-flex items-center gap-1.5 rounded text-ink2 transition hover:text-[var(--pv-dashboard-accent-strong)] ${focusRing}`}
                                >
                                  <Phone className="h-3.5 w-3.5 text-ink3" />
                                  {request.phone}
                                </a>
                              )}
                              {request.email && (
                                <a
                                  href={`mailto:${request.email}`}
                                  className={`inline-flex min-w-0 items-center gap-1.5 rounded text-ink2 transition hover:text-[var(--pv-dashboard-accent-strong)] ${focusRing}`}
                                >
                                  <Mail className="h-3.5 w-3.5 shrink-0 text-ink3" />
                                  <span className="truncate">{request.email}</span>
                                </a>
                              )}
                            </div>
                          )}

                          {/* Poora message */}
                          <p className="mt-3 whitespace-pre-line break-words rounded-xl bg-card2/60 px-3.5 py-3 text-[13px] leading-6 text-ink2">
                            {request.message}
                          </p>

                          {request.address && (
                            <p className="mt-2.5 flex items-start gap-1.5 text-xs leading-5 text-ink3">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                              <span className="break-words">{request.address}</span>
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] text-ink3">
                              <CalendarDays className="h-3.5 w-3.5" />
                              {fullDate(request.createdAt)}
                            </span>

                            {unread && (
                              <button
                                type="button"
                                onClick={() => void handleMarkRead(request._id)}
                                disabled={Boolean(markingId)}
                                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-[9px] border border-line bg-card px-3.5 text-xs font-medium text-ink2 transition hover:bg-card2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
                              >
                                {isMarking ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    Marking...
                                  </>
                                ) : (
                                  <>
                                    <Check className="h-3.5 w-3.5" />
                                    Mark as read
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <RequestQrPoster
        open={posterOpen}
        onClose={() => setPosterOpen(false)}
        formLink={formLink}
        businessName={user?.name || ""}
      />
    </div>
  );
}

export default CustomerRequests;