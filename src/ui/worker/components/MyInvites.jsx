import { useContext, useState } from "react";
import { context } from "../../../context/context";
import {
  Mail,
  Check,
  X,
  Loader2,
  AlertCircle,
  Clock,
  Users,
  UserPlus,
  Send,
  BadgeCheck,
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

function MyInvites() {
  const {
    myInvitations,
    mySentInvitations,
    availableManagers,
    user,
    isLoading,
  } = useContext(context);
  const {
    handleAcceptInvite,
    handleRejectInvite,
    handleInviteManager,
  } = useInvitation();

  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(null); // { id, action } while the server answers

  if (isLoading) {
    return (
      <LoadingState
        message="Loading invites"
        subtext="Syncing your team invitations"
      />
    );
  }

  const incomingList = Array.isArray(myInvitations) ? myInvitations : [];
  const sentList = Array.isArray(mySentInvitations) ? mySentInvitations : [];
  const managersList = Array.isArray(availableManagers)
    ? availableManagers
    : [];

  const totalEntries = incomingList.length + sentList.length + managersList.length;

  const idOf = (ref) => String(ref?._id || ref || "");
  const currentManagerId = idOf(user?.managerId);
  const sentManagerIds = new Set(sentList.map((invite) => idOf(invite.managerId)));
  const incomingManagerIds = new Set(
    incomingList.map((invite) => idOf(invite.managerId))
  );

  const anyBusy = Boolean(busy);

  const run = async (invite, action, apiCall) => {
    setBusy({ id: invite._id, action });
    try {
      await apiCall(invite._id);
    } finally {
      setBusy(null);
    }
  };

  const handleAccept = (invite) => run(invite, "accept", handleAcceptInvite);
  const handleReject = (invite) => run(invite, "reject", handleRejectInvite);

  const handleInvite = async (manager) => {
    setBusy({ id: manager._id, action: "invite" });
    try {
      await handleInviteManager(manager._id);
    } finally {
      setBusy(null);
    }
  };

  // Newest first, and only what matches the search
  const text = search.trim().toLowerCase();
  const matchesManager = (manager) =>
    `${manager?.name || ""} ${manager?.email || ""}`
      .toLowerCase()
      .includes(text);

  const visibleIncoming = newestFirst(incomingList).filter((invite) =>
    matchesManager(invite.managerId || {})
  );
  const visibleSent = newestFirst(sentList).filter((invite) =>
    matchesManager(invite.managerId || {})
  );
  const visibleManagers = newestFirst(managersList).filter(matchesManager);

  const hasVisible =
    visibleIncoming.length > 0 ||
    visibleSent.length > 0 ||
    visibleManagers.length > 0;

  return (
    <div className="min-h-full p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-3xl">
        <PageHeader
          icon={Mail}
          title="My invites"
          subtitle="Managers who invited you, requests you sent, and managers you can invite to be your manager."
          count={incomingList.length + sentList.length}
          countLabel={
            incomingList.length + sentList.length === 1 ? "invite" : "invites"
          }
        />

        {totalEntries >= SEARCH_FROM && (
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Search by manager name or email"
          />
        )}

        {totalEntries === 0 ? (
          <EmptyState
            icon={Mail}
            title="No managers available yet"
            text="When a manager joins Proovix, they will show up here so you can invite them."
          />
        ) : !hasVisible ? (
          <EmptyState
            icon={Mail}
            title="No results found"
            text="Try a different manager name or email."
          />
        ) : (
          <div className="space-y-8">
            {/* Incoming invitations from managers */}
            {visibleIncoming.length > 0 && (
              <section aria-label="Invitations from managers">
                <div className="mb-3 flex items-center gap-2">
                  <Mail className="h-4 w-4 text-blue-600" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Invitations from managers
                  </h2>
                  <span className="rounded-full bg-blue-600/10 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                    {visibleIncoming.length}
                  </span>
                </div>

                <ul className="space-y-3">
                  {visibleIncoming.map((invite) => {
                    const manager = invite.managerId || {};
                    const name = manager.name || "Unknown manager";
                    const email = manager.email || "No email";
                    const status = invite.status || "pending";
                    const isPending = status === "pending";
                    const isBusy = busy?.id === invite._id;

                    return (
                      <li
                        key={invite._id}
                        className="overflow-hidden rounded-xl border border-slate-200 bg-[var(--color-white)] transition-colors hover:border-slate-300"
                      >
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-5">
                          <Avatar name={name} src={manager.avatar} tone="sky" />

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
                                Received {formatTimeAgo(invite.createdAt)}
                              </p>
                            )}
                          </div>

                          <StatusBadge status={status} />
                        </div>

                        {isPending && (
                          <div className="flex flex-col gap-3 border-t border-slate-200 bg-[var(--color-white)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                            <p className="flex items-center gap-2 text-xs text-slate-500">
                              <Users className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                              If you accept, you join {name}&apos;s team.
                            </p>

                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleReject(invite)}
                                disabled={anyBusy}
                                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-4 text-xs font-medium text-slate-500 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
                              >
                                {isBusy && busy.action === "reject" ? (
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
                                onClick={() => handleAccept(invite)}
                                disabled={anyBusy}
                                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
                              >
                                {isBusy && busy.action === "accept" ? (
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

            {/* Requests sent by this worker */}
            {visibleSent.length > 0 && (
              <section aria-label="Join requests sent to managers">
                <div className="mb-1.5 flex items-center gap-2">
                  <Send className="h-4 w-4 text-blue-600" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Sent requests
                  </h2>
                  <span className="rounded-full bg-slate-900/5 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                    {visibleSent.length}
                  </span>
                </div>
                <p className="mb-3 text-xs leading-relaxed text-slate-500">
                  Waiting for the manager to approve your request. If approved,
                  they become your manager.
                </p>

                <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-[var(--color-white)]">
                  {visibleSent.map((invite) => {
                    const manager = invite.managerId || {};
                    const name = manager.name || "Unknown manager";
                    const email = manager.email || "No email";

                    return (
                      <li
                        key={invite._id}
                        className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-5"
                      >
                        <Avatar name={name} src={manager.avatar} tone="sky" />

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

                        <StatusBadge status={invite.status || "pending"} />
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* Find managers to invite */}
            {visibleManagers.length > 0 && (
              <section aria-label="Managers you can invite">
                <div className="mb-1.5 flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-blue-600" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Find a manager
                  </h2>
                  <span className="rounded-full bg-blue-600/10 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                    {visibleManagers.length}
                  </span>
                </div>
                <p className="mb-3 text-xs leading-relaxed text-slate-500">
                  Send a request to any manager. Once they approve, they become
                  your manager.
                </p>

                <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-[var(--color-white)]">
                  {visibleManagers.map((manager) => {
                    const managerId = idOf(manager);
                    const isCurrentManager =
                      Boolean(currentManagerId) &&
                      currentManagerId === managerId;
                    const isRequestSent = sentManagerIds.has(managerId);
                    const hasIncoming = incomingManagerIds.has(managerId);
                    const name = manager.name || "Unknown manager";
                    const email = manager.email || "No email";
                    const isBusy =
                      busy?.id === manager._id && busy.action === "invite";

                    return (
                      <li
                        key={manager._id}
                        className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-5"
                      >
                        <Avatar name={name} src={manager.avatar} tone="sky" />

                        <div className="min-w-0 flex-1 basis-40">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {name}
                            </p>
                            {manager.isVerified && (
                              <BadgeCheck
                                className="h-4 w-4 shrink-0 text-blue-600"
                                aria-label="Verified"
                              />
                            )}
                          </div>
                          <p className="truncate text-xs text-slate-500">
                            {email}
                          </p>
                        </div>

                        {isCurrentManager ? (
                          <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 text-xs font-medium text-emerald-700">
                            <Check className="h-3.5 w-3.5" />
                            Your manager
                          </span>
                        ) : isRequestSent ? (
                          <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 text-xs font-medium text-amber-700">
                            <Clock className="h-3.5 w-3.5" />
                            Request sent
                          </span>
                        ) : hasIncoming ? (
                          <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-blue-500/25 bg-blue-600/10 px-3 text-xs font-medium text-blue-700">
                            <Mail className="h-3.5 w-3.5" />
                            Invite pending
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleInvite(manager)}
                            disabled={anyBusy}
                            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <UserPlus className="h-3.5 w-3.5" />
                            )}
                            {isBusy ? "Inviting..." : "Invite"}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </div>
        )}

        {busy && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2 rounded-lg border border-blue-500/20 bg-blue-600/5 px-3 py-2.5 text-xs text-blue-700"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>Updating your invitations...</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default MyInvites;
