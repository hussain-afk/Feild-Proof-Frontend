import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Loader2,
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

const STATUS_TABS = [
  { id: "all", label: "All tickets" },
  { id: "open", label: "Open" },
  { id: "resolved", label: "Resolved" },
];

const TYPE_FILTERS = ["all", "Bug", "Feature Request", "Task"];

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

const actionButton =
  "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-[8px] border border-line bg-card px-2.5 text-[11px] font-medium text-ink2 transition hover:bg-card2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-60";

/* ------------------------------------------------------------------ */
/* Ticket detail dialog                                                */
/* ------------------------------------------------------------------ */

function TicketDetail({
  ticket,
  busyAction,
  confirmingDelete,
  onAskDelete,
  onDelete,
  onToggleResolved,
  onClose,
}) {
  const from = userOf(ticket);
  const isResolving = busyAction === `resolve:${ticket._id}`;
  const isDeleting = busyAction === `delete:${ticket._id}`;
  const anyBusy = Boolean(busyAction);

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
                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-[9px] border border-rose-500/30 bg-rosebg px-3 text-xs font-semibold text-[var(--pv-dashboard-rose-text)] transition hover:border-rose-500/50 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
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
                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-[9px] border border-line bg-card px-3 text-xs font-medium text-ink2 transition hover:border-rose-500/30 hover:bg-rosebg hover:text-[var(--pv-dashboard-rose-text)] disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                Delete
              </button>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={anyBusy}
              className={`${btnGhost} h-9`}
            >
              Close
            </button>

            <button
              type="button"
              onClick={onToggleResolved}
              disabled={anyBusy}
              className={`${btnPrimary} h-9`}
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
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone={ticket.isResolved ? "sage" : "amber"} dot>
          {ticket.isResolved ? "Resolved" : "Open"}
        </Pill>
        <Pill tone={TYPE_TONES[ticket.ticketType] || "slate"}>
          {ticket.ticketType || "Task"}
        </Pill>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-ink3">
          <Clock className="h-3.5 w-3.5" strokeWidth={1.7} />
          Opened {formatTimeAgo(ticket.createdAt)}
        </span>
      </div>

      <SoftBox className="mt-4 p-4">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink3">
              <UserRound className="h-3.5 w-3.5" strokeWidth={1.7} />
              Opened by
            </dt>
            <dd className="mt-1.5 truncate text-xs font-semibold text-ink">
              {from?.name || "Deleted user"}
            </dd>
            {from?.email ? (
              <dd className="truncate text-[11px] text-ink3">{from.email}</dd>
            ) : null}
            {from?.role ? (
              <dd className="mt-1.5">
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

  const mounted = useRef(false);

  const load = useCallback(
    async ({ silent = false } = {}) => {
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

        setItems(Array.isArray(data.items) ? data.items : []);
        setCounts(data.counts || {});
        setTotal(data.total || 0);
        setTotalPages(nextTotalPages);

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
    const onTicketsUpdated = () => load({ silent: true });

    socket.on("tickets_updated", onTicketsUpdated);

    return () => {
      socket.off("tickets_updated", onTicketsUpdated);
    };
  }, [load]);

  const closeDialog = () => {
    setActive(null);
    setConfirmDelete(false);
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

  return (
    <div className="min-h-full text-ink">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 p-4 sm:px-6 sm:py-[22px]">
        <PageHead
          title="Support tickets"
          sub="Tickets opened by workers and managers. Review each one, then mark it resolved once it is handled."
        >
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
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex w-full rounded-[10px] border border-line bg-card p-1 sm:w-auto">
            {STATUS_TABS.map((tab) => {
              const tabCount =
                tab.id === "all"
                  ? Number(counts.all || 0)
                  : Number(counts[tab.id] || 0);

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setStatus(tab.id);
                    setPage(1);
                  }}
                  aria-pressed={status === tab.id}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition sm:flex-none ${focusRing} ${
                    status === tab.id
                      ? "bg-card2 font-semibold text-ink shadow-[0_1px_2px_var(--pv-shadow-control)]"
                      : "text-ink3 hover:text-ink"
                  }`}
                >
                  {tab.label}
                  <span className="rounded-full bg-accentsoft px-1.5 py-px text-[10px] font-semibold tabular-nums text-[var(--pv-dashboard-accent-strong)]">
                    {tabCount}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              value={type}
              onChange={(event) => {
                setType(event.target.value);
                setPage(1);
              }}
              aria-label="Filter by ticket type"
              className="h-10 rounded-[10px] border border-line bg-card px-3 text-xs text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
            >
              {TYPE_FILTERS.map((option) => (
                <option key={option} value={option}>
                  {option === "all" ? "All types" : option}
                </option>
              ))}
            </select>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                setSearch(searchInput.trim());
                setPage(1);
              }}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink3" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Ticket #, title or user"
                  aria-label="Search tickets"
                  className="h-10 w-full rounded-[10px] border border-line bg-card pl-9 pr-3 text-xs text-ink placeholder:text-ink3 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15 sm:w-60"
                />
              </div>

              <button type="submit" className={`${btnGhost} h-10`}>
                Search
              </button>
            </form>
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
              className={`rounded p-0.5 transition hover:opacity-70 ${focusRing}`}
              aria-label="Retry loading tickets"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        <Card className="overflow-hidden">
          {items.length === 0 ? (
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
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="fp-table min-w-[860px]">
                  <thead>
                    <tr>
                      <th className="fp-th">Ticket</th>
                      <th className="fp-th">Type</th>
                      <th className="fp-th">From</th>
                      <th className="fp-th">Status</th>
                      <th className="fp-th">Created</th>
                      <th className="fp-th">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {items.map((ticket) => {
                      const from = userOf(ticket);
                      const isResolving =
                        busyAction === `resolve:${ticket._id}`;

                      return (
                        <tr
                          key={ticket._id}
                          className="transition-colors hover:bg-card2/60"
                        >
                          <td className="fp-td">
                            <p className="text-[10.5px] font-semibold tabular-nums text-ink3">
                              #{ticket.ticketNumber}
                            </p>
                            <p className="mt-0.5 max-w-[280px] truncate text-xs font-medium text-ink">
                              {ticket.title}
                            </p>
                          </td>

                          <td className="fp-td">
                            <Pill tone={TYPE_TONES[ticket.ticketType] || "slate"}>
                              {ticket.ticketType || "Task"}
                            </Pill>
                          </td>

                          <td className="fp-td">
                            <p className="max-w-[180px] truncate font-medium text-ink">
                              {from?.name || "Deleted user"}
                            </p>
                            {from?.email ? (
                              <p className="max-w-[180px] truncate text-[10.5px] text-ink3">
                                {from.email}
                              </p>
                            ) : null}
                          </td>

                          <td className="fp-td">
                            <Pill tone={ticket.isResolved ? "sage" : "amber"} dot>
                              {ticket.isResolved ? "Resolved" : "Open"}
                            </Pill>
                          </td>

                          <td className="fp-td whitespace-nowrap">
                            <span className="block text-[11px] text-ink2">
                              {formatTimeAgo(ticket.createdAt)}
                            </span>
                            <span className="mt-0.5 block text-[10px] text-ink3">
                              {formatDateTime(ticket.createdAt)}
                            </span>
                          </td>

                          <td className="fp-td">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  handleResolve(ticket, !ticket.isResolved)
                                }
                                disabled={Boolean(busyAction)}
                                className={actionButton}
                              >
                                {isResolving ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : ticket.isResolved ? (
                                  <RotateCcw
                                    className="h-3.5 w-3.5"
                                    strokeWidth={1.8}
                                  />
                                ) : (
                                  <CheckCircle2
                                    className="h-3.5 w-3.5"
                                    strokeWidth={1.8}
                                  />
                                )}
                                {ticket.isResolved ? "Reopen" : "Resolve"}
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDelete(false);
                                  setActive(ticket);
                                }}
                                className={actionButton}
                              >
                                <Eye
                                  className="h-3.5 w-3.5"
                                  strokeWidth={1.8}
                                />
                                View
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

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
          onAskDelete={() => setConfirmDelete(true)}
          onDelete={() => handleDelete(active)}
          onToggleResolved={() =>
            handleResolve(active, !active.isResolved)
          }
          onClose={closeDialog}
        />
      ) : null}
    </div>
  );
}

export default Tickets;
