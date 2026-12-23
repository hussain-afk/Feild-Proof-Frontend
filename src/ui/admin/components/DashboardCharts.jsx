import { useContext, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Users, UserPlus, Ban, Clock } from "lucide-react";
import { context } from "../../../context/context.jsx";
import {
  ChartCard,
  StatStrip,
  StatTile,
  Segmented,
  NoData,
  chartTooltip,
  axisTick,
} from "../../DashboardKit.jsx";

// Setup: npm i recharts
// Where to put this file: src/ui/admin/components/DashboardCharts.jsx
// How to use it (in your admin Home page):  <DashboardCharts />

/* ------------------------------------------------------------------ */
/* Settings                                                             */
/* ------------------------------------------------------------------ */

const RANGES = [7, 14, 30]; // the "last N days" buttons
const RANGE_OPTIONS = RANGES.map((days) => ({ id: days, label: `${days}D` }));

// Soft muted palette (matches the approved light dashboard look)
const ROLE_META = {
  admin: { label: "Admin", color: "var(--pv-dashboard-chart-violet)" },
  manager: { label: "Manager", color: "var(--pv-dashboard-chart-blue)" },
  worker: { label: "Worker", color: "var(--pv-dashboard-chart-sage)" },
  pending_manager: { label: "Pending manager", color: "var(--pv-dashboard-chart-amber)" },
};

const TYPE_META = {
  create: { label: "Created", color: "var(--pv-dashboard-chart-sage)" },
  update: { label: "Updated", color: "var(--pv-dashboard-chart-amber)" },
  delete: { label: "Deleted", color: "var(--pv-dashboard-chart-rose)" },
  check: { label: "Check-ins", color: "var(--pv-dashboard-chart-blue)" },
  other: { label: "Other", color: "var(--pv-dashboard-chart-slate)" },
};

const VERIFIED_META = {
  verified: { label: "Verified", color: "var(--pv-dashboard-chart-sage)" },
  notVerified: { label: "Not verified", color: "var(--pv-dashboard-chart-amber-soft)" },
};

/* ------------------------------------------------------------------ */
/* Helpers (plain JavaScript, no React)                                 */
/* ------------------------------------------------------------------ */

// Same idea as your activity list: guess the type of an activity from its message
const getType = (message = "") => {
  const text = message.toLowerCase();
  if (/delet|remov/.test(text)) return "delete";
  if (/creat|add|assign|regist/.test(text)) return "create";
  if (/updat|edit|chang/.test(text)) return "update";
  if (/check/.test(text)) return "check";
  return "other";
};

// The last `count` days as dates, oldest first (the last one is today)
const lastDays = (count) =>
  Array.from({ length: count }, (_, index) => {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - (count - 1 - index));
    return day;
  });

