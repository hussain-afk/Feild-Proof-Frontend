import { useContext, useState } from "react";
import { context } from "../../../context/context";
import {
  Send,
  Mail,
  Clock,
  X,
  Check,
  Loader2,
  UserPlus,
  Users,
} from "lucide-react";
import useInvitation from "../../../hooks/useInvitation";
import {
  Avatar,
  StatusBadge,
  PageHeader,
  EmptyState,
  SearchBox,
} from "../../Inviteparts";
import { formatTimeAgo, newestFirst } from "../../../utils/inviteUtils";
import LoadingState from "../../LoadingState.jsx";

// Show the search box only when the list is long
const SEARCH_FROM = 6;

function PendingInvites() {
  const { managerInvitations, managerReceivedInvitations, isLoading } =
    useContext(context);
  const { handleAcceptInvite, handleRejectInvite } = useInvitation();
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(null); // { id, action }

  if (isLoading) {
    return (
      <LoadingState
        message="Loading pending invites"
        subtext="Syncing your team invitations"
      />
    );
  }

  const sentList = Array.isArray(managerInvitations) ? managerInvitations : [];
  const receivedList = Array.isArray(managerReceivedInvitations)
    ? managerReceivedInvitations
    : [];
  const total = sentList.length + receivedList.length;

  const run = async (invite, action, apiCall) => {
    setBusy({ id: invite._id, action });
    try {
      await apiCall(invite._id);
    } finally {
      setBusy(null);
    }
  };

  // Newest first, and only what matches the search
  const text = search.trim().toLowerCase();

  const visibleReceived = newestFirst(receivedList).filter((invite) => {
    const worker = invite.workerId || {};
    return `${worker.name || ""} ${worker.email || ""}`
      .toLowerCase()
      .includes(text);
  });

  const visibleSent = newestFirst(sentList).filter((invite) => {
    const worker = invite.workerId || {};
    return `${worker.name || ""} ${worker.email || ""}`
      .toLowerCase()
      .includes(text);
  });

  return (
    <div className="min-h-full p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-3xl">
        <PageHeader
          icon={Send}
          title="Pending invites"
          subtitle="Join requests from workers and invites you sent. Approve a request to add that worker to your team."
          count={total}
          countLabel={total === 1 ? "invite" : "invites"}
        />

        {total === 0 ? (
          <EmptyState
            icon={Mail}
            title="No pending invites"
            text="When a worker asks to join your team, or you invite a worker, it will show up here until it is answered."
          />
        ) : (
          <>
            {total >= SEARCH_FROM && (
              <SearchBox
                value={search}
                onChange={setSearch}
                placeholder="Search by name or email"
              />
            )}

            {visibleReceived.length === 0 && visibleSent.length === 0 ? (
              <EmptyState
                icon={Mail}
                title="No invites found"
                text="Try a different name or email."
              />
            ) : (
              <div className="space-y-8">
                {/* Worker -> Manager join requests */}
                {visibleReceived.length > 0 && (
                  <section aria-label="Join requests from workers">
                    <div className="mb-1.5 flex items-center gap-2">
                      <UserPlus className="h-4 w-4 text-blue-600" />
                      <h2 className="text-sm font-semibold text-slate-900">
                        Join requests
                      </h2>
                      <span className="rounded-full bg-blue-600/10 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                        {visibleReceived.length}
                      </span>
                    </div>
                    <p className="mb-3 text-xs leading-relaxed text-slate-500">
                      Workers who want you as their manager. Accepting makes
                      them your worker, even if they already have a manager.
                    </p>

                    <ul className="space-y-3">
                      {visibleReceived.map((invite) => {
                        const worker = invite.workerId || {};
                        const name = worker.name || "Unknown worker";
                        const email = worker.email || "No email";
                        const status = invite.status || "pending";
                        const isPending = status === "pending";
                        const isBusy = busy?.id === invite._id;
                        const anyBusy = Boolean(busy);

                        return (
                          <li
                            key={invite._id}
                            className="overflow-hidden rounded-xl border border-slate-200 bg-[var(--color-white)] transition-colors hover:border-slate-300"
                          >
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-5">
                              <Avatar
                                name={name}
                                src={worker.avatar}
                                tone="amber"
                              />

                              <div className="min-w-0 flex-1 basis-48">
                                <p className="truncate text-sm font-medium text-slate-900">
                                  {name}
                                </p>
                                <p className="truncate text-xs text-slate-500">
                                  {email}
                                </p>
                                {invite.createdAt && (
                                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                    <Clock className="h-3 w-3" />
                                    Requested {formatTimeAgo(invite.createdAt)}
                                  </p>
                                )}
                              </div>

                              <StatusBadge status={status} />
                            </div>

                            {isPending && (
                              <div className="flex flex-col gap-3 border-t border-slate-200 bg-[var(--color-white)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                                <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-500">
                                  <Users className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                  Accept to add {name} to your team.
                                </p>

                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      run(invite, "reject", handleRejectInvite)
                                    }
                                    disabled={anyBusy}
                                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-4 text-xs font-medium text-slate-500 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
                                  >
                                    {isBusy &&
                                    busy.action === "reject" ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <X className="h-3.5 w-3.5" />
                                    )}
                                    {isBusy && busy.action === "reject"
                                      ? "Rejecting..."
                                      : "Reject"}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      run(invite, "accept", handleAcceptInvite)
                                    }
                                    disabled={anyBusy}
                                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
                                  >
                                    {isBusy &&
                                    busy.action === "accept" ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <Check className="h-3.5 w-3.5" />
                                    )}
                                    {isBusy && busy.action === "accept"
                                      ? "Accepting..."
                                      : "Accept"}
                                  </button>
                                </div>
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}

                {/* Manager -> Worker sent invites */}
                {visibleSent.length > 0 && (
                  <section aria-label="Sent invites waiting for workers">
                    <div className="mb-3 flex items-center gap-2">
                      <Send className="h-4 w-4 text-blue-600" />
                      <h2 className="text-sm font-semibold text-slate-900">
                        Sent invites
                      </h2>
                      <span className="rounded-full bg-slate-900/5 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        {visibleSent.length}
                      </span>
                    </div>

                    <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-[var(--color-white)]">
                      {visibleSent.map((invite) => {
                        const worker = invite.workerId || {};
                        const name = worker.name || "Unknown worker";
                        const email = worker.email || "No email";

                        return (
                          <li
                            key={invite._id}
                            className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 transition-colors hover:bg-slate-100 sm:px-5"
                          >
                            <Avatar
                              name={name}
                              src={worker.avatar}
                              tone="amber"
                            />

                            <div className="min-w-0 flex-1 basis-48">
                              <p className="truncate text-sm font-medium text-slate-900">
                                {name}
                              </p>
                              <p className="truncate text-xs text-slate-500">
                                {email}
                              </p>
                              {invite.createdAt && (
                                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                  <Clock className="h-3 w-3" />
                                  Sent {formatTimeAgo(invite.createdAt)}
                                </p>
                              )}
                            </div>

                            <StatusBadge
                              status={invite.status || "pending"}
                            />
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default PendingInvites;
