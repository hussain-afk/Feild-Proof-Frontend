import { useState } from "react";
import { Search, X } from "lucide-react";

// The colour of each status label
const STATUS_STYLE = {
  pending: "border-amber-500/25 bg-amber-500/10 text-amber-700",
  accepted: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700",
  rejected: "border-red-500/25 bg-red-500/10 text-red-700",
  cancelled: "border-slate-300 bg-slate-200 text-slate-500",
  expired: "border-slate-300 bg-slate-200 text-slate-500",
};

const DOT_STYLE = {
  pending: "bg-amber-500 motion-safe:animate-pulse",
  accepted: "bg-emerald-500",
  rejected: "bg-red-500",
  cancelled: "bg-slate-300",
  expired: "bg-slate-300",
};

// A round picture, with the first letter of the name as a fallback
export function Avatar({ name, src, tone = "sky" }) {
  const [failedSrc, setFailedSrc] = useState("");
  const colors = tone === "amber" ? "bg-amber-500/15 text-amber-700 ring-amber-500/20" : "bg-blue-600/15 text-blue-700 ring-blue-500/20";
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <div
      aria-hidden="true"
      className={`flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full text-base font-semibold ring-1 ${colors}`}
    >
      {showImage ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover"
        />
      ) : (
        (name || "?").charAt(0).toUpperCase()
      )}
    </div>
  );
}

export function StatusBadge({ status = "pending" }) {
  const key = STATUS_STYLE[status] ? status : "pending";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_STYLE[key]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOT_STYLE[key]}`} />
      {status}
    </span>
  );
}

// The title of the page with a number on the right
export function PageHeader({ icon: Icon, title, subtitle, count, countLabel }) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-500/15 bg-blue-600/5 text-blue-600">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
          <p className="mt-1.5 max-w-xl text-sm text-slate-500">{subtitle}</p>
        </div>
      </div>

      <span className="rounded-full border border-slate-200 bg-[var(--color-white)] px-3.5 py-1.5 text-sm text-slate-400">
        <span className="font-semibold text-slate-900">{count}</span> {countLabel}
      </span>
    </header>
  );
}

export function EmptyState({ icon: Icon, title, text }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-[var(--color-white)] px-6 py-16 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-300 bg-slate-100">
        <Icon className="h-5 w-5 text-slate-500" />
      </div>
      <p className="text-sm font-medium text-slate-800">{title}</p>
      <p className="mt-1 max-w-xs text-xs text-slate-500">{text}</p>
    </div>
  );
}

// A search box (the pages show it only when there are many invites)
export function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="relative mb-4 sm:w-80">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-10 w-full rounded-lg border border-slate-200 bg-[var(--color-white)] pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-500 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}