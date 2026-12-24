import {
  Fragment,
  Suspense,
  useContext,
  useMemo,
  useState,
} from "react";
import {
  Activity,
  Search,
  X,
  RefreshCw,
  ArrowDownUp,
} from "lucide-react";
import { context } from "../../../context/context.jsx";
import LoadingState from "../../LoadingState.jsx";
import { lazyWithRetry } from "../../../utils/LazyWithRetry.jsx";
import {
  btnPrimary,
  btnGhost,
  inputSoft,
  focusRing,
  displayName,
  greetingWord,
  Card,
  PageHead,
  Pill,
} from "../../DashboardKit.jsx";

/* ------------------------------------------------------------------ */
/* Settings                                                             */
/* ------------------------------------------------------------------ */

// Charts (recharts) are heavy, so they load as a separate chunk.
const DashboardCharts = lazyWithRetry(() =>
  import("./DashboardCharts.jsx")
);

// Render the activity table in pages so thousands of rows never hit the DOM.
const ROW_PAGE = 100;

const FILTERS = [
  { id: "all", label: "All" },
  { id: "today", label: "Today" },
  { id: "week", label: "Last 7 days" },
];

function ChartsSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <div className="h-[86px] animate-pulse rounded-[14px] border border-line bg-card" />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.62fr_1fr]">
        <div className="h-[272px] animate-pulse rounded-[14px] border border-line bg-card" />
        <div className="h-[272px] animate-pulse rounded-[14px] border border-line bg-card" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="h-[272px] animate-pulse rounded-[14px] border border-line bg-card md:last:col-span-2 xl:last:col-span-1"
          />
        ))}
      </div>
    </div>
  );
}

// Muted activity tones (soft mockup palette)
const FEED_META = {
  login: { label: "Login", tone: "sage", color: "var(--pv-dashboard-chart-sage)" },
  logout: { label: "Logout", tone: "slate", color: "var(--pv-dashboard-chart-slate)" },
  register: { label: "Registration", tone: "blue", color: "var(--pv-dashboard-chart-blue)" },
  create: { label: "Created", tone: "sage", color: "var(--pv-dashboard-chart-sage)" },
  update: { label: "Updated", tone: "amber", color: "var(--pv-dashboard-chart-amber)" },
  delete: { label: "Deleted", tone: "rose", color: "var(--pv-dashboard-chart-rose)" },
  checkin: { label: "Check-in", tone: "blue", color: "var(--pv-dashboard-chart-blue)" },
  checkout: { label: "Check-out", tone: "blue", color: "var(--pv-dashboard-chart-blue)" },
  approve: { label: "Approved", tone: "sage", color: "var(--pv-dashboard-chart-sage)" },
  reject: { label: "Rejected", tone: "rose", color: "var(--pv-dashboard-chart-rose)" },
  ban: { label: "Banned", tone: "rose", color: "var(--pv-dashboard-chart-rose)" },
  unban: { label: "Unbanned", tone: "sage", color: "var(--pv-dashboard-chart-sage)" },
  assign: { label: "Assigned", tone: "blue", color: "var(--pv-dashboard-chart-blue)" },
  invite: { label: "Invitation", tone: "amber", color: "var(--pv-dashboard-chart-amber)" },
  other: { label: "Activity", tone: "slate", color: "var(--pv-dashboard-chart-slate)" },
};

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

// Detect activity type from backend message
const getType = (message = "") => {
  const text = String(message).toLowerCase();

  // Login / Logout
  if (
    /log(?:ged)?[\s_-]*out|logout|sign(?:ed)?[\s_-]*out/.test(text)
  ) {
    return "logout";
  }

  if (
    /log(?:ged)?[\s_-]*in|login|sign(?:ed)?[\s_-]*in/.test(text)
  ) {
    return "login";
  }

  // Check-in / Check-out
  if (/check[\s_-]*out|checked[\s_-]*out/.test(text)) {
    return "checkout";
  }

  if (/check[\s_-]*in|checked[\s_-]*in/.test(text)) {
    return "checkin";
  }

  // Approval / Rejection
  if (/reject|declin/.test(text)) return "reject";
  if (/approv|accept/.test(text)) return "approve";

  // Account actions
  if (/unban|unblock/.test(text)) return "unban";
  if (/ban|suspend/.test(text)) return "ban";
  if (/invit/.test(text)) return "invite";
  if (/regist|sign[\s_-]*up/.test(text)) return "register";

  // Task actions
  if (/assign/.test(text)) return "assign";
  if (/delet|remov/.test(text)) return "delete";
  if (/creat|add/.test(text)) return "create";
  if (/updat|edit|chang/.test(text)) return "update";

  return "other";
};

const startOfDay = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const dayDiff = (date) =>
  Math.round(
    (startOfDay(new Date()) - startOfDay(new Date(date))) /
      (1000 * 60 * 60 * 24)
  );

const matchesFilter = (date, filter) => {
  if (filter === "all") return true;
  if (!date) return false;

  if (filter === "today") return dayDiff(date) === 0;

  return dayDiff(date) >= 0 && dayDiff(date) < 7;
};

