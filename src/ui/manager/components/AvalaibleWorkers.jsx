import { useContext, useState } from "react";
import { context } from "../../../context/context";
import {
  BadgeCheck,
  CalendarDays,
  LayoutGrid,
  List,
  Loader2,
  Mail,
  Phone,
  Search,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import useInvitation from "../../../hooks/useInvitation";
import LoadingState from "../../LoadingState.jsx";
import { StatStrip, StatTile } from "../../DashboardKit.jsx";

// "Ali Khan" -> "AK"
const getInitials = (name) =>
  (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

// 2026-10-20 -> "5 days ago"
const timeAgo = (date) => {
  if (!date) return "";

  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86400000);

  if (Number.isNaN(days)) return "";
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  if (days < 365) return `${Math.floor(days / 30)} month${Math.floor(days / 30) > 1 ? "s" : ""} ago`;
  return `${Math.floor(days / 365)} year${Math.floor(days / 365) > 1 ? "s" : ""} ago`;
};

// Registered in the last 7 days
const isNewWorker = (date) => {
  if (!date) return false;
  const days = (Date.now() - new Date(date).getTime()) / 86400000;
  return Number.isFinite(days) && days <= 7;
};

// Every worker gets a steady colour, picked from their id/name
const AVATAR_COLORS = [
  "bg-blue-600/15 text-blue-700",
  "bg-emerald-500/15 text-emerald-700",
  "bg-violet-500/15 text-violet-700",
  "bg-amber-500/15 text-amber-700",
  "bg-rose-500/15 text-rose-700",
];

const colorFor = (worker) => {
  const key = String(worker._id || worker.name || "");
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--pv-marketing-page)]";

function WorkerAvatar({ worker, size = "h-14 w-14" }) {
  return worker.avatar ? (
    <img
      src={worker.avatar}
      alt={worker.name}
      className={`${size} shrink-0 rounded-full object-cover`}
    />
  ) : (
    <div
      className={`${size} flex shrink-0 items-center justify-center rounded-full text-base font-semibold ${colorFor(worker)}`}
    >
      {getInitials(worker.name)}
    </div>
  );
}

