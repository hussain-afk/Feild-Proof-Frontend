import { useCallback, useEffect, useState } from "react";
import {
  NavLink,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { CalendarDays, ChevronRight, Search } from "lucide-react";
import NotificationDropdown from "./NotificationDropdown.jsx";

/* ------------------------------------------------------------------ */
/* Shared class presets (approved soft mockup palette)                  */
/* ------------------------------------------------------------------ */

export const btnGhost =
  "inline-flex h-[34px] shrink-0 items-center justify-center gap-1.5 rounded-[9px] border border-line bg-card px-3.5 text-xs font-medium text-ink2 transition hover:bg-card2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-60";

export const btnPrimary =
  "inline-flex h-[34px] shrink-0 items-center justify-center gap-1.5 rounded-[9px] border border-btnborder bg-btn px-4 text-xs font-semibold text-[var(--pv-dashboard-button-text)] shadow-[0_1px_2px_var(--pv-shadow-button)] transition hover:bg-accentdeep focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-60";

export const btnIconSoft =
  "inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px] border border-line bg-card text-ink3 transition hover:bg-card2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-60";

export const chipGhost =
  "inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-[9px] border border-line bg-card px-3 text-[11.5px] font-medium text-ink2";

export const inputSoft =
  "h-[34px] w-full rounded-[9px] border border-line bg-card px-3 text-xs text-ink placeholder:text-ink3 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15";

export const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40";

/* ------------------------------------------------------------------ */
/* Small helpers                                                        */
/* ------------------------------------------------------------------ */

export function callName(user) {
  const name = String(user?.name || "").trim();
  if (!name) return "";
  const parts = name.split(/\s+/);
  return parts.length > 1 ? parts[parts.length - 1] : parts[0];
}

export function displayName(user, fallback = "there") {
  const name = String(user?.name || "").trim();
  if (!name) return fallback;
  const first = name.split(/\s+/)[0];
  return first.charAt(0).toUpperCase() + first.slice(1);
}

export function greetingWord(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function initialsOf(name, fallback = "U") {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

/* Search text backed by the URL (?q=...) so the topbar search works on
   every dashboard without extra global state. */
export function useUrlSearch() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("q") || "";

  const setSearch = useCallback(
    (value) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          const nextValue =
            typeof value === "function" ? value(next.get("q") || "") : value;

          if (nextValue) next.set("q", nextValue);
          else next.delete("q");

          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  return [search, setSearch];
}

/* ------------------------------------------------------------------ */
/* Pills                                                                */
/* ------------------------------------------------------------------ */

const PILL_TONES = {
  blue: "bg-accentsoft text-[var(--pv-dashboard-blue-text)]",
  sage: "bg-sagebg text-[var(--pv-dashboard-sage-text)]",
  amber: "bg-amberbg text-[var(--pv-dashboard-amber-text)]",
  rose: "bg-rosebg text-[var(--pv-dashboard-rose-text)]",
  slate: "bg-slatebg text-ink2",
};

export function Pill({ tone = "slate", dot = false, className = "", children }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold leading-[1.5] ${
        PILL_TONES[tone] || PILL_TONES.slate
      } ${className}`}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" /> : null}
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Card + headings                                                      */
/* ------------------------------------------------------------------ */

export function Card({ as: Tag = "section", className = "", children, ...rest }) {
  return (
    <Tag
      className={`rounded-[14px] border border-line bg-card shadow-[0_1px_2px_var(--pv-shadow-hairline)] ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function CardTitle({ title, sub, right, className = "" }) {
  return (
    <div className={`flex items-start justify-between gap-3 px-[18px] pb-2 pt-4 ${className}`}>
      <div className="min-w-0">
        <h2 className="font-display text-[13.5px] font-semibold leading-snug text-ink">
          {title}
        </h2>
        {sub ? <p className="mt-0.5 text-[11px] text-ink3">{sub}</p> : null}
      </div>
      {right ? <div className="flex shrink-0 items-center gap-2">{right}</div> : null}
    </div>
  );
}

export function PageHead({ title, sub, children }) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[24px]">
          {title}
        </h1>
        {sub ? <p className="mt-1 text-xs text-ink3">{sub}</p> : null}
      </div>
      {children ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
      ) : null}
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Stat strip                                                           */
/* ------------------------------------------------------------------ */

const STAT_TONES = {
  blue: { chip: "bg-[var(--pv-dashboard-blue-chip-bg)]", icon: "text-[var(--pv-dashboard-blue-chip-icon)]" },
  sage: { chip: "bg-sagebg", icon: "text-[var(--pv-dashboard-sage-icon)]" },
  amber: { chip: "bg-amberbg", icon: "text-[var(--pv-dashboard-amber-icon)]" },
  rose: { chip: "bg-rosebg", icon: "text-[var(--pv-dashboard-rose-text)]" },
  slate: { chip: "bg-slatebg", icon: "text-[var(--pv-dashboard-slate-icon)]" },
};

export function StatStrip({ columns = 4, className = "", children }) {
  return (
    <section
      aria-label="Summary"
      className={`fp-stat-strip fp-stat-strip--${columns} overflow-hidden rounded-[14px] border border-line bg-card shadow-[0_1px_2px_var(--pv-shadow-hairline)] ${className}`}
    >
      {children}
    </section>
  );
}

export function StatTile({
  icon: Icon,
  label,
  value,
  hint,
  tone = "slate",
  onClick,
  active = false,
  className = "",
}) {
  const t = STAT_TONES[tone] || STAT_TONES.slate;
  const base =
    "flex w-full min-w-0 items-start gap-3 px-3.5 py-3.5 text-left sm:px-[18px] sm:py-[15px]";
  const interactive = onClick
    ? `cursor-pointer transition-colors hover:bg-card2/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/40 ${
        active ? "bg-accentsoft/55" : ""
      }`
    : "";
  const rootClass = `${base} ${interactive} ${className}`.trim();

  const content = (
    <>
      <span
        className={`flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px] ${t.chip}`}
      >
        <Icon className={`h-4 w-4 ${t.icon}`} strokeWidth={1.7} />
      </span>

      <div className="min-w-0 flex-1">
        <p title={String(label)} className="text-[11px] font-medium leading-snug text-ink3">
          {label}
        </p>
        <p
          title={String(value)}
          className="mt-0.5 truncate font-display text-[19px] font-semibold leading-tight text-ink tabular-nums"
        >
          {value ?? 0}
        </p>
        {hint ? (
          <p title={String(hint)} className="mt-0.5 truncate text-[10.5px] text-ink3">
            {hint}
          </p>
        ) : null}
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={Boolean(active)}
        className={rootClass}
      >
        {content}
      </button>
    );
  }

  return <div className={rootClass}>{content}</div>;
}

/* ------------------------------------------------------------------ */
/* Segmented control (mockup 7D / 14D / 30D style)                      */
/* ------------------------------------------------------------------ */

export function Segmented({ options, value, onChange, label, className = "" }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex shrink-0 gap-px rounded-lg bg-[var(--pv-dashboard-segment-bg)] p-0.5 ${className}`}
    >
      {options.map((opt) => {
        const optValue = opt.id ?? opt.value;
        const active = optValue === value;

        return (
          <button
            key={String(optValue)}
            type="button"
            aria-pressed={active}
            onClick={() => onChange?.(optValue)}
            className={`rounded-md px-2 py-1 text-[10.5px] font-medium transition ${
              active
                ? "bg-card font-semibold text-ink2 shadow-[0_1px_2px_var(--pv-shadow-control)]"
                : "text-ink3 hover:text-ink2"
            } ${focusRing}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Initials avatar (soft chip)                                          */
/* ------------------------------------------------------------------ */

export function InitialsAvatar({
  name,
  src,
  fallback = "U",
  title,
  className = "h-[26px] w-[26px] text-[9.5px]",
}) {
  const [failedSrc, setFailedSrc] = useState("");
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <span
      title={title || name || undefined}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-chip font-display font-semibold text-chiptext ${className}`}
    >
      {showImage ? (
        <img
          src={src}
          alt={name ? `${name} avatar` : "User avatar"}
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover"
        />
      ) : (
        initialsOf(name, fallback)
      )}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Rounded panel without heavy shadow (modal inner boxes, list boxes)   */
/* ------------------------------------------------------------------ */

export function SoftBox({ className = "", children }) {
  return (
    <div className={`rounded-xl border border-linesoft bg-card2 ${className}`}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Chart card + empty states (soft mockup style)                        */
/* ------------------------------------------------------------------ */

export function ChartCard({
  title,
  sub,
  right,
  children,
  className = "",
  bodyClass = "px-[14px] pb-3 pt-1 sm:px-[18px]",
}) {
  return (
    <Card className={`flex min-w-0 flex-col ${className}`}>
      <CardTitle title={title} sub={sub} right={right} />
      <div className={`min-w-0 flex-1 ${bodyClass}`}>{children}</div>
    </Card>
  );
}

export function NoData({ label = "No data yet", className = "h-[200px]" }) {
  return (
    <div
      className={`flex items-center justify-center text-xs text-ink3 ${className}`}
    >
      {label}
    </div>
  );
}

export function EmptyPanel({ icon: Icon, title, text, actionLabel, onAction }) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center rounded-[14px] border border-dashed border-[var(--pv-dashboard-dashed-border)] bg-card/70 px-6 py-10 text-center">
      <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-[11px] border border-line bg-card2">
        <Icon className="h-[18px] w-[18px] text-ink3" strokeWidth={1.7} />
      </div>
      <h3 className="font-display text-[13.5px] font-semibold text-ink">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-[11.5px] leading-relaxed text-ink3">
        {text}
      </p>
      {actionLabel && onAction ? (
        <button type="button" onClick={onAction} className={`mt-4 ${btnPrimary}`}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

/* Shared muted chart presets (recharts) */
export const chartTooltip = {
  contentStyle: {
    background: "var(--color-card)",
    border: "1px solid var(--color-line)",
    borderRadius: 10,
    color: "var(--color-ink)",
    fontSize: 12,
    boxShadow: "0 10px 24px -12px var(--pv-shadow-menu)",
  },
  labelStyle: { color: "var(--color-ink3)", fontSize: 10.5, marginBottom: 2 },
  itemStyle: { color: "var(--color-ink)", fontSize: 11.5, padding: 0 },
  cursor: { fill: "var(--pv-dashboard-select-cursor-bg)", stroke: "var(--color-linesoft)" },
};

export const axisTick = {
  fill: "var(--pv-dashboard-select-indicator)",
  fontSize: 10.5,
  fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
};

export function LegendDot({ color, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[10.5px] text-ink2">
      <span
        className="h-[7px] w-[7px] rounded-full"
        style={{ background: color }}
      />
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Top bar (mockup: breadcrumb, search, date chip, bell, avatar)        */
/* ------------------------------------------------------------------ */

export function DashboardTopBar({
  roleLabel,
  rootPath,
  crumbs,
  profilePath,
  user,
  searchPlaceholder = "Search...",
  className = "",
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const qParam = searchParams.get("q") || "";
  const [query, setQuery] = useState(qParam);

  useEffect(() => {
    setQuery(qParam);
  }, [qParam, pathname]);

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  const submitSearch = (event) => {
    event.preventDefault();
    const value = query.trim();
    navigate(
      value ? `${rootPath}?q=${encodeURIComponent(value)}` : rootPath
    );
  };

  const avatar = user?.avatar || user?.profilePic;

  return (
    <header
      className={`sticky top-0 z-30 flex h-[58px] shrink-0 items-center justify-between gap-3 border-b border-line bg-topbar px-4 sm:px-6 lg:px-7 ${className}`}
    >
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="min-w-0 flex-1 overflow-hidden">
        <ol className="flex items-center gap-1.5 text-xs">
          <li className="shrink-0">
            <NavLink
              to={rootPath}
              className="text-ink3 transition-colors hover:text-ink2"
            >
              {roleLabel}
            </NavLink>
          </li>

          {crumbs.map((crumb, index) => {
            const isLast = index === crumbs.length - 1;

            return (
              <li
                key={`${crumb.label}-${index}`}
                className="flex min-w-0 items-center gap-1.5"
              >
                <ChevronRight
                  className="h-3 w-3 shrink-0 text-[var(--pv-dashboard-chevron-muted)]"
                  strokeWidth={1.8}
                />
                {isLast || !crumb.to ? (
                  <span
                    aria-current={isLast ? "page" : undefined}
                    className={`truncate ${
                      isLast ? "font-semibold text-ink" : "text-ink3"
                    }`}
                  >
                    {crumb.label}
                  </span>
                ) : (
                  <NavLink
                    to={crumb.to}
                    className="truncate text-ink3 transition-colors hover:text-ink2"
                  >
                    {crumb.label}
                  </NavLink>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Right controls */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
        <form onSubmit={submitSearch} role="search" className="relative hidden md:block">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink3"
            strokeWidth={1.7}
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="h-[34px] w-[190px] rounded-[9px] border border-line bg-card pl-8 pr-3 text-xs text-ink placeholder:text-ink3 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15 xl:w-[230px]"
          />
        </form>

        <span className="hidden h-[34px] items-center gap-1.5 rounded-[9px] border border-line bg-card px-3 text-[11.5px] font-medium text-ink2 sm:inline-flex">
          <CalendarDays className="h-3.5 w-3.5 text-ink3" strokeWidth={1.7} />
          {today}
        </span>

        <NotificationDropdown />

        <NavLink
          to={profilePath || rootPath}
          title="Open profile"
          aria-label="Open profile"
          className={`flex h-[34px] w-[34px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-chip font-display text-xs font-semibold text-chiptext transition hover:bg-[var(--pv-dashboard-chip-hover)] ${focusRing}`}
        >
          {avatar ? (
            <img src={avatar} alt="" className="h-full w-full object-cover" />
          ) : (
            initialsOf(user?.name, roleLabel.charAt(0))
          )}
        </NavLink>
      </div>
    </header>
  );
}
