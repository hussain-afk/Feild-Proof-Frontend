import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertCircle,
  Bug,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  FilterX,
  Lightbulb,
  ListTodo,
  Loader2,
  Mail,
  RefreshCw,
  RotateCcw,
  Search,
  Ticket,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

import Modal from "../../Modal.jsx";
import LoadingState from "../../LoadingState.jsx";
import { socket } from "../../../services/socket.js";
import { formatTimeAgo } from "../../../utils/inviteUtils.js";
import {
  Card,
  EmptyPanel,
  PageHead,
  Pill,
  SoftBox,
  StatStrip,
  StatTile,
  btnGhost,
  btnIconSoft,
  btnPrimary,
  focusRing,
} from "../../DashboardKit.jsx";
import {
  deleteTicket,
  getTickets,
  resolveTicket,
} from "../../../api/ticket.api.js";

const LIMIT = 20;
const STALE_DAYS = 3;

const STATUS_TABS = [
  { id: "all", label: "All tickets", short: "All" },
  { id: "open", label: "Open", short: "Open" },
  { id: "resolved", label: "Resolved", short: "Resolved" },
];

const TYPE_FILTERS = [
  { id: "all", label: "All types", icon: null },
  { id: "Bug", label: "Bug", icon: Bug },
  { id: "Feature Request", label: "Feature", icon: Lightbulb },
  { id: "Task", label: "Task", icon: ListTodo },
];

const TYPE_TONES = {
  Bug: "rose",
  "Feature Request": "blue",
  Task: "sage",
};

const ROLE_LABELS = {
  worker: "Worker",
  manager: "Manager",
  admin: "Admin",
  pending_manager: "Pending manager",
};

const ROLE_TONES = {
  worker: "sage",
  manager: "blue",
  admin: "amber",
  pending_manager: "slate",
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const userOf = (ticket) => {
  const from = ticket?.fromUser;
  if (!from) return null;
  return typeof from === "object" ? from : { _id: from, name: "", email: "", role: "" };
};

const initialOf = (user) =>
  String(user?.name || user?.email || "?").trim().charAt(0).toUpperCase() || "?";

const previewOf = (ticket) =>
  String(ticket?.description || "")
    .replace(/\s+/g, " ")
    .trim();

const waitingDays = (ticket) => {
  if (!ticket || ticket.isResolved || !ticket.createdAt) return 0;
  const ms = Date.now() - new Date(ticket.createdAt).getTime();
  return Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 86400000) : 0;
};

const actionButton =
  "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-[8px] border border-line bg-card px-2.5 text-[11px] font-medium text-ink2 transition hover:bg-card2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-60";

/* ------------------------------------------------------------------ */
/* Small shared pieces                                                 */
/* ------------------------------------------------------------------ */

function Avatar({ user, size = "h-7 w-7 text-[11px]" }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-accentsoft font-semibold text-[var(--pv-dashboard-accent-strong)] ring-1 ring-line ${size}`}
    >
      {initialOf(user)}
    </span>
  );
}

function StatusBlock({ ticket }) {
  const days = waitingDays(ticket);

  return (
    <div className="flex flex-col items-start gap-1">
      <Pill tone={ticket.isResolved ? "sage" : "amber"} dot>
        {ticket.isResolved ? "Resolved" : "Open"}
      </Pill>
      {days >= STALE_DAYS ? (
        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--pv-dashboard-rose-text)]">
          <Clock className="h-3 w-3" strokeWidth={1.9} />
          Waiting {days} days
        </span>
      ) : null}
    </div>
  );
}

function RowActions({
  ticket,
  busyAction,
  onResolve,
  onView,
  compact = false,
  block = false,
}) {
  const isResolving = busyAction === `resolve:${ticket._id}`;
  const resolveLabel = ticket.isResolved ? "Reopen" : "Resolve";
  const labelClass = compact ? "hidden xl:inline" : "";
  const btn = `${actionButton} ${focusRing} ${block ? "h-9 flex-1" : ""}`;

  return (
    <div
      className={`flex items-center gap-1.5 ${
        block ? "w-full" : "justify-end"
      }`}
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => onResolve(ticket, !ticket.isResolved)}
        disabled={Boolean(busyAction)}
        aria-label={`${resolveLabel} ticket #${ticket.ticketNumber}`}
        title={resolveLabel}
        className={btn}
      >
        {isResolving ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : ticket.isResolved ? (
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.8} />
        ) : (
          <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.8} />
        )}
        <span className={labelClass}>{resolveLabel}</span>
      </button>

      <button
        type="button"
        onClick={() => onView(ticket)}
        aria-label={`View ticket #${ticket.ticketNumber}`}
        title="View"
        className={btn}
      >
        <Eye className="h-3.5 w-3.5" strokeWidth={1.8} />
        <span className={labelClass}>View</span>
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Ticket detail dialog                                                */
/* ------------------------------------------------------------------ */