function InviteButton({ worker, onInvite, compact, loading, disabled }) {
  return (
    <button
      type="button"
      onClick={() => onInvite(worker)}
      disabled={disabled}
      aria-label={`Invite ${worker.name || "worker"}`}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-medium text-white transition hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${focusRing} ${
        compact ? "h-9 px-4" : "h-11 w-full px-4"
      }`}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <UserPlus className="h-4 w-4" />
      )}
      {loading
        ? "Sending..."
        : compact
          ? "Invite"
          : "Invite to my team"}
    </button>
  );
}

function WorkerName({ worker }) {
  return (
    <div className="flex items-center gap-2">
      <p className="truncate text-[15px] font-semibold text-slate-900">
        {worker.name || "No name"}
      </p>
      {worker.isVerified && (
        <BadgeCheck
          className="h-4 w-4 shrink-0 text-blue-600"
          aria-label="Verified"
        />
      )}
      {isNewWorker(worker.createdAt) && (
        <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
          New
        </span>
      )}
    </div>
  );
}

function AvalaibleWorkers() {
  const { availableWorkers, isLoading } = useContext(context);
  const { handleInviteWorker } = useInvitation();

  const [search, setSearch] = useState("");
  const [view, setView] = useState("grid");
  const [invitingId, setInvitingId] = useState(null);

  if (isLoading) {
    return (
      <LoadingState
        message="Loading available workers"
        subtext="Finding workers for your team"
      />
    );
  }

  // API kabhi array deti hai, kabhi { workers: [...] }
  const list = Array.isArray(availableWorkers)
    ? availableWorkers
    : availableWorkers?.workers || [];

  const handleInvite = async (worker) => {
    if (!worker?._id || invitingId) return;

    setInvitingId(worker._id);

    try {
      await handleInviteWorker(worker._id);
    } finally {
      setInvitingId(null);
    }
  };

  // Search sirf screen par list chhoti karti hai (koi API call nahi)
  const text = search.trim().toLowerCase();
  const visibleList = list.filter((worker) =>
    `${worker.name || ""} ${worker.email || ""}`.toLowerCase().includes(text)
  );

  const newCount = list.filter((w) => isNewWorker(w.createdAt)).length;

  return (
    <div className="min-h-full p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl">
        {/* ================= Header ================= */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Available workers
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-6 text-slate-500">
              Workers with no manager yet. Send an invite to add them to your
              team.
            </p>
          </div>

        </header>

        <StatStrip columns={2} className="mt-6">
          <StatTile
            icon={Users}
            tone="blue"
            label="Available"
            value={list.length}
            hint="Workers without a team"
          />
          <StatTile
            icon={Sparkles}
            tone="sage"
            label="New this week"
            value={newCount}
            hint="Joined in the last 7 days"
          />
        </StatStrip>

        {list.length === 0 ? (
          /* ================= Nobody available ================= */
          <div className="mt-8 flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-[var(--color-white)] px-6 py-20 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
              <Users className="h-7 w-7 text-slate-500" />
            </div>
            <p className="text-base font-medium text-slate-800">
              No available workers
            </p>
            <p className="mt-1.5 max-w-sm text-sm leading-6 text-slate-500">
              When someone registers without a team, they will show up here.
            </p>
          </div>
        ) : (
          <>
            {/* ================= Toolbar ================= */}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full sm:w-96">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name or email"
                  aria-label="Search available workers"
                  className="h-11 w-full rounded-full border border-slate-200 bg-[var(--color-white)] pl-11 pr-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-500 hover:border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <p className="text-xs text-slate-500">
                  Showing {visibleList.length} of {list.length}
                </p>
                <div className="flex rounded-full border border-slate-200 bg-[var(--color-white)] p-1">
                  {[
                    { key: "grid", icon: LayoutGrid, label: "Grid view" },
                    { key: "list", icon: List, label: "List view" },
                  ].map(({ key, icon: Icon, label }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setView(key)}
                      aria-label={label}
                      aria-pressed={view === key}
                      className={`flex h-8 w-8 items-center justify-center rounded-full transition ${focusRing} ${
                        view === key
                          ? "bg-blue-600/15 text-blue-700"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {visibleList.length === 0 ? (
              /* ================= Search found nothing ================= */
              <div className="mt-6 flex flex-col items-center rounded-3xl border border-slate-200 bg-[var(--color-white)] px-6 py-14 text-center">
                <Search className="mb-3 h-7 w-7 text-slate-500" />
                <p className="text-sm font-medium text-slate-800">
                  No workers match your search
                </p>
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="mt-3 text-sm font-medium text-blue-600 transition hover:text-blue-700"
                >
                  Clear search
                </button>
              </div>
            ) : view === "grid" ? (
              /* ================= Grid view ================= */
              <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visibleList.map((worker) => (
                  <li
                    key={worker._id}
                    className="flex flex-col rounded-3xl border border-slate-200 bg-[var(--color-white)] p-5 transition hover:border-slate-300"
                  >
                    <div className="flex items-center gap-4">
                      <WorkerAvatar worker={worker} />
                      <div className="min-w-0 flex-1">
                        <WorkerName worker={worker} />
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                          <Mail className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {worker.email || "No email"}
                          </span>
                        </p>
                      </div>
                    </div>

                    {(worker.phone || worker.createdAt) && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {worker.phone && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-white)] px-3 py-1.5 text-xs text-slate-400">
                            <Phone className="h-3.5 w-3.5 text-slate-500" />
                            {worker.phone}
                          </span>
                        )}
                        {worker.createdAt && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-white)] px-3 py-1.5 text-xs text-slate-400">
                            <CalendarDays className="h-3.5 w-3.5 text-slate-500" />
                            {timeAgo(worker.createdAt)}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="mt-5 flex-1" />
                    <InviteButton
                      worker={worker}
                      onInvite={handleInvite}
                      loading={invitingId === worker._id}
                      disabled={Boolean(invitingId)}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              /* ================= List view ================= */
              <ul className="mt-5 divide-y divide-slate-200 overflow-hidden rounded-3xl border border-slate-200 bg-[var(--color-white)]">
                {visibleList.map((worker) => (
                  <li
                    key={worker._id}
                    className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4 transition hover:bg-[var(--color-white)]"
                  >
                    <WorkerAvatar worker={worker} size="h-11 w-11" />

                    <div className="min-w-0 flex-1 basis-48">
                      <WorkerName worker={worker} />
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {worker.email || "No email"}
                      </p>
                    </div>

                    <div className="hidden min-w-[130px] text-xs text-slate-500 md:block">
                      {worker.phone || "No phone"}
                    </div>
                    <div className="hidden min-w-[110px] text-xs text-slate-500 md:block">
                      {worker.createdAt ? timeAgo(worker.createdAt) : ""}
                    </div>

                    <InviteButton
                      worker={worker}
                      onInvite={handleInvite}
                      compact
                      loading={invitingId === worker._id}
                      disabled={Boolean(invitingId)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default AvalaibleWorkers;