const formatTimeAgo = (date) => {
  if (!date) return "Unknown";

  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (seconds < 60) return "Just now";

  if (minutes < 60)
    return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;

  if (hours < 24)
    return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;

  const days = dayDiff(date);

  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;

  return new Date(date).toLocaleDateString();
};

const formatTime = (date) =>
  date
    ? new Date(date).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "N/A";

const getDayLabel = (date) => {
  if (!date) return "Unknown date";

  const days = dayDiff(date);

  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";

  return new Date(date).toLocaleDateString("en-US", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const groupByDay = (list) => {
  const groups = [];

  list.forEach((info) => {
    const label = getDayLabel(info.createdAt);
    const last = groups[groups.length - 1];

    if (last && last.label === label) {
      last.items.push(info);
    } else {
      groups.push({ label, items: [info] });
    }
  });

  return groups;
};

/* ------------------------------------------------------------------ */
/* Small pieces                                                         */
/* ------------------------------------------------------------------ */

function Highlight({ text, term }) {
  const start = term ? text.toLowerCase().indexOf(term) : -1;

  if (start === -1) return text;

  const end = start + term.length;

  return (
    <>
      {text.slice(0, start)}

      <mark className="rounded-[3px] bg-accentsoft px-0.5 text-ink">
        {text.slice(start, end)}
      </mark>

      {text.slice(end)}
    </>
  );
}

function FeedRow({ info, term }) {
  const type = getType(info.message);
  const meta = FEED_META[type] || FEED_META.other;

  return (
    <tr className="transition-colors hover:bg-card2/60">
      <td className="fp-td">
        <div className="flex items-start gap-2.5">
          <span
            aria-hidden="true"
            className="mt-[6px] h-[7px] w-[7px] shrink-0 rounded-full"
            style={{ background: meta.color }}
          />
          <div className="min-w-0">
            <p className="break-words text-[11.5px] leading-relaxed text-ink">
              <Highlight text={info.message || "Unknown activity"} term={term} />
            </p>
            <span className="mt-1 inline-flex sm:hidden">
              <Pill tone={meta.tone}>{meta.label}</Pill>
            </span>
          </div>
        </div>
      </td>

      <td className="fp-td hidden sm:table-cell">
        <Pill tone={meta.tone}>{meta.label}</Pill>
      </td>

      <td className="fp-td whitespace-nowrap text-right">
        <span className="block text-[11px] tabular-nums text-ink2">
          {formatTimeAgo(info.createdAt)}
        </span>
        <span className="mt-0.5 block text-[10px] tabular-nums text-ink3">
          {formatTime(info.createdAt)}
        </span>
      </td>
    </tr>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */

const Home = () => {
  const { adminInfos, refresh, isLoading, user } = useContext(context);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [newestFirst, setNewestFirst] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  // Query key ke saath page limit rakhi hai taake search/filter/sort
  // badalne par dobara pehle page se rows dikhein (effect ke baghair).
  const [pageState, setPageState] = useState({ key: "", limit: ROW_PAGE });

  const activities = useMemo(
    () =>
      (Array.isArray(adminInfos) ? [...adminInfos] : []).sort((a, b) =>
        newestFirst
          ? new Date(b.createdAt) - new Date(a.createdAt)
          : new Date(a.createdAt) - new Date(b.createdAt)
      ),
    [adminInfos, newestFirst]
  );

  const filterCounts = useMemo(() => {
    const result = {};

    FILTERS.forEach(({ id }) => {
      result[id] = activities.filter((info) =>
        matchesFilter(info.createdAt, id)
      ).length;
    });

    return result;
  }, [activities]);

  const text = search.trim().toLowerCase();
  const queryKey = `${filter}|${text}|${newestFirst ? "desc" : "asc"}`;
  const visibleLimit =
    pageState.key === queryKey ? pageState.limit : ROW_PAGE;

  const visibleActivities = useMemo(
    () =>
      activities.filter((info) => {
        const matchText = (info.message || "").toLowerCase().includes(text);

        return matchText && matchesFilter(info.createdAt, filter);
      }),
    [activities, filter, text]
  );

  const shownActivities = useMemo(
    () => visibleActivities.slice(0, visibleLimit),
    [visibleActivities, visibleLimit]
  );

  const groups = useMemo(
    () => groupByDay(shownActivities),
    [shownActivities]
  );

  const countFor = (id) => filterCounts[id] || 0;

  const isFiltering = text.length > 0 || filter !== "all";

  const clearAll = () => {
    setSearch("");
    setFilter("all");
  };

  const handleRefresh = async () => {
    if (!refresh) return;

    setRefreshing(true);

    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  if (isLoading || adminInfos === null) {
    return (
      <LoadingState
        message="Loading activity"
        subtext="Syncing your workspace"
      />
    );
  }

  return (
    <div className="min-h-full text-ink">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-4 p-4 sm:px-6 sm:py-[22px] lg:px-7">
        {/* ================= GREETING HEAD ================= */}
        <PageHead
          title={`${greetingWord()}, ${displayName(user, "Admin")}`}
          sub="User growth, platform activity and recent events at a glance."
        >
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className={btnPrimary}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              strokeWidth={2}
            />
            Refresh
          </button>
        </PageHead>

        {/* ================= CHARTS ================= */}
        <Suspense fallback={<ChartsSkeleton />}>
          <DashboardCharts />
        </Suspense>

        {/* ================= ACTIVITY LOG TABLE ================= */}
        <Card className="overflow-hidden">
          <div className="flex flex-col gap-3 px-[18px] pb-3 pt-4 xl:flex-row xl:items-start xl:justify-between">
            <div className="min-w-0">
              <h2 className="font-display text-[13.5px] font-semibold leading-snug text-ink">
                Activity log
              </h2>
              <p className="mt-0.5 text-[11px] text-ink3">
                Showing {visibleActivities.length} of {activities.length} event
                {activities.length === 1 ? "" : "s"}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-[220px]">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink3"
                  strokeWidth={1.7}
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search activity"
                  aria-label="Search activity"
                  className={`${inputSoft} pl-8 pr-8`}
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className={`absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-ink3 transition hover:bg-card2 hover:text-ink ${focusRing}`}
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div
                  role="tablist"
                  aria-label="Filter activity by time"
                  className="flex max-w-full gap-0.5 overflow-x-auto rounded-lg bg-[var(--pv-dashboard-segment-bg)] p-0.5"
                >
                  {FILTERS.map(({ id, label }) => {
                    const active = filter === id;

                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setFilter(id)}
                        className={`flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1.5 text-[10.5px] transition ${focusRing} ${
                          active
                            ? "bg-card font-semibold text-ink2 shadow-[0_1px_2px_var(--pv-shadow-control)]"
                            : "font-medium text-ink3 hover:text-ink2"
                        }`}
                      >
                        {label}
                        <span className="tabular-nums opacity-70">
                          {countFor(id)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setNewestFirst(!newestFirst)}
                  className={`${btnGhost} h-8 shrink-0 gap-1.5 px-3 text-[10.5px]`}
                >
                  <ArrowDownUp className="h-3.5 w-3.5 text-ink3" strokeWidth={1.8} />
                  {newestFirst ? "Newest" : "Oldest"}
                </button>
              </div>
            </div>
          </div>

          {visibleActivities.length > 0 ? (
            <div className="max-h-[560px] overflow-auto [scrollbar-color:var(--pv-dashboard-scrollbar)_transparent] [scrollbar-width:thin]">
              <table className="fp-table min-w-[420px] sm:min-w-[560px]">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className="fp-th">Event</th>
                    <th className="fp-th hidden sm:table-cell">Type</th>
                    <th className="fp-th">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {groups.map((group) => (
                    <Fragment key={group.label}>
                      <tr>
                        <td
                          colSpan={3}
                          className="border-y border-linesoft bg-card2 px-[18px] py-1.5"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-ink3">
                              {group.label}
                            </span>
                            <span className="text-[10px] text-ink3">
                              {group.items.length}{" "}
                              {group.items.length === 1 ? "event" : "events"}
                            </span>
                          </div>
                        </td>
                      </tr>
                      {group.items.map((info, index) => (
                        <FeedRow
                          key={info._id || `${group.label}-${index}`}
                          info={info}
                          term={text}
                        />
                      ))}
                    </Fragment>
                  ))}

                  {visibleActivities.length > shownActivities.length && (
                    <tr>
                      <td
                        colSpan={3}
                        className="border-t border-linesoft bg-card px-[18px] py-3 text-center"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setPageState({
                              key: queryKey,
                              limit: visibleLimit + ROW_PAGE,
                            })
                          }
                          className={`${btnGhost} h-8 px-3 text-[11px]`}
                        >
                          Show{" "}
                          {Math.min(
                            ROW_PAGE,
                            visibleActivities.length - shownActivities.length
                          )}{" "}
                          more events
                        </button>
                        <p className="mt-1 text-[10px] text-ink3">
                          {visibleActivities.length - shownActivities.length}{" "}
                          more matching events
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center px-6 py-14 text-center">
              <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-[11px] border border-line bg-card2">
                <Activity className="h-[18px] w-[18px] text-ink3" strokeWidth={1.7} />
              </div>

              <p className="font-display text-[13px] font-semibold text-ink">
                {isFiltering ? "No activity found" : "No activity yet"}
              </p>

              <p className="mt-1.5 max-w-xs text-[11.5px] leading-relaxed text-ink3">
                {isFiltering
                  ? "Try a different search or time filter."
                  : "Activity will appear here as soon as an action is performed."}
              </p>

              {isFiltering && (
                <button
                  type="button"
                  onClick={clearAll}
                  className={`mt-4 ${btnGhost} h-8 px-3 text-[11px]`}
                >
                  Clear search and filters
                </button>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Home;
