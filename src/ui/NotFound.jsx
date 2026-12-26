import { useContext } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Compass,
  Home,
  LogIn,
  ShieldCheck,
} from "lucide-react";

import ProovixLogo from "./ProovixLogo.jsx";
import WarningBanner from "./WarningBanner.jsx";
import { context } from "../context/context.jsx";
import usePageMeta from "../hooks/usePageMeta.jsx";

const roleHomePath = (user) => {
  if (!user) return "/";
  if (user.isBanned) return "/banned";
  if (user.role === "pending_manager") return "/pending";
  if (user.role === "worker") {
    return user.managerId ? "/worker" : "/worker/my-invites";
  }
  return `/${user.role}`;
};

function NotFound() {
  const { user } = useContext(context);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  usePageMeta({
    title: "Page not found | Proovix",
    description:
      "The page you are looking for does not exist or has moved. Head back to your Proovix workspace.",
    noIndex: true,
  });

  const homePath = roleHomePath(user);
  const homeLabel = user ? "Go to dashboard" : "Back to home";
  const canGoBack =
    typeof window !== "undefined" && window.history.length > 1;

  return (
    <main className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-[var(--pv-marketing-page)] text-slate-900">
      <WarningBanner />

      {/* Ambient background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--pv-marketing-grid-line-soft)_1px,transparent_1px),linear-gradient(to_bottom,var(--pv-marketing-grid-line-soft)_1px,transparent_1px)] [background-size:52px_52px] [mask-image:radial-gradient(ellipse_65%_60%_at_50%_45%,var(--color-black)_55%,transparent_100%)]" />
        <div className="absolute left-1/2 top-[-12rem] h-[24rem] w-[24rem] -translate-x-1/2 rounded-full bg-blue-600/[0.10] blur-[110px]" />
        <div className="absolute bottom-[-14rem] right-[-6rem] h-[26rem] w-[26rem] rounded-full bg-indigo-600/[0.09] blur-[120px]" />
      </div>

      {/* Top bar */}
      <header className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-8">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-lg outline-none transition focus-visible:ring-2 focus-visible:ring-blue-500/60"
          aria-label="Proovix home"
        >
          <ProovixLogo alt="Proovix" className="h-9 w-auto object-contain" />
        </Link>

        <Link
          to="/docs"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[var(--color-white)] px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:border-slate-300 hover:text-slate-800"
        >
          <BookOpen size={13} />
          Help &amp; docs
        </Link>
      </header>

      {/* Content */}
      <section className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-xl">
          <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-b from-[var(--color-white)] to-[var(--color-white)] p-7 shadow-2xl shadow-slate-900/10 sm:p-10">
            {/* Card glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-blue-600/[0.12] blur-3xl"
            />

            <div className="relative flex flex-col items-center text-center">
              {/* Compass marker */}
              <div className="relative mb-6 flex h-20 w-20 items-center justify-center">
                <span className="absolute inset-0 rounded-full border border-blue-500/20" />
                <span className="absolute inset-2 rounded-full border border-dashed border-blue-500/25" />
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-500/25 bg-blue-600/10 shadow-lg shadow-blue-600/40">
                  <Compass className="h-7 w-7 text-blue-600" />
                </span>
                <span className="absolute -right-1 top-1 h-2 w-2 rounded-full bg-amber-500/90 shadow-[0_0_10px_var(--pv-effects-amber-beacon)]" />
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-500/[0.08] px-2.5 py-1 text-[11px] font-medium text-amber-700">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
                Off the map
              </span>

              <p className="mt-5 bg-gradient-to-br from-white via-slate-200 to-slate-500 bg-clip-text text-7xl font-black leading-none tracking-tighter text-transparent sm:text-8xl">
                404
              </p>

              <h1 className="mt-4 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                This page is off the map
              </h1>

              <p className="mt-2.5 max-w-sm text-sm leading-relaxed text-slate-500">
                The page you are looking for doesn&apos;t exist, or the link has
                moved somewhere else. Let&apos;s get you back on track.
              </p>

              {pathname && pathname !== "/" && (
                <p className="mt-4 max-w-full truncate rounded-lg border border-slate-200 bg-[var(--color-white)] px-3 py-1.5 font-mono text-[11px] text-slate-500">
                  Requested: {pathname}
                </p>
              )}

              {/* Actions */}
              <div className="mt-7 flex w-full flex-col gap-2.5 sm:flex-row">
                <Link
                  to={homePath}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-medium text-white shadow-lg shadow-blue-600/40 transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/70"
                >
                  <Home size={16} />
                  {homeLabel}
                </Link>

                {user ? (
                  <Link
                    to="/docs"
                    className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-100 text-sm font-medium text-slate-800 transition hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500/60"
                  >
                    <BookOpen size={16} />
                    Read the docs
                  </Link>
                ) : (
                  <Link
                    to="/auth"
                    className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-100 text-sm font-medium text-slate-800 transition hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500/60"
                  >
                    <LogIn size={16} />
                    Sign in
                  </Link>
                )}
              </div>

              {canGoBack && (
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 transition hover:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500/60"
                >
                  <ArrowLeft size={13} />
                  Go back to the previous page
                </button>
              )}
            </div>
          </div>

          {/* Footer note */}
          <div className="mt-5 flex flex-col items-center gap-2 text-center text-[11px] text-slate-500 sm:flex-row sm:justify-center">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={12} className="text-emerald-600/80" />
              Secure workspace
            </span>
            <span className="hidden text-slate-400 sm:inline">•</span>
            <span>If you typed the address, check the spelling and try again.</span>
          </div>
        </div>
      </section>
    </main>
  );
}

export default NotFound;