const dayKey = (date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

// How many items were created on each of the given days
// Result: [{ label: "12 Mar", value: 3 }, ...]
const countByDay = (items, days) => {
  const counts = {};
  items.forEach((item) => {
    if (!item.createdAt) return;
    const key = dayKey(new Date(item.createdAt));
    counts[key] = (counts[key] || 0) + 1;
  });

  return days.map((day) => ({
    label: day.toLocaleDateString("en-US", { day: "2-digit", month: "short" }),
    value: counts[dayKey(day)] || 0,
  }));
};

// Count the items of each kind. Result: [{ name, value, color }] (kinds with 0 are left out)
const countBy = (items, getKey, meta) => {
  const counts = {};
  items.forEach((item) => {
    const key = getKey(item);
    counts[key] = (counts[key] || 0) + 1;
  });

  return Object.keys(meta)
    .filter((key) => counts[key])
    .map((key) => ({ name: meta[key].label, value: counts[key], color: meta[key].color }));
};

const sum = (list) => list.reduce((total, item) => total + item.value, 0);

/* ------------------------------------------------------------------ */
/* Small components                                                     */
/* ------------------------------------------------------------------ */

// Pill-style legend rows under a donut chart
function DonutLegend({ data, total }) {
  return (
    <ul className="mt-2 flex flex-col">
      {data.map((slice) => (
        <li
          key={slice.name}
          className="flex items-center justify-between border-t border-linesoft py-1.5 text-[11px] first:border-t-0"
        >
          <span className="flex min-w-0 items-center gap-2 text-ink2">
            <span
              className="h-[7px] w-[7px] shrink-0 rounded-full"
              style={{ background: slice.color }}
            />
            <span className="truncate">{slice.name}</span>
          </span>
          <span className="shrink-0 tabular-nums text-ink3">
            <span className="font-semibold text-ink">{slice.value}</span>{" "}
            <span>({Math.round((slice.value / total) * 100)}%)</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

// A round chart with the total in the middle and the parts listed below it
function DonutChart({ data, centerLabel }) {
  const total = sum(data);
  if (total === 0) return <NoData label="No users yet" className="h-[200px]" />;

  return (
    <div>
      <div className="relative h-[168px]" role="img" aria-label={`${centerLabel}: ${total}`}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={50}
              outerRadius={74}
              paddingAngle={2}
              stroke="var(--color-card)"
              strokeWidth={2}
            >
              {data.map((slice) => (
                <Cell key={slice.name} fill={slice.color} />
              ))}
            </Pie>
            <Tooltip {...chartTooltip} />
          </PieChart>
        </ResponsiveContainer>

        {/* The total, in the hole of the donut */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-[22px] font-semibold leading-none text-ink">
            {total}
          </span>
          <span className="mt-1 text-[10px] text-ink3">{centerLabel}</span>
        </div>
      </div>

      <DonutLegend data={data} total={total} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                       */
/* ------------------------------------------------------------------ */

function DashboardCharts() {
  const { allUsers, adminInfos, managerRequests } = useContext(context);
  const [range, setRange] = useState(14); // how many days the growth + activity charts show

  // 1. Always work with arrays (the context can hold null while loading)
  const users = useMemo(() => (Array.isArray(allUsers) ? allUsers : []), [allUsers]);
  const activities = useMemo(() => (Array.isArray(adminInfos) ? adminInfos : []), [adminInfos]);
  const pendingRequests = Array.isArray(managerRequests) ? managerRequests.length : 0;

  // 2. Turn the lists into chart data (only recalculated when something changes)
  const charts = useMemo(() => {
    const days = lastDays(range);

    return {
      newUsers: countByDay(users, days),
      activityPerDay: countByDay(activities, days),
      byRole: countBy(users, (user) => user.role, ROLE_META),
      byVerified: countBy(
        users,
        (user) => (user.isVerified ? "verified" : "notVerified"),
        VERIFIED_META
      ),
      byType: countBy(activities, (info) => getType(info.message), TYPE_META),
      banned: users.filter((user) => user.isBanned).length,
    };
  }, [users, activities, range]);

  const newInRange = sum(charts.newUsers);

  return (
    <div className="flex flex-col gap-4">
      {/* ===== Stat strip ===== */}
      <StatStrip columns={4}>
        <StatTile
          icon={Users}
          tone="blue"
          label="Total users"
          value={users.length}
          hint="Everyone registered"
        />
        <StatTile
          icon={UserPlus}
          tone="sage"
          label={`New in ${range} days`}
          value={newInRange}
          hint="Fresh registrations"
        />
        <StatTile
          icon={Clock}
          tone="amber"
          label="Pending manager requests"
          value={pendingRequests}
          hint="Waiting for review"
        />
        <StatTile
          icon={Ban}
          tone="rose"
          label="Banned users"
          value={charts.banned}
          hint="Restricted accounts"
        />
      </StatStrip>

      {/* ===== Row 1: user growth + users by role ===== */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1.62fr_1fr]">
        <ChartCard
          title="User growth"
          sub={`New registrations per day, last ${range} days`}
          right={
            <Segmented
              label="Growth chart range"
              options={RANGE_OPTIONS}
              value={range}
              onChange={setRange}
            />
          }
          bodyClass="px-[10px] pb-3 pt-1 sm:pl-[6px] sm:pr-3"
        >
          {users.length === 0 ? (
            <NoData label="No users yet" className="h-[212px]" />
          ) : (
            <div
              className="h-[212px]"
              role="img"
              aria-label={`New users per day, last ${range} days`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={charts.newUsers}
                  margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="userGrowthFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--pv-dashboard-chart-area)" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="var(--pv-dashboard-chart-area)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--pv-dashboard-chart-grid)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={axisTick}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={26}
                  />
                  <YAxis
                    tick={axisTick}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip {...chartTooltip} />
                  <Area
                    type="monotone"
                    dataKey="value"
                    name="New users"
                    stroke="var(--pv-dashboard-chart-blue)"
                    strokeWidth={2}
                    fill="url(#userGrowthFill)"
                    dot={false}
                    activeDot={{ r: 3.5, strokeWidth: 2, stroke: "var(--color-card)" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Users by role"
          sub="Everyone registered"
          bodyClass="px-[18px] pb-4 pt-1"
        >
          <DonutChart data={charts.byRole} centerLabel="users" />
        </ChartCard>
      </section>

      {/* ===== Row 2: activity per day, by type, email verification ===== */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ChartCard
          title="Activity per day"
          sub={`Events per day, last ${range} days`}
          bodyClass="px-[10px] pb-3 pt-1 sm:pl-[6px] sm:pr-3"
        >
          {activities.length === 0 ? (
            <NoData label="No activity yet" className="h-[204px]" />
          ) : (
            <div
              className="h-[204px]"
              role="img"
              aria-label={`Events per day, last ${range} days`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={charts.activityPerDay}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid stroke="var(--pv-dashboard-chart-grid)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={axisTick}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={24}
                  />
                  <YAxis
                    tick={axisTick}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip {...chartTooltip} />
                  <Bar
                    dataKey="value"
                    name="Events"
                    fill="var(--pv-dashboard-chart-bar)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={22}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Activity by type"
          sub="All events in the log"
          bodyClass="px-[10px] pb-3 pt-1 sm:pl-[6px] sm:pr-3"
        >
          {charts.byType.length === 0 ? (
            <NoData label="No activity yet" className="h-[204px]" />
          ) : (
            <div
              className="h-[204px]"
              role="img"
              aria-label="Number of events for each type"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={charts.byType}
                  layout="vertical"
                  margin={{ top: 6, right: 14, left: 4, bottom: 0 }}
                >
                  <CartesianGrid stroke="var(--pv-dashboard-chart-grid)" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={axisTick}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={axisTick}
                    axisLine={false}
                    tickLine={false}
                    width={72}
                  />
                  <Tooltip {...chartTooltip} />
                  <Bar
                    dataKey="value"
                    name="Events"
                    radius={[0, 4, 4, 0]}
                    maxBarSize={20}
                  >
                    {charts.byType.map((item) => (
                      <Cell key={item.name} fill={item.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Email verification"
          sub="Who confirmed their email"
          className="md:col-span-2 xl:col-span-1"
          bodyClass="px-[18px] pb-4 pt-1"
        >
          <DonutChart data={charts.byVerified} centerLabel="users" />
        </ChartCard>
      </section>
    </div>
  );
}

export default DashboardCharts;
