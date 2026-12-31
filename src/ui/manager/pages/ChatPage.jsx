import { useContext, useMemo, useState } from "react";
import { ArrowLeft, MessageCircle, Search, Users, X } from "lucide-react";
import { context } from "../../../context/context.jsx";
import ChatPanel from "../../ChatPannel.jsx";
import { canUseChatPlan } from "../../../utils/PlanAccess.jsx";
import ChatLocked from "../../ChatLocked.jsx";

const AVATAR_COLORS = [
  "bg-blue-600/15 text-blue-700",
  "bg-emerald-500/15 text-emerald-700",
  "bg-violet-500/15 text-violet-700",
  "bg-amber-500/15 text-amber-700",
  "bg-rose-500/15 text-rose-700",
];

const colorFor = (key) => {
  let hash = 0;
  const str = String(key || "");
  for (let i = 0; i < str.length; i++) hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60";

function ManagerChatPage() {
  const { user, myWorkers, mySubscription } = useContext(context);
  const workers = useMemo(
    () => (Array.isArray(myWorkers) ? myWorkers : []),
    [myWorkers]
  );
  const [selectedId, setSelectedId] = useState(null);
  const [search, setSearch] = useState("");
  const chatOpen = canUseChatPlan(mySubscription);

  if (!chatOpen) return <ChatLocked isManager />;

  const selected = workers.find(
    (w) => String(w._id || w.id) === String(selectedId)
  );

  const text = search.trim().toLowerCase();
  const visibleWorkers = workers.filter((w) =>
    `${w.name || ""} ${w.email || ""}`.toLowerCase().includes(text)
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
      <header className="mb-6 flex items-center gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-blue-500/20 bg-blue-600/10 text-blue-700">
          <MessageCircle className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Chat
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Message your assigned workers
          </p>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        {/* Workers: on phones this hides once a chat is open */}
        <aside
          className={`flex-col overflow-hidden rounded-3xl border border-slate-200 bg-[var(--color-white)] lg:flex lg:h-[calc(100dvh-13rem)] lg:max-h-[720px] ${
            selectedId ? "hidden" : "flex"
          }`}
        >
          <div className="flex items-center justify-between px-4 pb-2 pt-4">
            <h2 className="text-sm font-semibold text-slate-900">Workers</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-500">
              {workers.length}
            </span>
          </div>

          {workers.length > 0 && (
            <div className="px-3 pb-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search workers"
                  aria-label="Search workers"
                  className="h-10 w-full rounded-full border border-slate-200 bg-[var(--color-white)] pl-10 pr-9 text-sm text-slate-900 outline-none transition placeholder:text-slate-500 hover:border-slate-300 focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/15"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          <ul className="min-h-0 max-h-[60vh] flex-1 space-y-0.5 overflow-y-auto border-t border-slate-200 p-2 [scrollbar-color:var(--pv-dashboard-scrollbar-soft)_transparent] [scrollbar-width:thin] lg:max-h-none">
            {workers.length === 0 ? (
              <li className="flex flex-col items-center px-4 py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
                  <Users className="h-5 w-5 text-slate-500" />
                </div>
                <p className="mt-3 text-sm font-medium text-slate-400">
                  No workers yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Invited workers will appear here.
                </p>
              </li>
            ) : visibleWorkers.length === 0 ? (
              <li className="px-4 py-10 text-center text-sm text-slate-500">
                No workers match your search
              </li>
            ) : (
              visibleWorkers.map((w) => {
                const id = w._id || w.id;
                const active = String(id) === String(selectedId);
                const onLeave = Boolean(w.onLeaveNow);
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => !onLeave && setSelectedId(id)}
                      disabled={onLeave}
                      aria-current={active ? "true" : undefined}
                      className={`relative flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${focusRing} ${
                        onLeave
                          ? "cursor-not-allowed opacity-60"
                          : active
                            ? "bg-blue-600/10 ring-1 ring-inset ring-blue-500/20"
                            : "hover:bg-slate-100"
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${colorFor(id)}`}
                      >
                        {w.avatar ? (
                          <img
                            src={w.avatar}
                            alt={`${w.name || "Worker"} avatar`}
                            className="h-full w-full rounded-2xl object-cover"
                          />
                        ) : (
                          (w.name || "?").charAt(0).toUpperCase()
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block truncate text-sm font-medium ${
                            active ? "text-blue-700" : "text-slate-800"
                          }`}
                        >
                          {w.name || "Worker"}
                        </span>
                        <span className="block truncate text-xs text-slate-500">
                          {w.email || ""}
                        </span>
                      </span>
                      {onLeave && (
                        <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                          On Leave
                        </span>
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </aside>

        {/* Chat */}
        {selectedId ? (
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className={`mb-3 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-[var(--color-white)] px-4 py-2 text-sm font-medium text-slate-400 transition hover:bg-slate-100 lg:hidden ${focusRing}`}
            >
              <ArrowLeft className="h-4 w-4" />
              All workers
            </button>
            <div className="h-[calc(100dvh-15rem)] min-h-[420px] lg:h-[calc(100dvh-13rem)] lg:max-h-[720px]">
              <ChatPanel
                otherUserId={selectedId}
                otherName={selected?.name}
                otherAvatar={selected?.avatar || selected?.profilePic}
                myUserId={user?._id || user?.id}
              />
            </div>
          </div>
        ) : (
          <div className="hidden min-h-[420px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-[var(--color-white)] px-6 text-center lg:flex lg:h-[calc(100dvh-13rem)] lg:max-h-[720px]">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
              <MessageCircle className="h-7 w-7 text-slate-500" />
            </div>
            <p className="text-sm font-medium text-slate-400">
              Select a worker to open chat
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Your conversation will show up here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default ManagerChatPage;