function TicketDetail({
  ticket,
  busyAction,
  confirmingDelete,
  position,
  onPrev,
  onNext,
  onAskDelete,
  onDelete,
  onToggleResolved,
  onClose,
}) {
  const from = userOf(ticket);
  const isResolving = busyAction === `resolve:${ticket._id}`;
  const isDeleting = busyAction === `delete:${ticket._id}`;
  const anyBusy = Boolean(busyAction);
  const days = waitingDays(ticket);
  const [copied, setCopied] = useState(false);

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(String(ticket.ticketNumber));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Could not copy the ticket number.");
    }
  };

  const mailto = from?.email
    ? `mailto:${from.email}?subject=${encodeURIComponent(
        `Re: Ticket #${ticket.ticketNumber} – ${ticket.title || ""}`
      )}`
    : null;

  return (
    <Modal
      isOpen={Boolean(ticket)}
      onClose={() => {
        if (!anyBusy) onClose();
      }}
      title={`Ticket #${ticket.ticketNumber}`}
      subtitle={ticket.title}
      icon={Ticket}
      maxWidth="max-w-xl"
      footer={
        <div className="flex w-full flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {confirmingDelete ? (
              <button
                type="button"
                onClick={onDelete}
                disabled={anyBusy}
                className={`inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[9px] border border-rose-500/30 bg-rosebg px-3 sm:w-auto text-xs font-semibold text-[var(--pv-dashboard-rose-text)] transition hover:border-rose-500/50 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
              >
                {isDeleting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                )}
                Confirm delete
              </button>
            ) : (
              <button
                type="button"
                onClick={onAskDelete}
                disabled={anyBusy}
                className={`inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[9px] border border-line bg-card px-3 text-xs font-medium text-ink2 transition hover:border-rose-500/30 sm:w-auto hover:bg-rosebg hover:text-[var(--pv-dashboard-rose-text)] disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                Delete
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 [&>button:last-child]:basis-full sm:[&>button:last-child]:basis-auto">
            {mailto ? (
              <a href={mailto} className={`${btnGhost} h-9 flex-1 sm:flex-none`}>
                <Mail className="h-4 w-4" strokeWidth={1.8} />
                Email user
              </a>
            ) : null}

            <button
              type="button"
              onClick={onClose}
              disabled={anyBusy}
              className={`${btnGhost} h-9 flex-1 sm:flex-none`}
            >
              Close
            </button>

            <button
              type="button"
              onClick={onToggleResolved}
              disabled={anyBusy}
              className={`${btnPrimary} h-9 w-full sm:w-auto`}
            >
              {isResolving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : ticket.isResolved ? (
                <RotateCcw className="h-4 w-4" strokeWidth={1.8} />
              ) : (
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.8} />
              )}
              {ticket.isResolved ? "Reopen ticket" : "Mark as resolved"}
            </button>
          </div>
        </div>
      }
    >
      {position && position.total > 1 ? (
        <div className="mb-3 flex items-center justify-between rounded-[10px] border border-linesoft bg-card2/60 px-2 py-1">
          <button
            type="button"
            onClick={onPrev}
            disabled={anyBusy || position.index <= 0}
            aria-label="Previous ticket"
            className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-ink2 transition hover:bg-card hover:text-ink disabled:opacity-40 ${focusRing}`}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </button>
          <span className="text-[11px] tabular-nums text-ink3">
            {position.index + 1} of {position.total} on this page
          </span>
          <button
            type="button"
            onClick={onNext}
            disabled={anyBusy || position.index >= position.total - 1}
            aria-label="Next ticket"
            className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-ink2 transition hover:bg-card hover:text-ink disabled:opacity-40 ${focusRing}`}
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Pill tone={ticket.isResolved ? "sage" : "amber"} dot>
          {ticket.isResolved ? "Resolved" : "Open"}
        </Pill>
        <Pill tone={TYPE_TONES[ticket.ticketType] || "slate"}>
          {ticket.ticketType || "Task"}
        </Pill>
        {days >= STALE_DAYS ? (
          <Pill tone="rose">Waiting {days} days</Pill>
        ) : null}
        <span className="inline-flex items-center gap-1.5 text-[11px] text-ink3">
          <Clock className="h-3.5 w-3.5" strokeWidth={1.7} />
          Opened {formatTimeAgo(ticket.createdAt)}
        </span>
        <button
          type="button"
          onClick={copyNumber}
          className={`ml-auto inline-flex h-7 items-center gap-1 rounded-md border border-line bg-card px-2 text-[10.5px] font-medium text-ink2 transition hover:bg-card2 hover:text-ink ${focusRing}`}
        >
          {copied ? (
            <Check className="h-3 w-3" strokeWidth={2.4} />
          ) : (
            <Copy className="h-3 w-3" strokeWidth={1.8} />
          )}
          {copied ? "Copied" : `Copy #${ticket.ticketNumber}`}
        </button>
      </div>

      <SoftBox className="mt-4 p-4">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink3">
              <UserRound className="h-3.5 w-3.5" strokeWidth={1.7} />
              Opened by
            </dt>
            <dd className="mt-2 flex items-center gap-2.5">
              <Avatar user={from} size="h-9 w-9 text-xs" />
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold text-ink">
                  {from?.name || "Deleted user"}
                </span>
                {from?.email ? (
                  <span className="block truncate text-[11px] text-ink3">
                    {from.email}
                  </span>
                ) : null}
              </span>
            </dd>
            {from?.role ? (
              <dd className="mt-2">
                <Pill tone={ROLE_TONES[from.role] || "slate"}>
                  {ROLE_LABELS[from.role] || from.role}
                </Pill>
              </dd>
            ) : null}
          </div>

          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink3">
              <CalendarDays className="h-3.5 w-3.5" strokeWidth={1.7} />
              Created
            </dt>
            <dd className="mt-1.5 text-xs text-ink2">
              {formatDateTime(ticket.createdAt)}
            </dd>

            <dt className="mt-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink3">
              Last updated
            </dt>
            <dd className="mt-1 text-xs text-ink2">
              {formatDateTime(ticket.updatedAt || ticket.createdAt)}
            </dd>
          </div>
        </dl>
      </SoftBox>

      <div className="mt-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink3">
          Description
        </p>
        <div className="mt-1.5 max-h-[280px] overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-linesoft bg-card2 p-4 text-[12.5px] leading-relaxed text-ink2">
          {ticket.description || "No description provided."}
        </div>
      </div>

      {confirmingDelete ? (
        <p
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-[10px] border border-rose-500/25 bg-rosebg px-3 py-2.5 text-[11px] leading-relaxed text-[var(--pv-dashboard-rose-text)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            This ticket will be permanently deleted. Click “Confirm delete” to
            continue.
          </span>
        </p>
      ) : null}
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function Tickets() {
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({});
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [active, setActive] = useState(null);
  const [busyAction, setBusyAction] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("");
  const [newIds, setNewIds] = useState(() => new Set());

  const mounted = useRef(false);
  const seenIds = useRef(new Set());
  const newTimer = useRef(null);
  const searchRef = useRef(null);

  const load = useCallback(
    async ({ silent = false, fromSocket = false } = {}) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setError("");

      try {
        const data = await getTickets({
          status,
          type,
          search,
          page,
          limit: LIMIT,
        });

        const nextTotalPages = data.totalPages || 1;
        const nextItems = Array.isArray(data.items) ? data.items : [];

        // Highlight tickets that just arrived through the live socket update.
        if (fromSocket && seenIds.current.size) {
          const fresh = nextItems
            .filter((ticket) => !seenIds.current.has(ticket._id))
            .map((ticket) => ticket._id);

          if (fresh.length) {
            setNewIds(new Set(fresh));
            clearTimeout(newTimer.current);
            newTimer.current = setTimeout(() => setNewIds(new Set()), 10000);
          }
        }
        seenIds.current = new Set(nextItems.map((ticket) => ticket._id));

        setItems(nextItems);
        setCounts(data.counts || {});
        setTotal(data.total || 0);
        setTotalPages(nextTotalPages);
        setLastUpdated(new Date().toISOString());

        // Filters/mutations can empty the last page — step back to a valid page.
        if (page > nextTotalPages) {
          setPage(nextTotalPages);
        }
      } catch (loadError) {
        setError(
          loadError?.message || "Could not load tickets. Please try again."
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [page, search, status, type]
  );

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      load();
      return;
    }

    load({ silent: true });
  }, [load]);

  // New tickets or changes from another admin tab refresh the list live.
  useEffect(() => {
    const onTicketsUpdated = () => load({ silent: true, fromSocket: true });

    socket.on("tickets_updated", onTicketsUpdated);

    return () => {
      socket.off("tickets_updated", onTicketsUpdated);
    };
  }, [load]);

  // Debounced live search.
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim();
      if (next !== search) {
        setSearch(next);
        setPage(1);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput, search]);

  // Keep the open dialog in sync with refreshed list data.
  useEffect(() => {
    setActive((prev) =>
      prev ? items.find((ticket) => ticket._id === prev._id) || prev : prev
    );
  }, [items]);

  // Press "/" to jump to the search box.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey) return;
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (event.target?.isContentEditable) return;
      event.preventDefault();
      searchRef.current?.focus();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => () => clearTimeout(newTimer.current), []);

  const closeDialog = () => {
    setActive(null);
    setConfirmDelete(false);
  };

  const openTicket = (ticket) => {
    setConfirmDelete(false);
    setActive(ticket);
  };

  const clearFilters = () => {
    setStatus("all");
    setType("all");
    setSearchInput("");
    setSearch("");
    setPage(1);
  };

  const handleResolve = async (ticket, nextResolved) => {
    if (!ticket?._id) return;

    setBusyAction(`resolve:${ticket._id}`);

    try {
      const data = await resolveTicket(ticket._id, nextResolved);

      toast.success(
        data?.message ||
          (nextResolved ? "Ticket marked as resolved." : "Ticket reopened.")
      );

      if (active?._id === ticket._id) {
        if (data?.ticket) setActive(data.ticket);
        setConfirmDelete(false);
      }

      await load({ silent: true });
    } catch (resolveError) {
      toast.error(resolveError?.message || "Could not update the ticket.");
    } finally {
      setBusyAction("");
    }
  };

  const handleDelete = async (ticket) => {
    if (!ticket?._id) return;

    setBusyAction(`delete:${ticket._id}`);

    try {
      const data = await deleteTicket(ticket._id);

      toast.success(data?.message || "Ticket deleted.");
      closeDialog();
      await load({ silent: true });
    } catch (deleteError) {
      toast.error(deleteError?.message || "Could not delete the ticket.");
    } finally {
      setBusyAction("");
    }
  };

  if (isLoading) {
    return (
      <LoadingState
        message="Loading tickets"
        subtext="Support tickets opened by workers and managers"
      />
    );
  }

  const hasFilters = status !== "all" || type !== "all" || Boolean(search);
  const start = total === 0 ? 0 : (page - 1) * LIMIT + 1;
  const end = Math.min(page * LIMIT, total);
  const activeIndex = active
    ? items.findIndex((ticket) => ticket._id === active._id)
    : -1;

  const goTo = (offset) => {
    const next = items[activeIndex + offset];
    if (next) openTicket(next);
  };

  return (
    <div className="min-h-full w-full min-w-0 overflow-x-clip text-ink">
      <div className="mx-auto flex min-w-0 max-w-6xl flex-col gap-4 p-4 sm:px-6 sm:py-[22px]">
        <PageHead
          title="Support tickets"
          sub="Tickets opened by workers and managers. Review each one, then mark it resolved once it is handled."
        >
          {lastUpdated ? (
            <span className="hidden text-[11px] text-ink3 sm:inline">
              Updated {formatTimeAgo(lastUpdated)}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => load({ silent: true })}
            disabled={isRefreshing}
            aria-label="Refresh tickets"
            title="Refresh tickets"
            className={`${btnIconSoft} h-10 w-10 disabled:opacity-60`}
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
              strokeWidth={1.8}
            />
          </button>
        </PageHead>

        <StatStrip columns={3}>
          <StatTile
            icon={Ticket}
            label="Total tickets"
            value={Number(counts.all || 0)}
            hint="All time"
            tone="blue"
            active={status === "all"}
            onClick={() => {
              setStatus("all");
              setPage(1);
            }}
          />
          <StatTile
            icon={Clock}
            label="Open"
            value={Number(counts.open || 0)}
            hint="Needs attention"
            tone="amber"
            active={status === "open"}
            onClick={() => {
              setStatus("open");
              setPage(1);
            }}
          />
          <StatTile
            icon={CheckCircle2}
            label="Resolved"
            value={Number(counts.resolved || 0)}
            hint="Closed tickets"
            tone="sage"
            active={status === "resolved"}
            onClick={() => {
              setStatus("resolved");
              setPage(1);
            }}
          />
        </StatStrip>

        {/* Filters */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="inline-flex w-full rounded-[10px] border border-line bg-card p-1 lg:w-auto">
              {STATUS_TABS.map((tab) => {
                const tabCount = Number(counts[tab.id] || 0);

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setStatus(tab.id);
                      setPage(1);
                    }}
                    aria-pressed={status === tab.id}
                    className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition sm:px-3 lg:flex-none ${focusRing} ${
                      status === tab.id
                        ? "bg-card2 font-semibold text-ink shadow-[0_1px_2px_var(--pv-shadow-control)]"
                        : "text-ink3 hover:text-ink"
                    }`}
                  >
                    <span className="hidden sm:inline">{tab.label}</span>
                    <span className="sm:hidden">{tab.short}</span>
                    <span className="rounded-full bg-accentsoft px-1.5 py-px text-[10px] font-semibold tabular-nums text-[var(--pv-dashboard-accent-strong)]">
                      {tabCount}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink3" />
              <input
                ref={searchRef}
                type="text"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setSearchInput("");
                }}
                placeholder="Search ticket #, title or user"
                aria-label="Search tickets"
                className="h-10 w-full rounded-[10px] border border-line bg-card pl-9 pr-9 text-xs text-ink placeholder:text-ink3 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
              />
              {searchInput ? (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  aria-label="Clear search"
                  className={`absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-ink3 transition hover:bg-card2 hover:text-ink ${focusRing}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-line bg-card2 px-1.5 text-[10px] font-medium text-ink3 sm:block">
                  /
                </kbd>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {TYPE_FILTERS.map((option) => {
              const Icon = option.icon;
              const selected = type === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setType(option.id);
                    setPage(1);
                  }}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-medium transition ${focusRing} ${
                    selected
                      ? "border-accent/50 bg-accentsoft text-[var(--pv-dashboard-accent-strong)]"
                      : "border-line bg-card text-ink2 hover:bg-card2 hover:text-ink"
                  }`}
                >
                  {Icon ? <Icon className="h-3.5 w-3.5" strokeWidth={1.8} /> : null}
                  {option.label}
                </button>
              );
            })}

            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className={`ml-auto inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-medium text-ink3 transition hover:text-ink ${focusRing}`}
              >
                <FilterX className="h-3.5 w-3.5" strokeWidth={1.8} />
                Clear filters
              </button>
            ) : null}
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rosebg px-3.5 py-3 text-xs text-[var(--pv-dashboard-rose-text)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="flex-1">{error}</span>
            <button
              type="button"
              onClick={() => load({ silent: true })}
              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-semibold transition hover:opacity-70 ${focusRing}`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : null}

        <Card className="relative overflow-hidden">
          {isRefreshing ? (
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 z-10 h-0.5 animate-pulse bg-accent"
            />
          ) : null}

          {items.length === 0 ? (
            <div>
              <EmptyPanel
                icon={Ticket}
                title={
                  hasFilters ? "No tickets match your filters" : "No tickets yet"
                }
                text={
                  hasFilters
                    ? "Try a different status, type, or search term to find the ticket you are looking for."
                    : "When a worker or manager opens a support ticket, it will show up here for review."
                }
              />
              {hasFilters ? (
                <div className="-mt-2 flex justify-center pb-6">
                  <button
                    type="button"
                    onClick={clearFilters}
                    className={`${btnGhost} h-9`}
                  >
                    <FilterX className="h-4 w-4" strokeWidth={1.8} />
                    Clear filters
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              {/* Desktop / tablet table */}
              <div
                className={`hidden overflow-x-auto transition-opacity lg:block ${
                  isRefreshing ? "opacity-70" : ""
                }`}
              >
                <table className="fp-table w-full table-fixed">
                  <colgroup>
                    <col className="w-[36%] xl:w-[26%]" />
                    <col className="hidden w-[11%] xl:table-column" />
                    <col className="w-[20%] xl:w-[18%]" />
                    <col className="w-[14%] xl:w-[13%]" />
                    <col className="w-[14%]" />
                    <col className="w-[16%] xl:w-[18%]" />
                  </colgroup>
                  <thead>
                    <tr>
                      <th className="fp-th">Ticket</th>
                      <th className="fp-th hidden xl:table-cell">Type</th>
                      <th className="fp-th">From</th>
                      <th className="fp-th">Status</th>
                      <th className="fp-th">Created</th>
                      <th className="fp-th text-right">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {items.map((ticket) => {
                      const from = userOf(ticket);
                      const preview = previewOf(ticket);
                      const isNew = newIds.has(ticket._id);
                      const typeTone = TYPE_TONES[ticket.ticketType] || "slate";

                      return (
                        <tr
                          key={ticket._id}
                          onClick={() => openTicket(ticket)}
                          className={`cursor-pointer transition-colors hover:bg-card2/60 ${
                            isNew ? "bg-accentsoft/40" : ""
                          }`}
                        >
                          <td className="fp-td">
                            <div className="min-w-0">
                              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] font-semibold tabular-nums text-ink3">
                                #{ticket.ticketNumber}
                                {isNew ? <Pill tone="blue">New</Pill> : null}
                                <span className="xl:hidden">
                                  <Pill tone={typeTone}>
                                    {ticket.ticketType || "Task"}
                                  </Pill>
                                </span>
                              </p>
                              <p className="mt-0.5 truncate text-xs font-medium text-ink">
                                {ticket.title}
                              </p>
                              {preview ? (
                                <p className="mt-0.5 truncate text-[11px] text-ink3">
                                  {preview}
                                </p>
                              ) : null}
                            </div>
                          </td>

                          <td className="fp-td hidden xl:table-cell">
                            <Pill tone={typeTone}>
                              {ticket.ticketType || "Task"}
                            </Pill>
                          </td>

                          <td className="fp-td">
                            <div className="flex items-center gap-2.5">
                              <Avatar user={from} />
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-medium text-ink">
                                  {from?.name || "Deleted user"}
                                </p>
                                {from?.email ? (
                                  <p className="truncate text-[10.5px] text-ink3">
                                    {from.email}
                                  </p>
                                ) : null}
                              </div>
                            </div>
                          </td>

                          <td className="fp-td">
                            <StatusBlock ticket={ticket} />
                          </td>

                          <td className="fp-td">
                            <span className="block text-[11px] text-ink2">
                              {formatTimeAgo(ticket.createdAt)}
                            </span>
                            <span className="mt-0.5 hidden text-[10px] text-ink3 xl:block">
                              {formatDateTime(ticket.createdAt)}
                            </span>
                          </td>

                          <td className="fp-td">
                            <RowActions
                              compact
                              ticket={ticket}
                              busyAction={busyAction}
                              onResolve={handleResolve}
                              onView={openTicket}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <ul
                className={`divide-y divide-linesoft transition-opacity lg:hidden ${
                  isRefreshing ? "opacity-70" : ""
                }`}
              >
                {items.map((ticket) => {
                  const from = userOf(ticket);
                  const preview = previewOf(ticket);
                  const isNew = newIds.has(ticket._id);

                  return (
                    <li
                      key={ticket._id}
                      onClick={() => openTicket(ticket)}
                      className={`cursor-pointer p-4 ${
                        isNew ? "bg-accentsoft/40" : ""
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10.5px] font-semibold tabular-nums text-ink3">
                          #{ticket.ticketNumber}
                        </span>
                        <Pill tone={TYPE_TONES[ticket.ticketType] || "slate"}>
                          {ticket.ticketType || "Task"}
                        </Pill>
                        <Pill tone={ticket.isResolved ? "sage" : "amber"} dot>
                          {ticket.isResolved ? "Resolved" : "Open"}
                        </Pill>
                        {isNew ? <Pill tone="blue">New</Pill> : null}
                      </div>

                      <p className="mt-2 text-[13px] font-medium text-ink">
                        {ticket.title}
                      </p>
                      {preview ? (
                        <p className="mt-0.5 line-clamp-2 text-[11.5px] text-ink3">
                          {preview}
                        </p>
                      ) : null}

                      <div className="mt-3 flex items-center gap-2 text-[11px] text-ink3">
                        <Avatar user={from} size="h-6 w-6 text-[10px]" />
                        <span className="min-w-0 truncate font-medium text-ink2">
                          {from?.name || "Deleted user"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0">
                          {formatTimeAgo(ticket.createdAt)}
                        </span>
                      </div>

                      {waitingDays(ticket) >= STALE_DAYS ? (
                        <p className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-medium text-[var(--pv-dashboard-rose-text)]">
                          <Clock className="h-3 w-3" strokeWidth={1.9} />
                          Waiting {waitingDays(ticket)} days
                        </p>
                      ) : null}

                      <div className="mt-3">
                        <RowActions
                          block
                          ticket={ticket}
                          busyAction={busyAction}
                          onResolve={handleResolve}
                          onView={openTicket}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="flex flex-col items-center justify-between gap-2.5 border-t border-linesoft px-4 py-3 sm:flex-row sm:px-[18px]">
                <p className="text-[11px] text-ink3">
                  Showing{" "}
                  <span className="font-medium tabular-nums text-ink2">
                    {start}–{end}
                  </span>{" "}
                  of{" "}
                  <span className="font-medium tabular-nums text-ink2">
                    {total}
                  </span>{" "}
                  {total === 1 ? "ticket" : "tickets"}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1 || isRefreshing}
                    aria-label="Previous page"
                    className={`${btnGhost} h-8 px-2.5 text-[11px]`}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Previous
                  </button>

                  <span className="px-1 text-[11px] tabular-nums text-ink3">
                    Page {page} of {totalPages}
                  </span>

                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages || isRefreshing}
                    aria-label="Next page"
                    className={`${btnGhost} h-8 px-2.5 text-[11px]`}
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      {active ? (
        <TicketDetail
          ticket={active}
          busyAction={busyAction}
          confirmingDelete={confirmDelete}
          position={
            activeIndex >= 0
              ? { index: activeIndex, total: items.length }
              : null
          }
          onPrev={() => goTo(-1)}
          onNext={() => goTo(1)}
          onAskDelete={() => setConfirmDelete(true)}
          onDelete={() => handleDelete(active)}
          onToggleResolved={() => handleResolve(active, !active.isResolved)}
          onClose={closeDialog}
        />
      ) : null}
    </div>
  );
}

export default Tickets;