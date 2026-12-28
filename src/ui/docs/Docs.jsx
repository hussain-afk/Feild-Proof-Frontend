import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import usePageMeta from "../../hooks/usePageMeta.jsx";
import WarningBanner from "../WarningBanner.jsx";
import {
  ShieldCheck,
  Users,
  Briefcase,
  MapPin,
  Camera,
  ClipboardCheck,
  UserPlus,
  LogIn,
  Menu,
  X,
  ArrowRight,
  ArrowUp,
  Smartphone,
  Monitor,
  AlertCircle,
  Radio,
  ListTodo,
  ChevronRight,
  CheckCircle2,
  Clock,
  Wallet,
  CreditCard,
  MessageCircle,
  UserCircle,
  Mail,
  Navigation,
  Image as ImageIcon,
  Search,
  CalendarDays,
  FileText,
  Info,
  Crown,
  Send,
  Receipt,
  BarChart3,
  LogOut,
  Eye,
  Bell,
  RefreshCw,
  ListChecks,
  Target,
} from "lucide-react";

const AUTH_PATH = "/auth";

/* ------------------------------------------------------------------ */
/* Navigation                                                           */
/* ------------------------------------------------------------------ */

const NAV_GROUPS = [
  {
    label: "Start here",
    items: [
      { id: "intro", label: "What is Proovix" },
      { id: "roles", label: "Worker or manager?" },
      { id: "start", label: "Create account & sign in" },
    ],
  },
  {
    label: "Worker guide",
    tone: "emerald",
    items: [
      { id: "worker-basics", label: "Workspace & dashboard" },
      { id: "worker-payment", label: "Hourly rate & payment setup" },
      { id: "worker-checkin", label: "Check in & check out" },
      { id: "worker-invites", label: "Invites & joining a team" },
      { id: "worker-reviewed", label: "Reviewed tasks & payslips" },
      { id: "worker-chat", label: "Chat, profile & notifications" },
      { id: "worker-help", label: "Worker troubleshooting" },
    ],
  },
  {
    label: "Manager guide",
    tone: "blue",
    items: [
      { id: "manager-basics", label: "Access, layout & dashboard" },
      { id: "manager-team", label: "Team, invites & limits" },
      { id: "manager-tasks", label: "Create a task & geofence" },
      { id: "manager-verify", label: "Verification & approval" },
      { id: "manager-live", label: "Live site tracking" },
      { id: "manager-payment", label: "Review, payslips & payment" },
      { id: "manager-reports", label: "Reports & PDFs" },
      { id: "manager-chat", label: "Manager chat" },
      { id: "manager-plans", label: "Plans & billing" },
      { id: "manager-profile", label: "Profile & settings" },
      { id: "manager-help", label: "Manager troubleshooting" },
    ],
  },
  {
    label: "More",
    items: [
      { id: "devices", label: "Devices & browsers" },
      { id: "faq", label: "Quick FAQ" },
    ],
  },
];

const SECTIONS = NAV_GROUPS.flatMap((group) => group.items);

const GROUP_TONE_TEXT = {
  emerald: "text-emerald-600",
  blue: "text-blue-600",
};

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */

function DocumentationPage() {
  const [openNav, setOpenNav] = useState(false);
  const [active, setActive] = useState("intro");

  usePageMeta({
    title: "Proovix Documentation | Worker & Manager Guides",
    description:
      "Step-by-step Proovix guide for workers and managers: check in with GPS and photo proof, assign tasks, verify work, handle payslips, invite workers, read reports, use chat and manage plans.",
    canonical: "/docs",
  });

  useEffect(() => {
    const onScroll = () => {
      let current = "intro";
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= 140) current = s.id;
      }
      const nearBottom =
        window.innerHeight + window.scrollY >= document.body.offsetHeight - 8;
      if (nearBottom) current = SECTIONS[SECTIONS.length - 1].id;
      setActive(current);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!openNav) return;
    const onKey = (event) => event.key === "Escape" && setOpenNav(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [openNav]);

  const goTo = (id) => {
    setOpenNav(false);
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 40);
  };

  return (
    <div className="min-h-screen bg-[var(--color-white)] text-slate-800">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--pv-marketing-line)] bg-[var(--color-white)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/" className="flex shrink-0 items-center gap-2 font-semibold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600/15 text-blue-600">
              <ShieldCheck className="h-4 w-4" />
            </span>
            Proovix
            <span className="hidden text-xs font-normal text-slate-500 sm:inline">Docs</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Guide shortcuts">
            <button
              type="button"
              onClick={() => goTo("worker-basics")}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <Briefcase className="h-3.5 w-3.5" />
              Worker guide
            </button>
            <button
              type="button"
              onClick={() => goTo("manager-basics")}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <ListTodo className="h-3.5 w-3.5" />
              Manager guide
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to={AUTH_PATH}
              className="hidden h-9 items-center rounded-lg bg-blue-600 px-3 text-sm font-medium text-white transition hover:bg-blue-700 sm:inline-flex"
            >
              Open app
            </Link>
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-400 lg:hidden"
              onClick={() => setOpenNav((v) => !v)}
              aria-label={openNav ? "Close menu" : "Open menu"}
              aria-expanded={openNav}
            >
              {openNav ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <WarningBanner />

      <div className="mx-auto flex max-w-7xl gap-10 px-4 py-8 sm:px-6 lg:py-10">
        {/* Side nav — desktop */}
        <aside className="sticky top-20 hidden h-[calc(100vh-6rem)] w-60 shrink-0 overflow-y-auto pb-8 lg:block">
          <p className="mb-3 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            On this page
          </p>
          <div className="space-y-5">
            {NAV_GROUPS.map((group) => (
              <div key={group.label}>
                <p
                  className={`mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.13em] ${
                    GROUP_TONE_TEXT[group.tone] || "text-slate-400"
                  }`}
                >
                  {group.label}
                </p>
                <nav className="space-y-0.5" aria-label={group.label}>
                  {group.items.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => goTo(s.id)}
                      aria-current={active === s.id ? "location" : undefined}
                      className={`flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-[13px] leading-snug transition ${
                        active === s.id
                          ? "bg-blue-600/10 font-medium text-blue-700"
                          : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </nav>
              </div>
            ))}
          </div>
        </aside>

        {/* Mobile nav */}
        {openNav && (
          <div className="fixed inset-0 z-50 bg-black/60 lg:hidden" onClick={() => setOpenNav(false)}>
            <div
              className="absolute left-0 top-0 h-full w-80 max-w-[86vw] overflow-y-auto border-r border-slate-200 bg-[var(--color-white)] p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Contents</p>
                <button
                  type="button"
                  onClick={() => setOpenNav(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                  aria-label="Close menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-5">
                {NAV_GROUPS.map((group) => (
                  <div key={group.label}>
                    <p
                      className={`mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-[0.13em] ${
                        GROUP_TONE_TEXT[group.tone] || "text-slate-400"
                      }`}
                    >
                      {group.label}
                    </p>
                    {group.items.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => goTo(s.id)}
                        className={`mb-0.5 flex w-full rounded-lg px-2 py-2 text-left text-sm transition ${
                          active === s.id
                            ? "bg-blue-600/10 font-medium text-blue-700"
                            : "text-slate-500 hover:bg-slate-100"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
              <Link
                to={AUTH_PATH}
                className="mt-5 flex h-10 items-center justify-center rounded-lg bg-blue-600 text-sm font-medium text-white"
              >
                Open app
              </Link>
            </div>
          </div>
        )}

        {/* Main content */}
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-4xl space-y-16 pb-24">
            <IntroSection goTo={goTo} />
            <RolesSection goTo={goTo} />
            <StartSection />
            <WorkerSections />
            <ManagerSections />
            <MoreSections />
          </div>
        </main>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shared building blocks                                               */
/* ------------------------------------------------------------------ */

const TAG_TONES = {
  blue: "border-blue-500/20 bg-blue-600/10 text-blue-700",
  emerald: "border-emerald-500/20 bg-emerald-500/10 text-emerald-700",
  amber: "border-amber-500/25 bg-amber-500/10 text-amber-700",
  rose: "border-rose-500/20 bg-rose-500/10 text-rose-700",
  violet: "border-violet-500/20 bg-violet-500/10 text-violet-700",
};

function B({ children }) {
  return <strong className="font-semibold text-slate-800">{children}</strong>;
}

function K({ children }) {
  return (
    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12px] text-slate-700">
      {children}
    </code>
  );
}

function SectionTitle({ icon: Icon, title, subtitle, tag, tagTone = "blue" }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-[var(--color-white)] text-blue-600">
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-semibold text-slate-900 sm:text-2xl">{title}</h2>
          {tag && (
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${TAG_TONES[tagTone] || TAG_TONES.blue}`}
            >
              {tag}
            </span>
          )}
        </div>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
    </div>
  );
}

function SubTitle({ children, icon: Icon }) {
  return (
    <div className="mt-8 flex items-center gap-2">
      {Icon && <Icon className="h-4 w-4 shrink-0 text-blue-600" />}
      <h3 className="text-base font-semibold text-slate-900 sm:text-lg">{children}</h3>
    </div>
  );
}

function P({ children }) {
  return <p className="mt-3 text-sm leading-relaxed text-slate-500 sm:text-[15px]">{children}</p>;
}

function Bullets({ items }) {
  return (
    <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-500 sm:text-[15px]">
      {items.map((item, index) => (
        <li key={index} className="flex gap-2.5">
          <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600/70" />
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Numbered({ items }) {
  return (
    <ol className="mt-3 space-y-2 text-sm leading-relaxed text-slate-500 sm:text-[15px]">
      {items.map((item, index) => (
        <li key={index} className="flex gap-3">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600/10 text-[11px] font-semibold text-blue-700">
            {index + 1}
          </span>
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ol>
  );
}

function Step({ n, title, children }) {
  return (
    <li className="flex gap-4">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-blue-500/30 bg-blue-600/10 text-sm font-semibold text-blue-700">
        {n}
      </span>
      <div className="min-w-0">
        <p className="font-medium text-slate-900">{title}</p>
        <div className="mt-1 text-sm leading-relaxed text-slate-500">{children}</div>
      </div>
    </li>
  );
}

const CALLOUT_TONES = {
  info: {
    wrap: "border-blue-500/20 bg-blue-600/5",
    icon: "text-blue-600",
    Icon: Info,
  },
  warn: {
    wrap: "border-amber-500/25 bg-amber-500/[0.07]",
    icon: "text-amber-600",
    Icon: AlertCircle,
  },
  success: {
    wrap: "border-emerald-500/25 bg-emerald-500/[0.07]",
    icon: "text-emerald-600",
    Icon: CheckCircle2,
  },
};

function Callout({ type = "info", title, children, className = "" }) {
  const tone = CALLOUT_TONES[type] || CALLOUT_TONES.info;
  const Icon = tone.Icon;
  return (
    <div className={`mt-4 flex gap-3 rounded-xl border px-4 py-3.5 text-sm leading-relaxed text-slate-500 ${tone.wrap} ${className}`}>
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${tone.icon}`} />
      <div className="min-w-0">
        {title && <p className="font-semibold text-slate-800">{title}</p>}
        <div className={title ? "mt-1" : ""}>{children}</div>
      </div>
    </div>
  );
}

function Card({ icon: Icon, title, text, tone = "blue", children, className = "" }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-[var(--color-white)] p-4 ${className}`}>
      <div className="flex items-center gap-2">
        {Icon && <Icon className={`h-4 w-4 ${tone === "emerald" ? "text-emerald-600" : "text-blue-600"}`} />}
        <p className="text-sm font-semibold text-slate-900">{title}</p>
      </div>
      {text && <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{text}</p>}
      {children}
    </div>
  );
}

function DocTable({ head, rows, minWidth = "min-w-[680px]" }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-[var(--color-white)]">
      <table className={`w-full ${minWidth} border-collapse text-left text-sm`}>
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/70">
            {head.map((cell) => (
              <th
                key={cell}
                scope="col"
                className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200/80">
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="align-top">
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  className={`px-4 py-3 text-[13px] leading-relaxed ${
                    cellIndex === 0 ? "font-medium text-slate-800" : "text-slate-500"
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Faq({ q, children }) {
  return (
    <details className="group rounded-xl border border-slate-200 bg-[var(--color-white)] px-4 py-3">
      <summary className="cursor-pointer list-none font-medium text-slate-900 marker:content-none [&::-webkit-details-marker]:hidden">
        <span className="flex items-center justify-between gap-3">
          <span>{q}</span>
          <span className="shrink-0 text-slate-500 transition group-open:rotate-90">
            <ChevronRight className="h-4 w-4" />
          </span>
        </span>
      </summary>
      <div className="mt-2 border-t border-slate-200 pt-2.5 text-sm leading-relaxed text-slate-500">
        {children}
      </div>
    </details>
  );
}

/* ------------------------------------------------------------------ */
/* Start here                                                           */
/* ------------------------------------------------------------------ */

function InfoPill({ icon: Icon, title, text }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-[var(--color-white)] p-4">
      <div className="flex items-center gap-2 text-blue-600">
        <Icon className="h-4 w-4" />
        <span className="text-sm font-semibold text-slate-900">{title}</span>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{text}</p>
    </div>
  );
}

function IntroSection({ goTo }) {
  return (
    <section id="intro" className="scroll-mt-24">
      <div className="relative overflow-hidden rounded-3xl border border-blue-500/15 bg-blue-600/[0.04] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-blue-600/10 blur-3xl" />
        <div className="relative">
          <p className="text-sm font-medium text-blue-600">Documentation</p>
          <h1 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Proovix worker &amp; manager guide
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-500">
            Everything you need to run field work on Proovix: workers check in and out with GPS
            and photo proof, managers assign tasks, verify the evidence, handle payslips and
            keep the team moving. Pick your role below and follow the step-by-step guide.
          </p>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => goTo("worker-basics")}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-medium text-white transition hover:bg-emerald-700"
            >
              <Briefcase className="h-4 w-4" />
              I am a worker
            </button>
            <button
              type="button"
              onClick={() => goTo("manager-basics")}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              <ListTodo className="h-4 w-4" />
              I am a manager
            </button>
            <Link
              to={AUTH_PATH}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-300 bg-[var(--color-white)] px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Open app
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <InfoPill icon={MapPin} title="Location proof" text="GPS is captured at check-in and check-out for site tasks." />
        <InfoPill icon={Camera} title="Photo proof" text="A fresh arrival photo and completion photo are required for every visit." />
        <InfoPill icon={ClipboardCheck} title="Manager review" text="Managers approve or reject the proof, then payslips are generated." />
      </div>

      <Callout type="info">
        This guide covers the two main Proovix workspaces: the <B>worker workspace</B> and the{" "}
        <B>manager workspace</B>. Every button name in this guide matches the English label you
        see inside the app.
      </Callout>
    </section>
  );
}

function RoleCard({ icon: Icon, role, tone, tagline, points, ctaLabel, onClick }) {
  const isWorker = tone === "emerald";
  return (
    <div
      className={`flex flex-col rounded-2xl border p-5 ${
        isWorker
          ? "border-emerald-500/20 bg-emerald-500/[0.04]"
          : "border-blue-500/20 bg-blue-600/[0.04]"
      }`}
    >
      <div className="flex items-center gap-2">
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-xl ${
            isWorker ? "bg-emerald-500/10 text-emerald-700" : "bg-blue-600/10 text-blue-700"
          }`}
        >
          <Icon className="h-4.5 w-4.5" />
        </span>
        <div>
          <h3 className="font-semibold text-slate-900">{role}</h3>
          <p className="text-xs text-slate-500">{tagline}</p>
        </div>
      </div>

      <ul className="mt-4 flex-1 space-y-2">
        {points.map((point) => (
          <li key={point} className="flex gap-2 text-sm leading-relaxed text-slate-500">
            <ChevronRight
              className={`mt-0.5 h-4 w-4 shrink-0 ${isWorker ? "text-emerald-600" : "text-blue-600"}`}
            />
            <span className="min-w-0">{point}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={onClick}
        className={`mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium text-white transition ${
          isWorker ? "bg-emerald-600 hover:bg-emerald-700" : "bg-blue-600 hover:bg-blue-700"
        }`}
      >
        {ctaLabel}
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function RolesSection({ goTo }) {
  return (
    <section id="roles" className="scroll-mt-24">
      <SectionTitle
        icon={Users}
        title="Worker or manager?"
        subtitle="Two workspaces, two sets of tools"
      />

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <RoleCard
          icon={Briefcase}
          role="Worker"
          tone="emerald"
          tagline="Field staff who complete site tasks"
          ctaLabel="Go to worker guide"
          onClick={() => goTo("worker-basics")}
          points={[
            "Joins a manager’s team by accepting an invite",
            "Sees only the tasks assigned to them",
            "Checks in and out on site with GPS and a photo",
            "Sees review results, payslips and rejection reasons",
            "Chats with their manager and updates their own profile",
            "Adds hourly rate and payment details before checking in",
          ]}
        />
        <RoleCard
          icon={ListTodo}
          role="Manager"
          tone="blue"
          tagline="Team leads who assign and verify field work"
          ctaLabel="Go to manager guide"
          onClick={() => goTo("manager-basics")}
          points={[
            "Requests manager access and waits for approval",
            "Invites available workers to build a team",
            "Creates tasks with due dates and optional site geofence",
            "Verifies check-in and check-out proof, approves or rejects work",
            "Reviews payslips, marks payments and downloads PDFs",
            "Uses live tracking, monthly reports, chat and plan billing",
          ]}
        />
      </div>

      <Callout type="warn" title="New here? Choose the right signup path">
        Workers register from the <B>Register</B> tab and land on <B>My invites</B> until they
        join a team. Managers use the <B>Manager</B> tab to request access and stay on the{" "}
        <B>Approval pending</B> screen until the request is approved.
      </Callout>
    </section>
  );
}

function StartSection() {
  return (
    <section id="start" className="scroll-mt-24">
      <SectionTitle
        icon={LogIn}
        title="Create account &amp; sign in"
        subtitle="Get into the right workspace"
      />

      <ol className="mt-6 space-y-5">
        <Step n={1} title="Open Proovix">
          Go to the Proovix website (or open the desktop app, which loads the same app), then
          select <B>Open app</B> or <B>Sign in</B>.
        </Step>
        <Step n={2} title="Pick the right tab">
          The auth screen has three tabs: <B>Sign in</B>, <B>Register</B>, and <B>Manager</B>.
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-500">
            <li>
              <B>Register</B> — for workers. Enter your full name, email and password.
            </li>
            <li>
              <B>Manager</B> — for managers. Open <B>Request manager access</B> and submit{" "}
              <B>Request access</B> with your full name, email and password.
            </li>
          </ul>
        </Step>
        <Step n={3} title="Workers: wait for an invite">
          After registering, a worker with no manager lands on <B>My invites</B>. Team features
          stay locked until you accept an invite from a manager. See{" "}
          <B>Invites &amp; joining a team</B> in the worker guide.
        </Step>
        <Step n={4} title="Managers: wait for approval">
          A manager request is created as <B>pending manager</B>. You stay on the{" "}
          <B>Approval pending</B> screen until the admin team approves you. After approval, use{" "}
          <B>Log out</B> and <B>Sign in</B> again to open the manager dashboard. New managers
          usually receive a one-time <B>Trial</B> plan (default 14 days, 10 workers, 50 tasks).
        </Step>
        <Step n={5} title="Verify your email and secure your account">
          Open your profile and verify your email with the 6-digit code if you are asked to.
          Choose a password of at least 6 characters and keep your login private.
        </Step>
      </ol>

      <DocTable
        head={["Account", "How to join", "First screen"]}
        rows={[
          [
            "Worker",
            "Register tab, then accept a manager invite from My invites",
            "My invites (tasks unlock after joining a team)",
          ],
          [
            "Manager",
            "Manager tab, then wait for approval; sign in again after approval",
            "Manager dashboard at /manager",
          ],
        ]}
        minWidth="min-w-[620px]"
      />
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Worker guide                                                         */
/* ------------------------------------------------------------------ */

function WorkerSections() {
  return (
    <>
      <WorkerBasicsSection />
      <WorkerPaymentSection />
      <WorkerCheckinSection />
      <WorkerInvitesSection />
      <WorkerReviewedSection />
      <WorkerChatSection />
      <WorkerHelpSection />
    </>
  );
}

function WorkerBasicsSection() {
  return (
    <section id="worker-basics" className="scroll-mt-24">
      <SectionTitle
        icon={Briefcase}
        tag="Worker guide"
        tagTone="emerald"
        title="Worker workspace &amp; dashboard"
        subtitle="What you see after signing in as a worker"
      />

      <P>
        <B>My tasks</B> is your home screen. Here you see every task your manager assigned to
        you, open its details, and check in or check out with photo and GPS proof. If you have
        not joined a manager yet, you are taken to <B>My invites</B> and team tools stay locked.
      </P>

      <SubTitle icon={Menu}>Your sidebar</SubTitle>
      <DocTable
        head={["Menu item", "What it is for"]}
        rows={[
          [
            "My tasks",
            "Assigned tasks, status, due date, site location and the Check in / Check out actions.",
          ],
          [
            "Reviewed tasks",
            "History of approved and rejected work, plus payslips and PDF downloads when paid.",
          ],
          [
            "My invites",
            "Invitations from managers. Accept to join a team or Reject to decline.",
          ],
          ["Chat", "Message your manager. Available only when your manager’s plan includes chat."],
          [
            "Profile",
            "Name, email, phone, hourly rate, payment details, password, photo and team membership.",
          ],
        ]}
        minWidth="min-w-[560px]"
      />

      <Bullets
        items={[
          <>
            <B>Before joining a team</B>, My tasks, Reviewed tasks and Chat are locked and an
            amber note says <B>Tasks are locked — Join a manager&apos;s team from My invites to
            unlock them.</B>
          </>,
          <>
            <B>Task progress</B> at the bottom of the sidebar shows how many of your tasks are
            completed or approved, for example <K>3 / 8 Tasks completed</K>.
          </>,
          <>
            Your user card shows your name, the role <B>Worker</B> and a <B>Log out</B> button.
            On desktop you can collapse the sidebar with the arrow on its edge.
          </>,
          <>
            <B>Count badges</B> appear on My tasks (pending or rejected tasks), My invites
            (pending invites) and Chat (unread messages).
          </>,
        ]}
      />

      <SubTitle icon={Bell}>The top bar</SubTitle>
      <Bullets
        items={[
          <>
            <B>Breadcrumbs</B> start with <B>Worker</B> and show your current page.
          </>,
          <>
            <B>Search box</B> with the placeholder <B>Search my tasks...</B> submits to{" "}
            <K>/worker?q=...</K>. Currently the top bar search does not filter the task cards;
            your tasks are already listed on the dashboard.
          </>,
          <>
            <B>Date chip</B> shows today&apos;s date. The <B>bell</B> shows unread notifications.
          </>,
          <>
            <B>Avatar</B> on the right opens your Profile. See{" "}
            <B>Chat, profile &amp; notifications</B> for the bell and profile details.
          </>,
        ]}
      />

      <SubTitle icon={ListChecks}>Dashboard at a glance</SubTitle>
      <Bullets
        items={[
          <>
            <B>Greeting header</B> — your name with the subtext “Check in at each site and
            upload proof of your work.” The <B>Payment details</B> button opens the quick
            payment setup modal.
          </>,
          <>
            <B>Four stat tiles</B> — <B>Total</B> (with completed count), <B>Pending</B>,{" "}
            <B>In progress</B> and <B>Completed</B>, each showing its share of all tasks.
          </>,
          <>
            <B>Deadlines ahead</B> — a bar chart of your tasks due over the next 7 days. If
            nothing is due it says <B>No deadlines in the next 7 days</B>; with no tasks at all
            it says <B>No tasks assigned yet</B>.
          </>,
          <>
            <B>Next up</B> — up to four active tasks (Pending or In progress) sorted by the
            nearest due date. Each row shows the task title, the site name (or “No site
            location”), the due date and a status pill.
          </>,
          <>
            <B>Payment details card</B> — shows <B>Saved</B> or <B>Missing</B> with your bank
            name and masked account number, plus <B>Update details</B> or{" "}
            <B>Add payment details</B>.
          </>,
          <>
            <B>Assigned to you</B> — the grid of task cards. With no tasks, an empty panel says{" "}
            <B>No tasks assigned</B> and explains that new tasks from your manager appear here.
          </>,
        ]}
      />

      <SubTitle icon={ClipboardCheck}>Task card explained</SubTitle>
      <P>
        Every assigned task appears as its own card. This is where you read the job and take
        action on it.
      </P>
      <DocTable
        head={["Area of the card", "What it shows"]}
        rows={[
          [
            "Header",
            "The label Field task, the task title, a short task ID such as #a1b2c3, and your current status badge.",
          ],
          [
            "Status badge",
            "Pending check-in, Checked in, You checked out, Completed, Approved or Rejected.",
          ],
          [
            "Description",
            "The instructions from your manager, or “No description provided for this field assignment.”",
          ],
          [
            "Work location",
            "The site name, Latitude, Longitude and Radius, with a Google Maps button to open directions. If the manager did not set a site pin, it says “No site location for this task” and “Your distance from a site is not checked for this task.”",
          ],
          [
            "Live location banner",
            "While you are checked in, a green banner says “Live location sharing is on — until check-out”.",
          ],
          [
            "Rejection box",
            "If your proof was rejected, a red box says “Rejected - fix the issue and check in again” and shows the manager’s reason.",
          ],
          [
            "Task information",
            "Due date and who assigned the task (Assigned by).",
          ],
          [
            "Proof photo area",
            "The required photo for the next step: Check-in arrival photo, Completion / check-out proof photo, or New arrival photo for re-check-in. JPG, PNG or WEBP up to 10 MB.",
          ],
          [
            "Actions",
            "View details opens more information. The larger button changes between Need photo, Check in, Check out, Check in again, Locating... and the final state.",
          ],
        ]}
        minWidth="min-w-[680px]"
      />

      <Callout type="info">
        <B>View details</B> opens the <B>Task details</B> modal with the full task ID, status,
        description, rejection reason if any, task reference images (click to open full size),
        due date, assigned by, and the site location with Latitude, Longitude, Radius and a
        Maps link. At the bottom is <B>Close</B>.
      </Callout>
    </section>
  );
}

function WorkerPaymentSection() {
  return (
    <section id="worker-payment" className="scroll-mt-24">
      <SectionTitle
        icon={Wallet}
        tag="Worker guide"
        tagTone="emerald"
        title="Set up hourly rate &amp; payment details"
        subtitle="Required before your first check-in"
      />

      <Callout type="warn" title="Do this first">
        You cannot check in until your profile has an <B>hourly rate greater than 0</B> and a
        complete <B>payment method</B>. Otherwise the app stops you with the message{" "}
        <B>Please set up your payment method and hourly rate before checking in.</B> Your
        manager cannot fill these details for you.
      </Callout>

      <SubTitle icon={CreditCard}>Quick way: Payment details modal</SubTitle>
      <Numbered
        items={[
          <>
            On the dashboard, click <B>Payment details</B> in the header or{" "}
            <B>Add payment details / Update details</B> in the payment card.
          </>,
          <>
            The modal <B>Add payment details</B> opens with the subtitle “We need these to send
            you your payments.”
          </>,
          <>
            Fill in: <B>Bank name</B> (for example Meezan Bank), <B>Account number or IBAN</B>,{" "}
            <B>Account holder name</B>, and choose your <B>Mobile wallet</B> (JazzCash or
            Easypaisa).
          </>,
          <>
            Click <B>Save details</B>. If any field is empty you see “Fill in all payment
            details before saving.” If saving fails you see “Could not save your details.
            Please try again.”
          </>,
        ]}
      />

      <SubTitle icon={UserCircle}>Complete way: Profile page</SubTitle>
      <P>
        Open <B>Profile</B> from the sidebar or avatar and complete two sections:
      </P>
      <DocTable
        head={["Section", "What to enter", "Rules"]}
        rows={[
          [
            "Work information",
            "Hourly rate (PKR)",
            "Enter your rate per hour, for example 25. Your pay is calculated as working hours × hourly rate.",
          ],
          [
            "Payment details — Bank",
            "Bank name, Account holder name, Bank account number",
            "Fill all three bank fields, or leave all three empty. Filling only one or two gives: “Fill in all three bank fields: bank name, account holder name and account number.”",
          ],
          [
            "Payment details — Wallet",
            "JazzCash / Easypaisa number",
            "Enter an 11-digit number in the format 03XXXXXXXXX. An invalid number gives: “Enter a valid JazzCash / Easypaisa number, like 03XXXXXXXXX.”",
          ],
        ]}
        minWidth="min-w-[680px]"
      />

      <Bullets
        items={[
          <>
            You can add a bank account, a mobile wallet number, or both. With neither, saving
            shows: <B>Add a bank account or a JazzCash / Easypaisa number.</B>
          </>,
          <>
            Changes are not automatic. After editing, press <B>Save changes</B> at the bottom.
            A success message reads <B>Your changes have been saved.</B>
          </>,
          <>
            These details are printed on your payslip so your manager knows where to send your
            payment. Keep them accurate and tell your manager if you change your number.
          </>,
        ]}
      />
    </section>
  );
}

function WorkerCheckinSection() {
  return (
    <section id="worker-checkin" className="scroll-mt-24">
      <SectionTitle
        icon={MapPin}
        tag="Worker guide"
        tagTone="emerald"
        title="Check in &amp; check out on site"
        subtitle="How field proof is captured, step by step"
      />

      <P>
        Every visit has two moments: <B>check in</B> when you arrive at the site, and{" "}
        <B>check out</B> when you finish. Both steps need a fresh photo. If the task has a site
        pin, both steps also need your GPS location inside the allowed radius.
      </P>

      <SubTitle icon={ListChecks}>Before you tap Check in</SubTitle>
      <Bullets
        items={[
          <>
            The task is assigned to you and is in <B>Pending check-in</B> (or <B>Rejected</B> if
            you are retrying).
          </>,
          <>
            Your <B>hourly rate</B> and <B>payment details</B> are saved in Profile.
          </>,
          <>
            You are physically at the site, and location permission is allowed for Proovix in
            your browser or phone settings.
          </>,
          <>
            Your phone has a working camera and enough battery for two photos.
          </>,
        ]}
      />

      <SubTitle icon={Navigation}>Check-in steps</SubTitle>
      <ol className="mt-5 space-y-5">
        <Step n={1} title="Read the task first">
          Open <B>View details</B> on the task card to read the description, task images, due
          date, site name, radius and coordinates. Use the map icon to get directions to the
          site.
        </Step>
        <Step n={2} title="Attach your arrival photo">
          In the area labeled <B>Check-in arrival photo * required</B>, click <B>Choose</B> and
          pick a fresh photo of the site or arrival proof. Allowed: JPG, PNG or WEBP, up to 10
          MB. After selecting, the file name appears with “Photo selected” and you can remove
          it with the X button.
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Wrong file type: “Please choose an image file (JPG, PNG or WEBP).”</li>
            <li>File too big: “Photo is too large. Choose one under 10 MB.”</li>
          </ul>
        </Step>
        <Step n={3} title="Tap Check in while you are on site">
          The button shows <B>Locating...</B> while your device GPS is read. Keep the page
          open and wait for the result. Do not refresh or close the app during this step.
        </Step>
        <Step n={4} title="Check the result">
          On success: toast <B>Check-in successful!</B>, the card badge changes to{" "}
          <B>Checked in</B>, and the green banner “Live location sharing is on — until
          check-out” appears. The photo selection is cleared and the main button becomes{" "}
          <B>Check out</B>.
        </Step>
      </ol>

      <SubTitle icon={ClipboardCheck}>Check-out steps</SubTitle>
      <ol className="mt-5 space-y-5">
        <Step n={1} title="Select your completion photo">
          Stay on site and attach a new photo under <B>Completion / check-out proof photo</B>.
          A new photo is required for check-out even if you already sent an arrival photo.
        </Step>
        <Step n={2} title="Tap Check out">
          The button shows <B>Locating...</B> while GPS is captured and the proof is uploaded.
        </Step>
        <Step n={3} title="Check the result">
          On success a toast appears: <B>Check-out successful! Task marked as completed.</B>{" "}
          For a shared task it may say <B>Check-out successful! The task stays open until all
          assigned workers check out.</B> The badge becomes <B>You checked out</B> or{" "}
          <B>Completed</B>, live sharing stops, and the task waits for your manager to review
          it in Verification &amp; Approval.
        </Step>
      </ol>

      <SubTitle icon={Target}>Geofence and GPS rules</SubTitle>
      <DocTable
        head={["Task type", "What is required"]}
        rows={[
          [
            "Task WITH a site pin",
            "GPS is required at check-in AND at check-out. You must be within the allowed radius (default 100 m) plus a GPS accuracy allowance of up to 50 m. GPS accuracy weaker than about 100 m is rejected.",
          ],
          [
            "Task WITHOUT a site pin",
            "GPS is optional. You can check in and out even if location is blocked or unavailable, and your distance from a site is not checked. Location is still sent when your device provides it.",
          ],
          [
            "Radius options set by the manager",
            "50 m, 100 m (default), 250 m, 500 m or 1000 m. The radius is shown on your task card and in Task details.",
          ],
        ]}
        minWidth="min-w-[680px]"
      />

      <Callout type="warn" title="Check-out also checks your location">
        For a site task you must be inside the allowed radius again when you check out. If you
        leave the site and try to check out from far away, the server rejects it. Return to
        the allowed area and try again. If that is impossible, contact your manager.
      </Callout>

      <SubTitle icon={AlertCircle}>Common check-in and check-out messages</SubTitle>
      <DocTable
        head={["Message you see", "What it means and what to do"]}
        rows={[
          [
            "Location permission is blocked. Allow location for this site in your browser settings, then try again.",
            "Your browser is blocking location. Open the site settings (the lock icon in the address bar) and allow Location, then retry.",
          ],
          [
            "Your location is not available. Turn on GPS (location) on your phone and try again.",
            "Location is off on the device. Enable GPS / Location services and retry.",
          ],
          [
            "Getting your location took too long. Go to an open area and try again.",
            "The GPS request timed out. Move outdoors, wait a few seconds and tap the button again.",
          ],
          [
            "Your GPS signal is weak (accurate to about X m). Move to an open area, wait a few seconds and try again.",
            "Your reported accuracy is worse than about 100 m. Go outside, away from walls and roofs, wait for a better fix and retry.",
          ],
          [
            "Check-in failed! You are about X m from the site, but the allowed distance is Y m. (Your GPS accuracy is about Z m.)",
            "You are outside the geofence. Move closer to the site pin and retry. The same message with “Check-out failed!” appears at check-out.",
          ],
          [
            "Your location is required to check in. Turn on GPS and try again. (or ...to check out...)",
            "The task has a site pin but no coordinates reached the server. Allow location access and retry.",
          ],
          [
            "Task ID and check-in photo are required / Task ID and check-out photo are required",
            "No photo was attached. Select a photo before pressing the button.",
          ],
          [
            "You have already checked in for this task / You have already completed this task",
            "Your card is already past that step. Check the badge: Checked in means continue to check-out; You checked out or Completed means the visit is done.",
          ],
          [
            "You have not checked in for this task yet",
            "You tried to check out before a successful check-in, or your check-in did not finish. Check in first.",
          ],
          [
            "This task has already been approved for you.",
            "The manager already approved this task. No more check-ins are needed.",
          ],
          [
            "This task is not assigned to you",
            "Your task list is out of date. Refresh the page; ask your manager to confirm the assignment if it continues.",
          ],
        ]}
        minWidth="min-w-[760px]"
      />

      <Callout type="success" title="Tips for a clean GPS reading">
        Go outdoors, stand still for a few seconds and avoid basements or thick roofs. Keep the
        browser page in the foreground while it says Locating... Turn on precise location if
        your phone offers it. If the signal keeps failing, retry a few steps away from walls
        while staying inside the allowed radius.
      </Callout>

      <SubTitle icon={RefreshCw}>If your work is rejected: fix and re-check in</SubTitle>
      <P>
        Rejection is not the end of the task. When a manager rejects your proof, your card
        shows the <B>Rejected</B> badge and a red box titled “Rejected - fix the issue and check
        in again” with the manager’s reason. You also get a notification.
      </P>
      <Numbered
        items={[
          <>
            Read the rejection reason carefully and fix the problem (clearer photo, correct
            time on site, complete visit, and so on).
          </>,
          <>
            On the card, attach a new photo under <B>New arrival photo for re-check-in</B> —
            the button reads <B>Check in again</B> once a photo is selected.
          </>,
          <>
            Complete the work, add a new completion photo and press <B>Check out</B> again.
          </>,
          <>
            A fresh verification card goes to your manager for review. The earlier rejected
            attempt stays in your Reviewed tasks history and may show as an earlier attempt in
            reports.
          </>,
        ]}
      />
    </section>
  );
}

function WorkerInvitesSection() {
  return (
    <section id="worker-invites" className="scroll-mt-24">
      <SectionTitle
        icon={UserPlus}
        tag="Worker guide"
        tagTone="emerald"
        title="Invites &amp; joining a team"
        subtitle="How workers get linked to a manager"
      />

      <P>
        Workers register without a manager. To start receiving tasks, a manager must invite
        you and you must accept. A worker can belong to only <B>one manager at a time</B>.
      </P>
      <Callout type="info" title="Workers can invite managers too">
        On <B>My invites</B> any worker can send a join request to any manager, even while
        already on a team. When the manager approves, the worker&apos;s manager is switched to
        that manager. Managers see join requests on <B>Pending Invites</B> with Accept and
        Reject buttons.
      </Callout>

      <SubTitle icon={Mail}>The My invites page</SubTitle>
      <Bullets
        items={[
          <>
            Heading <B>My invites</B> with a count badge and the subtitle “Managers who invited
            you, requests you sent, and managers you can invite to be your manager.”
          </>,
          <>
            <B>Invitations from managers</B> lists incoming invites. Each card shows the
            manager’s name, email, when you received it and a status badge. Pending invites
            show <B>Reject</B> and <B>Accept</B> buttons.
          </>,
          <>
            <B>Sent requests</B> lists managers you invited, with a status badge showing your
            pending, accepted or rejected request.
          </>,
          <>
            <B>Find a manager</B> lists every manager you can invite. Your current manager
            shows “Your manager”; a manager you already invited shows “Request sent”; a manager
            who already invited you shows “Invite pending”; everyone else has an <B>Invite</B>{" "}
            button. You can invite a new manager even while you already have one — if they
            approve, they become your manager.
          </>,
          <>
            When you have 6 or more entries, a search box appears: <B>Search by manager name
            or email</B>. Entries are sorted newest first.
          </>,
        ]}
      />

      <SubTitle icon={CheckCircle2}>Accept or reject an invite</SubTitle>
      <ol className="mt-5 space-y-5">
        <Step n={1} title="Open My invites">
          Sign in and open <B>My invites</B> from the sidebar. Free workers land on this page
          automatically.
        </Step>
        <Step n={2} title="Check who sent it">
          Make sure you recognise the manager’s name and email. If you are unsure, ask the
          manager before accepting.
        </Step>
        <Step n={3} title="Press Accept">
          The button shows <B>Accepting...</B> while it works. On success the invite is
          accepted, you join that manager’s team, and your sidebar unlocks My tasks and Reviewed
          tasks. Chat unlocks only when the manager’s active plan includes chat (Trial, Pro or
          Enterprise).
        </Step>
        <Step n={4} title="Or press Reject">
          The button shows <B>Rejecting...</B>. The invite is declined and you stay free to
          accept a different manager’s invite. A rejected invite cannot be undone; the manager
          would need to send a new one.
        </Step>
      </ol>

      <Bullets
        items={[
          <>
            <B>One manager at a time:</B> once you accept an invite, other managers cannot add
            you to their team unless you leave your current team first.
          </>,
          <>
            If accepting or rejecting fails, a red alert appears at the top of the page with
            the server message and a close button. Try again after reading it.
          </>,
          <>
            Your manager cannot cancel an invitation from their side in the current app. If
            an invite was sent by mistake, use <B>Reject</B>.
          </>,
        ]}
      />

      <SubTitle icon={LogOut}>Leaving a team</SubTitle>
      <Numbered
        items={[
          <>
            Open <B>Profile</B> and scroll to <B>Team membership</B> (“You are currently part
            of a manager&apos;s team.”).
          </>,
          <>
            Click <B>Leave this team</B>. A browser confirmation asks: “Leave your manager&apos;s
            team? You will lose access to team tasks until you join a team again.”
          </>,
          <>
            Confirm to leave. The button shows <B>Leaving...</B>, a toast reports{" "}
            <B>Left the team successfully</B>, and you return to the free-worker state with
            tasks and chat locked until you accept a new invite.
          </>,
        ]}
      />
      <Callout type="warn">
        Leaving removes your access to the team&apos;s tasks right away. Before leaving, make
        sure you have no active task in progress and no unpaid payslip you still need to
        discuss with your manager.
      </Callout>
    </section>
  );
}

function WorkerReviewedSection() {
  return (
    <section id="worker-reviewed" className="scroll-mt-24">
      <SectionTitle
        icon={ClipboardCheck}
        tag="Worker guide"
        tagTone="emerald"
        title="Reviewed tasks &amp; payslips"
        subtitle="Your approved and rejected history"
      />

      <P>
        Open <B>Reviewed tasks</B> from the sidebar to see what your manager approved or
        rejected, read messages, and view your payslip.
      </P>

      <SubTitle icon={Search}>Filters and search</SubTitle>
      <Bullets
        items={[
          <>
            Tabs <B>All</B>, <B>Approved</B> and <B>Rejected</B>, each with a count.
          </>,
          <>
            Search box <B>Search task, person or message</B>, which matches task titles,
            manager names and emails, and messages or reasons.
          </>,
          <>
            Sort toggle <B>Newest first</B> / <B>Oldest first</B>.
          </>,
          <>
            The list loads 10 tasks at a time. The footer shows “Showing X of Y tasks” and a{" "}
            <B>Show more</B> button when more rows exist. Tap a row to expand or collapse it.
          </>,
        ]}
      />

      <SubTitle icon={ClipboardCheck}>Row types</SubTitle>
      <DocTable
        head={["Row", "What it shows"]}
        rows={[
          [
            "Approved",
            "Approved badge, the task title, Reviewed by (manager name and email), date, the approval message, a View payslip button, and a Paid or Unpaid badge.",
          ],
          [
            "Rejected",
            "Rejected badge, Reviewed by, date, the manager’s rejection reason, and No payslip.",
          ],
          [
            "Paid payslip",
            "A download icon next to View payslip, and a Download PDF button inside the payslip modal.",
          ],
          [
            "Unpaid payslip",
            "Shows the Unpaid badge. The Pay button is not shown to workers — only the manager marks a payslip paid.",
          ],
        ]}
        minWidth="min-w-[640px]"
      />
      <Callout type="info">
        Empty states: with no history you see <B>No reviewed tasks yet</B>. If filters or
        search hide everything you see <B>No tasks found</B> with a <B>Clear search and
        filter</B> button.
      </Callout>

      <SubTitle icon={Receipt}>Reading your payslip</SubTitle>
      <P>
        Press <B>View payslip</B> on an approved row to open the <B>Payslip</B> modal
        (subtitle “Proovix payment record”). It contains:
      </P>
      <Bullets
        items={[
          <>
            The <B>total payment</B> and a <B>Paid</B> or <B>Unpaid</B> badge, with the
            calculation summary (hourly rate × working hours).
          </>,
          <>
            <B>Task information</B> — task name, task ID and task status.
          </>,
          <>
            <B>Payment breakdown</B> — hourly rate, working hours, calculation and total
            amount.
          </>,
          <>
            <B>Approved by</B> — manager name and email.
          </>,
          <>
            <B>Record details</B> — approved on, payslip generated, payslip ID, and paid on
            once paid.
          </>,
          <>
            <B>Payment account</B> — account holder, bank or wallet, account number, and
            JazzCash / Easypaisa details from your profile. Keep this private when sharing
            screenshots.
          </>,
        ]}
      />

      <SubTitle icon={Wallet}>How you get paid</SubTitle>
      <Numbered
        items={[
          <>
            Your manager approves your task and a payslip is generated as{" "}
            <B>hours worked × your hourly rate</B>.
          </>,
          <>
            Your manager sends the money to your saved bank or wallet account outside the app.
          </>,
          <>
            After sending it, the manager presses <B>Pay</B> in Review &amp; Payment. The
            payslip then changes from <B>Unpaid</B> to <B>Paid</B>.
          </>,
          <>
            Once it is <B>Paid</B>, a <B>Download PDF</B> button appears for you in the
            payslip modal. Unpaid payslips cannot be downloaded.
          </>,
        ]}
      />

      <Callout type="warn">
        The <B>Pay</B> button does not transfer money. If your payslip still shows Unpaid
        after you received the payment, ask your manager to press Pay on that payslip. If
        your hours, rate or account details look wrong, contact your manager before the
        payment is sent.
      </Callout>
    </section>
  );
}

function WorkerChatSection() {
  return (
    <section id="worker-chat" className="scroll-mt-24">
      <SectionTitle
        icon={MessageCircle}
        tag="Worker guide"
        tagTone="emerald"
        title="Chat, profile &amp; notifications"
        subtitle="Everything else in your workspace"
      />

      <SubTitle icon={MessageCircle}>Chat with your manager</SubTitle>
      <P>
        Open <B>Chat</B> from the Team section of the sidebar. It is a single conversation
        between you and your manager, headed <B>Chat</B> with the subtitle “Message your
        manager”.
      </P>
      <Bullets
        items={[
          <>
            <B>No manager yet:</B> if you have not joined a team, the page shows{" "}
            <B>No manager yet</B> with a <B>View my invites</B> button.
          </>,
          <>
            <B>Plan lock:</B> team chat needs an active chat-capable plan on your manager&apos;s
            subscription (Trial, Pro or Enterprise). On Free, Basic or an expired plan the Chat
            sidebar item shows a Pro badge and the page shows <B>Chat is locked</B>, asking your
            manager to upgrade the team plan. Workers cannot bypass this lock.
          </>,
          <>
            Type in <B>Type a message...</B> and press Send. Messages are limited to 2000
            characters.
          </>,
          <>
            Attach a file with the <B>Attach media</B> button. Only one file can be attached at
            a time; you can preview it, remove it, or pick another to replace it. The picker
            accepts image, video and audio files up to 25 MB, but the server currently
            accepts images only, up to 10 MB. Use images under 10 MB for reliable sending.
          </>,
          <>
            Your own messages have a delete (trash) icon. Clicking it asks{" "}
            <B>Delete this message?</B> in a browser confirmation before deleting.
          </>,
          <>
            Image messages open in a full-screen preview with a download button. Unread
            messages count appears on the Chat sidebar item and clears when you open the
            conversation.
          </>,
        ]}
      />

      <SubTitle icon={UserCircle}>Profile and account settings</SubTitle>
      <P>
        Open <B>Profile</B> from the sidebar or the avatar in the top bar. The page is headed{" "}
        <B>Account settings</B>.
      </P>
      <DocTable
        head={["Area", "What you can do"]}
        rows={[
          [
            "Profile photo",
            "Click the camera icon, choose JPEG, PNG or WEBP up to 5 MB. You see “New photo selected. Save changes to apply it.” Press Save changes to apply.",
          ],
          [
            "Left summary card",
            "Your name, email, role badge Worker, member since, Verified badge when verified, phone number, hourly rate, and a Unique account ID with a copy button.",
          ],
          [
            "Personal details",
            "Edit Full name, Email address and Phone number. If you change your email, the summary shows “Save changes to update your email.”",
          ],
          [
            "Work information",
            "Set Hourly rate (PKR), used for your work-related pay calculations.",
          ],
          [
            "Payment details",
            "Bank name, Account holder name, Bank account number and JazzCash / Easypaisa number. Add a full bank account, a wallet number, or both.",
          ],
          [
            "Security settings",
            "New password field with show/hide and a strength meter (Too weak, Weak, Fair, Good, Strong). Leave it empty to keep your current password. A new password must be at least 6 characters.",
          ],
          [
            "Team membership",
            "Leave this team. See Invites & joining a team above.",
          ],
        ]}
        minWidth="min-w-[700px]"
      />

      <SubTitle icon={CheckCircle2}>Verify your email</SubTitle>
      <Numbered
        items={[
          <>
            If your email is not verified, the left card shows a <B>Verify your email</B> link.
            Click it to open the <B>Verify your email</B> modal.
          </>,
          <>
            Press <B>Send verification code</B>. A 6-digit code is sent to your email; the
            message says it may take a minute to arrive.
          </>,
          <>
            Enter the code in <B>Verification code</B> and press <B>Verify code</B>. The button
            stays disabled until all 6 digits are entered.
          </>,
          <>
            If the code does not arrive, wait for the countdown (Resend code in 60s) and press{" "}
            <B>Resend code</B>. Check spam or junk too.
          </>,
          <>
            To verify a different email, change it in Personal details and save first, then
            verify the new address.
          </>,
        ]}
      />

      <Callout type="warn" title="Saving changes">
        Profile edits are never automatic. The sticky bar at the bottom shows{" "}
        <B>Unsaved changes</B> or <B>Everything is up to date</B>. Press <B>Save changes</B>{" "}
        (it changes to Saving...) or <B>Discard</B> to reset. Success shows “Your changes have
        been saved.”
      </Callout>

      <SubTitle icon={Bell}>Notifications</SubTitle>
      <Bullets
        items={[
          <>
            The bell in the top bar shows an unread badge (up to 9+). New task assignments,
            approval and rejection results, and other updates appear in the dropdown.
          </>,
          <>
            Opening the dropdown marks unread notifications as read, which clears the badge.
          </>,
          <>
            The <B>Sound</B> button enables notification sounds. Each notification has a
            delete icon to remove it. With no notifications the dropdown says{" "}
            <B>No notifications</B>.
          </>,
        ]}
      />
    </section>
  );
}

function WorkerHelpSection() {
  const rows = [
    [
      "I registered but see no tasks",
      "You need to join a team first. Open My invites and accept an invite from a manager. After joining, tasks appear on My tasks as soon as the manager assigns them.",
    ],
    [
      "Sidebar says “Tasks are locked”",
      "You are not linked to a manager yet. Accept an invite in My invites to unlock My tasks, Reviewed tasks and Chat.",
    ],
    [
      "Check-in says “Please set up your payment method and hourly rate before checking in.”",
      "Open Profile, set Hourly rate (PKR) above 0 and fill in your payment details (bank account, wallet number, or both). Save changes, then try again.",
    ],
    [
      "Check in / Check out button will not respond",
      "The button stays disabled until you attach a photo. The hint says “Please capture or attach a proof photo first.” Select an image under 10 MB first.",
    ],
    [
      "Location permission is blocked",
      "Open your browser site settings for Proovix and allow Location. On phones, also turn on system GPS / Location services.",
    ],
    [
      "GPS signal is weak or takes too long",
      "Move outdoors, stand still for a few seconds, keep the page in the foreground and retry. Indoor GPS is often not accurate enough for a small site radius.",
    ],
    [
      "Check-in or Check-out failed because you are too far from the site",
      "Your distance is greater than the allowed radius plus the GPS allowance. Move inside the circle shown by the site radius and retry. Check-out also requires you to be inside the radius.",
    ],
    [
      "I already checked in and left the site, now check-out fails",
      "Return inside the allowed radius and try check-out again. If that is impossible, contact your manager — the visit cannot be approved without a completed check-out.",
    ],
    [
      "My task was rejected",
      "Read the reason in the red box on the card. Fix the issue, select a new arrival photo, press Check in again, finish the work, then check out with a new completion photo.",
    ],
    [
      "Photo will not upload",
      "Use JPG, PNG or WEBP under 10 MB. If the error mentions file type or size, pick a smaller or different image.",
    ],
    [
      "“You have already checked in” or “You have already completed this task”",
      "That step is already recorded. Check the badge on the task card. If the card looks out of date, refresh the page.",
    ],
    [
      "I lost my invite",
      "Open My invites. If it is not there, the invite may have been rejected or sent to another email. Ask the manager to invite your registered email again.",
    ],
    [
      "Chat shows “No manager yet”",
      "Chat opens once you are linked to a manager. Open My invites and accept a manager's invite (or send a request to a manager and wait for approval).",
    ],
    [
      "Chat is locked",
      "Chat depends on your manager’s plan. Ask your manager to upgrade to an active Trial, Pro or Enterprise plan. Until then keep using notifications and tasks.",
    ],
    [
      "Video or audio attachment fails in Chat",
      "The picker allows them, but the server currently accepts images only, up to 10 MB. Send an image under 10 MB instead.",
    ],
    [
      "My payslip shows Unpaid after my manager sent the money",
      "Only the manager can mark it paid. Ask the manager to open Review & Payment and press Pay on that payslip.",
    ],
    [
      "I cannot download my payslip PDF",
      "PDF download appears only when the payslip is Paid. Unpaid payslips show the Unpaid badge and no Download PDF button.",
    ],
    [
      "Email verification code is not arriving",
      "Check spam or junk, confirm your email address is typed correctly, wait for the countdown and resend. Codes and resend have a 60-second wait.",
    ],
    [
      "I forgot my password",
      "Ask your manager or platform support for help regaining access. While signed in, you can change the password in Profile, Security settings.",
    ],
  ];

  return (
    <section id="worker-help" className="scroll-mt-24">
      <SectionTitle
        icon={AlertCircle}
        tag="Worker guide"
        tagTone="emerald"
        title="Worker troubleshooting"
        subtitle="Quick fixes for the most common problems"
      />
      <DocTable head={["Problem", "What to do"]} rows={rows} minWidth="min-w-[760px]" />
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Manager guide                                                        */
/* ------------------------------------------------------------------ */

function ManagerSections() {
  return (
    <>
      <ManagerBasicsSection />
      <ManagerTeamSection />
      <ManagerTasksSection />
      <ManagerVerifySection />
      <ManagerLiveSection />
      <ManagerPaymentSection />
      <ManagerReportsSection />
      <ManagerChatSection />
      <ManagerPlansSection />
      <ManagerProfileSection />
      <ManagerHelpSection />
    </>
  );
}

function ManagerBasicsSection() {
  return (
    <section id="manager-basics" className="scroll-mt-24">
      <SectionTitle
        icon={ListTodo}
        tag="Manager guide"
        title="Manager access, layout &amp; dashboard"
        subtitle="From request to first task"
      />

      <SubTitle icon={LogIn}>Requesting manager access</SubTitle>
      <ol className="mt-5 space-y-5">
        <Step n={1} title="Open the Manager tab">
          On the auth screen choose the <B>Manager</B> tab. The panel is headed{" "}
          <B>Request manager access</B> and the submit button says <B>Request access</B>.
        </Step>
        <Step n={2} title="Submit your details">
          Enter your full name, email and password, then press <B>Request access</B>. Your
          account is created with the <B>pending manager</B> role.
        </Step>
        <Step n={3} title="Wait on the Approval pending screen">
          The screen shows <B>Approval pending</B> and a <B>Waiting for approval</B> badge. Your
          request is reviewed by the admin team; you cannot open the manager dashboard until
          it is approved. You can use <B>Log out</B> from this screen.
        </Step>
        <Step n={4} title="Sign in again after approval">
          Once approved, your role becomes manager and your subscription is set up. New
          managers usually receive a one-time <B>Trial</B> plan (default: 14 days, 10 workers,
          50 tasks). Sign out and sign in again, and you land on the manager dashboard.
        </Step>
      </ol>
      <Callout type="info">
        Still seeing Approval pending after approval? Use <B>Log out</B> and sign in again. If
        it persists, ask the admin team to confirm your role and subscription.
      </Callout>

      <SubTitle icon={Menu}>Sidebar layout</SubTitle>
      <DocTable
        head={["Section", "Item", "What it does"]}
        rows={[
          ["Overview", "Dashboard", "Main workspace: stats, chart, team preview and the All tasks table."],
          ["Work", "Verification & Approval", "Review worker check-in/check-out proof and approve, reject or delete it."],
          ["Work", "Review & Payment", "Approved and rejected history, payslips, Pay button and PDF downloads."],
          ["Work", "Reports", "Monthly work report with hours, amounts, worker and site breakdowns. Pro-locked."],
          ["Team", "Chat", "Message your assigned workers. Pro-locked."],
          ["Team", "Available Workers", "Find workers without a manager and invite them to your team."],
          ["Team", "Pending Invites", "Approve worker join requests and see invitations you sent."],
          ["Account", "All Plans", "Plans, limits, upgrades, manual payment and cancel subscription."],
          ["Account", "Profile", "Your details, password, email verification, subscription summary and account ID."],
        ]}
        minWidth="min-w-[760px]"
      />

      <Bullets
        items={[
          <>
            <B>Sidebar badges:</B> Verification &amp; Approval shows how many proofs are ready to
            review; Review &amp; Payment shows how many payslips are Unpaid; Pending Invites
            shows pending invitations; Chat shows total unread messages. Numbers above 99 show
            as 99+.
          </>,
          <>
            <B>Locked items:</B> Reports and Chat show a Pro badge and lock icon unless your
            plan is an active Trial, Pro or Enterprise plan. Opening them is covered in their
            sections below.
          </>,
          <>
            <B>Plan mini-card:</B> the bottom of the sidebar shows your plan name and{" "}
            <B>Workers on your team</B> with a count against the plan limit. This count shows
            linked workers only, while the limit itself counts linked workers plus pending
            invites.
          </>,
          <>
            <B>User card:</B> shows your name, role Manager, a Profile link and <B>Log out</B>.
            You can collapse the sidebar on desktop; on mobile use the menu button in the top
            bar and tap outside the sidebar to close it.
          </>,
        ]}
      />

      <SubTitle icon={Bell}>Top bar and notifications</SubTitle>
      <Bullets
        items={[
          <>
            <B>Breadcrumbs</B> start with <B>Manager</B> and show the current page.
          </>,
          <>
            <B>Search box</B> with the placeholder <B>Search tasks, workers...</B> navigates to{" "}
            <K>/manager?q=...</K>. Currently the dashboard table does not read that parameter;
            use the search inside <B>All tasks</B> instead (placeholder{" "}
            <B>Search by title or site</B>).
          </>,
          <>
            <B>Date chip</B>, <B>notification bell</B> with an unread badge, and your{" "}
            <B>avatar</B> that opens Profile.
          </>,
          <>
            Opening the bell marks unread notifications as read and clears the badge. The
            dropdown groups unread items and earlier ones, has a <B>Sound</B> button, a delete
            icon on every notification, and shows <B>No notifications</B> when empty.
          </>,
        ]}
      />

      <SubTitle icon={Crown}>Dashboard</SubTitle>
      <Bullets
        items={[
          <>
            <B>Greeting header</B> — time-of-day greeting with your name, the line “Here&apos;s
            what your field team is doing today.”, a chip with your team&apos;s worker count,
            and the primary <B>Assign task</B> button.
          </>,
          <>
            <B>Plan banner</B> — appears under the greeting with plan status and a CTA. Free
            shows “Free plan with lifetime access.” with Upgrade; Pro shows “Premium access is
            active for your team.” with Manage; a plan ending soon shows days left; an expired
            plan shows “Your plan has expired. Upgrade to keep full access.” with Renew plan.
            Non-expired banners can be hidden for the current visit with X; the expired banner
            cannot be dismissed.
          </>,
        ]}
      />

      <DocTable
        head={["Stat tile", "What it counts"]}
        rows={[
          ["Total tasks", "All tasks you created, with the completed count as a hint."],
          ["Pending", "Tasks where no worker has started yet."],
          ["In progress", "Tasks where work is underway or a worker is checked in."],
          ["Completed", "Field work finished, waiting for your review or other workers."],
          ["Approved", "Tasks where every assigned worker is approved."],
          ["Rejected", "Tasks whose remaining workers were rejected."],
        ]}
        minWidth="min-w-[560px]"
      />

      <Callout type="info" title="How multi-worker task status works">
        A task with several assigned workers is aggregated from all of them. One worker being
        approved does not approve the whole task; it becomes <B>Approved</B> only when every
        assigned worker is approved. If some workers are still pending or in progress, the task
        stays open even after one worker finishes.
      </Callout>

      <Bullets
        items={[
          <>
            <B>Task activity chart</B> — switch between <B>7D</B>, <B>14D</B> and <B>30D</B>.
            Two series show how many tasks were <B>Created</B> and how many are <B>Due</B> on
            each day.
          </>,
          <>
            <B>Your team card</B> — shows how many workers are on your team, a map-style radar
            preview with worker pins, a quick worker list with avatar, name, email and role, and
            a <B>View all</B> link that opens Available Workers. With an empty team it shows a{" "}
            <B>Find workers</B> button.
          </>,
        ]}
      />

      <SubTitle icon={ListChecks}>All tasks table</SubTitle>
      <Bullets
        items={[
          <>
            Header shows <B>All tasks</B> and “Showing X of Y tasks”. Controls: the search box{" "}
            <B>Search by title or site</B> and status tabs with counts — <B>All</B>,{" "}
            <B>Pending</B>, <B>In progress</B>, <B>Completed</B>, <B>Approved</B>,{" "}
            <B>Rejected</B>.
          </>,
          <>
            Columns: <B>Task</B> (title and short description or ID), <B>Workers</B> (initials,
            names and +N when there are more than two), <B>Site</B> (site name or a dash),{" "}
            <B>Due</B> (short date and time), <B>Status</B> (colored pill) and <B>Action</B>.
          </>,
          <>
            <B>View</B> opens the Task details modal for every task. <B>Live</B> appears only
            when the task is <B>In progress</B> and the site has coordinates.
          </>,
          <>
            Empty states: <B>No tasks yet</B> with a <B>Create first task</B> button, or{" "}
            <B>No matching tasks</B> with a <B>Clear filters</B> button when a search or tab
            hides everything.
          </>,
        ]}
      />

      <SubTitle icon={FileText}>Task details modal</SubTitle>
      <Bullets
        items={[
          <>
            Task ID in the subtitle, task title and status pill, description or “No description
            provided for this task.”, and <B>Task images</B> (click an image to open it in a new
            tab).
          </>,
          <>
            <B>Assigned workers</B> (or Unassigned) and <B>Due date</B>.
          </>,
          <>
            <B>Site location</B>: site name or “No site location was set for this task.”,{" "}
            <B>Open in Maps</B> when coordinates exist, and Latitude, Longitude and Check-in
            radius in meters.
          </>,
          <>
            <B>See live location</B> replaces the closed button when the task is In progress and
            has site coordinates. Close dismisses the modal.
          </>,
        ]}
      />

      <Callout type="warn" title="Good to know">
        The manager dashboard currently has no button to edit or delete a task. Double-check
        the title, workers, due date, site pin, radius and images before pressing Create task.
      </Callout>
    </section>
  );
}

function ManagerTeamSection() {
  return (
    <section id="manager-team" className="scroll-mt-24">
      <SectionTitle
        icon={Users}
        tag="Manager guide"
        title="Team, invites &amp; limits"
        subtitle="Build your team from available workers"
      />

      <SubTitle icon={UserPlus}>Available Workers page</SubTitle>
      <P>
        Open <B>Available Workers</B> in the Team section. It lists workers who have no manager
        yet — the subtitle says “Workers with no manager yet. Send an invite to add them to
        your team.”
      </P>
      <Bullets
        items={[
          <>
            Two stats at the top: <B>Available</B> (total available workers) and{" "}
            <B>New this week</B> (workers who joined in the last 7 days).
          </>,
          <>
            Controls: search <B>Search by name or email</B>, “Showing X of Y”, and a toggle
            between <B>Grid view</B> and <B>List view</B>.
          </>,
          <>
            Each worker shows an avatar, name, verified badge if verified, email, phone when
            available, and join time — with an <B>Invite to my team</B> button (shorter{" "}
            <B>Invite</B> in list view).
          </>,
        ]}
      />

      <SubTitle icon={Send}>Send an invite</SubTitle>
      <Numbered
        items={[
          <>
            Find the worker by searching their name or email.
          </>,
          <>
            Click <B>Invite to my team</B>. On success a toast says{" "}
            <B>Invitation sent successfully</B>.
          </>,
          <>
            The worker sees the invitation in their <B>My invites</B> page and chooses{" "}
            <B>Accept</B> or <B>Reject</B>. A worker must accept before they become part of
            your team.
          </>,
          <>
            Once accepted, the worker is linked to your team, appears in your team list, and
            can be selected when creating tasks.
          </>,
        ]}
      />
      <Callout type="info">
        Invited workers who have not accepted yet are not selectable for tasks. If you invite
        the same worker again you get the error <B>Invitation already sent</B>.
      </Callout>

      <SubTitle icon={Mail}>Pending Invites page</SubTitle>
      <Bullets
        items={[
          <>
            Heading <B>Pending invites</B> with the subtitle “Join requests from workers and
            invites you sent. Approve a request to add that worker to your team.” Shows a
            count and lists newest first.
          </>,
          <>
            <B>Join requests</B> are requests workers sent to you from their My invites page.
            Each card shows the worker’s name, email, when it was requested and a status
            badge, with <B>Reject</B> and <B>Accept</B> buttons. Accepting links that worker
            to you as their manager, replacing their previous manager if they had one.
          </>,
          <>
            <B>Sent invites</B> lists invitations you sent that the worker has not answered
            yet, with “Sent ... ago” and a status badge.
          </>,
          <>
            With 6 or more entries a search box appears: <B>Search by name or email</B>.
            Sent invites are read-only; the worker accepts or rejects them from My invites.
          </>,
        ]}
      />

      <SubTitle icon={AlertCircle}>Worker limits and invite errors</SubTitle>
      <P>
        Before an invite is sent, the server checks that your plan is active, that you are a
        manager, that the worker is not already linked to a manager, and that no duplicate
        invitation exists. Seats in use count <B>linked workers plus pending invitations</B>.
      </P>
      <DocTable
        head={["Error message", "Meaning and fix"]}
        rows={[
          [
            "Worker limit reached (N). Upgrade your plan.",
            "All seats on your plan are used by linked workers and pending invites. Wait for pending invites to be answered or upgrade in All Plans.",
          ],
          [
            "Your plan has expired. Please upgrade.",
            "Your subscription is expired or inactive. Renew or upgrade in All Plans before inviting.",
          ],
          [
            "Invitation already sent",
            "This worker already has a pending invitation from you. Ask them to accept or reject it.",
          ],
          [
            "This worker already belongs to a manager",
            "The worker accepted another manager’s invite or is no longer free. Refresh Available Workers.",
          ],
        ]}
        minWidth="min-w-[640px]"
      />
      <Callout type="warn">
        Because pending invitations cannot be withdrawn from the app and still count toward
        your limit, only invite workers you have confirmed are interested. If you invited
        someone by mistake, ask them to reject it from My invites.
      </Callout>
    </section>
  );
}

function ManagerTasksSection() {
  return (
    <section id="manager-tasks" className="scroll-mt-24">
      <SectionTitle
        icon={ClipboardCheck}
        tag="Manager guide"
        title="Create a task &amp; set a geofence"
        subtitle="Describe the work, choose workers and mark the site"
      />

      <P>
        Start from the dashboard: press <B>Assign task</B> in the header, or{" "}
        <B>Create first task</B> in the empty All tasks table. The modal is titled{" "}
        <B>Create task</B> with the subtitle “Describe the work, choose who does it and where.”
      </P>

      <SubTitle icon={FileText}>1. Task information</SubTitle>
      <DocTable
        head={["Field", "Required", "Details"]}
        rows={[
          [
            "Task title",
            "Yes",
            "Placeholder: “e.g. Inspect generator at Site B”. This title appears on the dashboard, verification cards, reports, payslips and notifications. Keep it clear and specific.",
          ],
          [
            "Description",
            "No",
            "Placeholder: “Add instructions, safety notes or what proof is needed.” Workers see this on their task card and in Task details.",
          ],
        ]}
        minWidth="min-w-[640px]"
      />

      <SubTitle icon={CalendarDays}>2. Due date and workers</SubTitle>
      <Bullets
        items={[
          <>
            <B>Due date and time</B> is required. It drives the worker&apos;s Deadlines ahead
            chart, Next up ordering and the dashboard Due column.
          </>,
          <>
            <B>Field workers</B> — select at least one worker from your team. The header shows
            how many are selected with a <B>Clear</B> button, and{" "}
            <B>Search by name or role</B> filters the list. Use the select-all checkbox or tick
            individual workers.
          </>,
          <>
            Manager accounts are disabled in the worker picker and cannot be assigned tasks.
            Without a worker, submitting shows <B>Select at least one worker to assign this
            task.</B>
          </>,
          <>
            You can assign several workers to one task. Each worker checks in and out
            separately, and each gets their own verification card, working hours and payslip.
          </>,
        ]}
      />

      <SubTitle icon={MapPin}>3. Site location and geofence</SubTitle>
      <P>
        The panel <B>Site location and geofence</B> has a toggle: <B>Add a site location</B>.
      </P>
      <Bullets
        items={[
          <>
            <B>Toggle off:</B> no site location or geofence is saved. Workers can still check
            in from anywhere with a photo, and GPS is optional. The dashboard will not show a
            Live button for this task because there are no site coordinates.
          </>,
          <>
            <B>Toggle on:</B> enter <B>Site or venue name</B> (required), set the pin on the
            map, and choose the allowed radius. If you turn the toggle on but do not pick a
            pin, the form shows <B>Pick the site on the map, or turn off the site location.</B>
          </>,
        ]}
      />

      <SubTitle icon={Target}>Choosing the radius</SubTitle>
      <DocTable
        head={["Radius", "Best for", "Notes"]}
        rows={[
          ["50 m", "A single gate or a very small spot", "Very tight; small GPS errors may block valid check-ins."],
          ["100 m (default)", "A single building or small office", "Good default for most single-site jobs."],
          ["250 m", "A small campus, ground or plaza", "Some room for GPS variation."],
          ["500 m", "A large site, warehouse or society block", "Recommended for large sites."],
          ["1000 m", "A very wide area or boundary", "Only for genuinely large zones."],
        ]}
        minWidth="min-w-[620px]"
      />

      <SubTitle icon={Navigation}>Using the location picker</SubTitle>
      <Numbered
        items={[
          <>
            <B>Search a place</B> — type in the box “Search a place, e.g. Kaleem Qazi Ground” and
            press <B>Search</B>. Click a result to drop the pin.
          </>,
          <>
            <B>Paste coordinates or Google Maps link</B> — if search does not find the spot,
            paste coordinates like <K>24.8607, 67.0011</K> or a full Google Maps link. Short
            links such as <K>maps.app.goo.gl</K> are not supported; in Google Maps press and
            hold the spot (or right-click) and copy the coordinates, or copy the full URL.
          </>,
          <>
            <B>Use my current location</B> — sets the pin from your device GPS. If accuracy is
            poor, the picker tells you and you can drag or click the map to adjust.
          </>,
          <>
            <B>Satellite view / Street view</B> — switch the map imagery. You can also click
            the map or drag the pin to fine-tune the point. A status line below tells you
            whether a location has been selected.
          </>,
        ]}
      />

      <Callout type="warn" title="Radius advice">
        Match the radius to the real boundary of the site. Too small and valid workers get
        rejected because of GPS accuracy; too large and the geofence loses its meaning. Workers
        must be inside the radius plus the GPS allowance (up to 50 m) at both check-in and
        check-out.
      </Callout>

      <SubTitle icon={ImageIcon}>4. Task images (optional)</SubTitle>
      <Bullets
        items={[
          <>
            Press <B>Add images</B>, select one or more images, and remove any with the X next
            to its name.
          </>,
          <>
            Workers see these reference images in their Task details modal and can tap one to
            open it in a new tab.
          </>,
        ]}
      />

      <SubTitle icon={CheckCircle2}>5. Submit and errors</SubTitle>
      <Numbered
        items={[
          <>
            Check every field, then press <B>Create task</B>. The button shows{" "}
            <B>Creating...</B> while it saves; <B>Cancel</B> closes the modal.
          </>,
          <>
            On success a toast says <B>Task created successfully</B>, the modal closes, the
            task appears in All tasks, and assigned workers are notified.
          </>,
        ]}
      />
      <DocTable
        head={["Error", "What to do"]}
        rows={[
          ["Select at least one worker to assign this task.", "Tick one or more field workers in the Field workers list."],
          ["Pick the site on the map, or turn off the site location.", "Set a pin on the map or switch Add a site location off."],
          ["Task limit reached (N). Upgrade your plan.", "Your plan’s task limit is full. Upgrade or renew the plan in All Plans."],
          ["Your plan has expired. Please upgrade.", "Renew or upgrade your plan before creating more tasks."],
          ["Could not create the task. Check your details and try again.", "The error toast shows the exact server reason; review the form and retry."],
        ]}
        minWidth="min-w-[640px]"
      />

      <Callout type="info" title="Prepare workers before their first task">
        A worker cannot check in until their own Profile has an hourly rate above 0 and complete
        payment details. Ask new workers to finish their Profile before you assign their first
        task. Missing payment data can also make approval fail later.
      </Callout>

      <Callout type="warn" title="No edit or delete for tasks">
        The manager interface currently does not provide a way to edit or delete a task after
        it is created. If a task was created with a mistake, contact platform support. Because
        task limits count existing tasks, plan your tasks carefully.
      </Callout>
    </section>
  );
}

function ManagerVerifySection() {
  return (
    <section id="manager-verify" className="scroll-mt-24">
      <SectionTitle
        icon={ClipboardCheck}
        tag="Manager guide"
        title="Verification &amp; approval"
        subtitle="Review field proof, approve or reject it"
      />

      <P>
        Open <B>Verification &amp; Approval</B> from the Work section. The page is headed{" "}
        <B>Work Verification Hub</B>. A worker&apos;s card appears here after they check in on a
        task; you can approve or reject only after both check-in and check-out are complete
        with photo proof.
      </P>

      <SubTitle icon={Eye}>What each verification card shows</SubTitle>
      <Bullets
        items={[
          <>
            <B>Field Audit</B> label, task title with a short task ID, a status badge (
            <B>Verified</B> or <B>Pending Review</B>), a <B>Live</B> button while the worker is
            checked in and has not checked out, a delete (trash) icon, and the worker&apos;s
            name and email.
          </>,
          <>
            <B>Check-In Arrival</B> — date and time, GPS coordinates, arrival photo thumbnail
            with <B>View Arrival Photo</B>, or “No Arrival Photo Uploaded”.
          </>,
          <>
            <B>Check-Out Departure</B> — date and time (or Pending), GPS coordinates, departure
            photo thumbnail with <B>View Departure Photo</B>, or “Check-Out Photo Missing”.
          </>,
          <>
            <B>Logged Working Time</B> — for example 2.5 Hours. The <B>Reject Verification</B>{" "}
            and <B>Approve Verification</B> buttons sit below.
          </>,
          <>
            Clicking <B>View Arrival Photo</B> or <B>View Departure Photo</B> opens a zoom modal
            titled <B>Proovix • Verification Evidence</B>. Close it with X to return.
          </>,
        ]}
      />

      <SubTitle icon={CheckCircle2}>Approve a verification</SubTitle>
      <ol className="mt-5 space-y-5">
        <Step n={1} title="Check both moments">
          Compare the check-in and check-out times, GPS coordinates, and both photos. Open the
          zoom views to make sure the proof is clear and matches the task.
        </Step>
        <Step n={2} title="Press Approve Verification">
          If check-in or check-out time or photo is missing, both review buttons stay disabled
          with the warning: <B>Manager review disabled. Both Check-In and Check-Out must be
          completed with photo proof.</B>
        </Step>
        <Step n={3} title="What happens next">
          A payslip is generated as <B>working hours × worker hourly rate</B>, using the
          worker&apos;s saved payment account. The card leaves the Verification Hub, an approved
          record and worker notification are created, and the payslip appears in{" "}
          <B>Review &amp; Payment</B> as <B>Unpaid</B>.
        </Step>
      </ol>
      <Callout type="info">
        The task itself becomes <B>Approved</B> only when every assigned worker is approved.
        On a shared task, approving one worker leaves the task open for the others.
      </Callout>

      <SubTitle icon={AlertCircle}>Reject a verification</SubTitle>
      <ol className="mt-5 space-y-5">
        <Step n={1} title="Press Reject Verification">
          A text area opens with the placeholder <B>Why are you rejecting this verification?</B>
        </Step>
        <Step n={2} title="Write a clear reason">
          The reason is required and can be up to 300 characters. It is shown to the worker in
          their notification, task card and Reviewed tasks history, so say exactly what needs
          fixing (for example: check-out photo is blurry, or you were not inside the site
          radius).
        </Step>
        <Step n={3} title="Press Confirm Reject">
          While it saves, the button shows <B>Rejecting...</B>. Press Cancel to keep the card
          unchanged.
        </Step>
        <Step n={4} title="What happens next">
          The card leaves the hub and appears under <B>Rejected</B> in Review &amp; Payment with
          your reason. The worker is notified and gets no payslip for that attempt. They can
          attach a new proof photo, press <B>Check in again</B>, and complete a fresh visit
          that comes back to the hub for review.
        </Step>
      </ol>

      <SubTitle icon={AlertCircle}>Delete vs Reject</SubTitle>
      <Callout type="warn" title="Delete removes the record instantly">
        The trash icon on a card is <B>Delete Verification</B>. There is no confirmation dialog:
        clicking it deletes the verification record and its linked report, and removes the
        worker from live tracking. No rejection reason or rejected record is created, so the
        worker can simply check in again. Use Delete only for duplicates, test data or clearly
        invalid records. To formally reject work, use <B>Reject Verification</B> so the worker
        gets the reason and the history is kept.
      </Callout>

      <SubTitle icon={Users}>Multi-worker tasks</SubTitle>
      <Bullets
        items={[
          <>
            Each assigned worker has a separate card, working hours and payslip.
          </>,
          <>
            Approving or rejecting one worker does not change another worker&apos;s record.
          </>,
          <>
            Task status is recalculated from all workers: all approved becomes Approved; if
            some workers are still pending or working, the task stays open; remaining workers
            all rejected makes it Rejected.
          </>,
        ]}
      />

      <SubTitle icon={AlertCircle}>If approval fails</SubTitle>
      <P>
        If the worker&apos;s profile is missing their hourly rate or payment details (account
        holder name, account number, bank name, or JazzCash/Easypaisa value), approval fails
        with an approval error. Ask the worker to complete Profile → Work information and
        Payment details, then press Approve Verification again. If the API says{" "}
        <B>This worker&apos;s verification for this task is already approved</B>, refresh the
        page — the record was already approved.
      </P>
    </section>
  );
}

function ManagerLiveSection() {
  return (
    <section id="manager-live" className="scroll-mt-24">
      <SectionTitle
        icon={Radio}
        tag="Manager guide"
        title="Live site tracking"
        subtitle="See where checked-in workers are right now"
      />

      <P>
        Live tracking shows workers who are currently checked in on a task with a site
        location. It is a current snapshot, not a historical route.
      </P>

      <SubTitle icon={MapPin}>Where to open it</SubTitle>
      <Bullets
        items={[
          <>
            <B>Dashboard → All tasks → Live</B> — shown only for <B>In progress</B> tasks that
            have site coordinates.
          </>,
          <>
            <B>Task details modal → See live location</B> — for in-progress tasks with site
            coordinates.
          </>,
          <>
            <B>Verification &amp; Approval → Live</B> on a worker card while that worker is
            checked in and has not checked out.
          </>,
        ]}
      />

      <SubTitle icon={Eye}>What the modal shows</SubTitle>
      <Bullets
        items={[
          <>
            Title <B>Live site tracking</B>, the task title as subtitle, a Live indicator with{" "}
            <K>N checked in, M on map</K>, and the site name.
          </>,
          <>
            A Leaflet map with the site marker and geofence circle (when the task has a site
            pin) and worker markers showing their initials. Fresh locations are green; stale
            locations turn amber after 90 seconds.
          </>,
          <>
            <B>Workers on this site</B> list: worker name, last update (“Updated just now”,
            seconds/minutes/hours ago), distance from the site (for example 120 m from site),
            and a Google Maps link for coordinates. While waiting for a location it shows{" "}
            <B>locating…</B>.
          </>,
          <>
            Empty and loading states: <B>No worker is checked in right now.</B> and{" "}
            <B>Loading live locations…</B>. The map automatically fits the site and worker
            points.
          </>,
        ]}
      />

      <SubTitle icon={Clock}>Stale (amber) locations</SubTitle>
      <P>
        If a worker&apos;s last GPS update is older than 90 seconds, the marker turns amber.
        This does not prove the worker left the site; it usually means fresh location updates
        are not arriving. Common causes are the phone being in the background, weak or
        disconnected internet, poor GPS signal, or location permission being off. Contact the
        worker if you need a fresh position.
      </P>

      <Callout type="warn">
        Live tracking only includes currently checked-in workers. A worker disappears from the
        map after check-out, approval, rejection or deletion. Location accuracy depends on the
        worker&apos;s device GPS, battery and internet connection.
      </Callout>
    </section>
  );
}

function ManagerPaymentSection() {
  return (
    <section id="manager-payment" className="scroll-mt-24">
      <SectionTitle
        icon={Receipt}
        tag="Manager guide"
        title="Review &amp; Payment: payslips and Pay"
        subtitle="Check approved work, mark payments and download PDFs"
      />

      <P>
        Open <B>Review &amp; Payment</B> from the Work section. The page is headed{" "}
        <B>Reviewed tasks</B> with the subtitle “Your approved and rejected task history, with
        payslips.”
      </P>

      <SubTitle icon={Search}>Filters, search and sorting</SubTitle>
      <Bullets
        items={[
          <>
            Tabs <B>All</B>, <B>Approved</B> and <B>Rejected</B>, each with a count.
          </>,
          <>
            Search box <B>Search task, person or message</B> matches task titles, manager or
            worker names and emails, and messages or rejection reasons.
          </>,
          <>
            Sort button toggles <B>Newest first</B> / <B>Oldest first</B>.
          </>,
          <>
            Results load 10 at a time: “Showing X of Y tasks” with a <B>Show more</B> button
            when more rows exist.
          </>,
        ]}
      />

      <SubTitle icon={FileText}>Row actions</SubTitle>
      <Bullets
        items={[
          <>
            <B>Approved row:</B> Approved badge, task title, Reviewed by (name and email), date,
            approval message, <B>View payslip</B> button, a <B>Paid</B> or <B>Unpaid</B> badge,
            a <B>Pay</B> button when Unpaid, and a download icon when Paid.
          </>,
          <>
            <B>Rejected row:</B> Rejected badge, Reviewed by, date, the rejection reason and{" "}
            <B>No payslip</B>.
          </>,
          <>
            Empty states: <B>No reviewed tasks yet</B> when there is no history, or{" "}
            <B>No tasks found</B> with <B>Clear search and filter</B> when filters hide
            everything.
          </>,
        ]}
      />

      <SubTitle icon={Receipt}>The Payslip modal</SubTitle>
      <P>
        Press <B>View payslip</B> to open the <B>Payslip</B> modal (subtitle “Proovix payment
        record”). It shows:
      </P>
      <Bullets
        items={[
          <>
            Total payment, Paid/Unpaid badge and the calculation summary (hourly rate × working
            hours).
          </>,
          <>
            <B>Task information</B> — task name, task ID, task status.
          </>,
          <>
            <B>Payment breakdown</B> — hourly rate, working hours, calculation, total amount.
          </>,
          <>
            <B>Approved by</B> — your name and email; <B>Record details</B> — approved on,
            payslip generated, payslip ID, and paid on when paid.
          </>,
          <>
            <B>Payment account</B> — account holder, bank or wallet, account number, and
            JazzCash / Easypaisa values (when the worker saved them). It is private financial
            data, so share the PDF carefully.
          </>,
          <>
            At the bottom: <B>Pay</B> when the payslip is Unpaid, or <B>Download PDF</B> when
            it is Paid.
          </>,
        ]}
      />

      <Callout type="warn" title="What Pay actually does">
        The <B>Pay</B> button does <B>not</B> transfer money. It only marks the payslip as{" "}
        <B>Paid</B> in Proovix. Sending the money to the worker is your responsibility, using
        the payment account shown on the payslip and your own banking or wallet app.
      </Callout>

      <SubTitle icon={Wallet}>Correct payment flow</SubTitle>
      <Numbered
        items={[
          <>
            Open <B>View payslip</B> and copy the worker&apos;s payment account details from the
            Payment account section.
          </>,
          <>
            Send the exact total amount to the worker through your bank, JazzCash or Easypaisa.
          </>,
          <>
            Come back to Review &amp; Payment and press <B>Pay</B> on that payslip.
          </>,
          <>
            The button shows <B>Processing...</B>; on success a toast says{" "}
            <B>Payment marked as paid.</B> The row now shows the <B>Paid</B> badge and the
            download icon.
          </>,
          <>
            Download the payslip PDF with <B>Download PDF</B> or the download icon.
          </>,
        ]}
      />
      <Callout type="warn" title="No confirmation and no undo">
        <B>Pay</B> changes the status immediately with no confirmation dialog, and the
        interface has no button to move a payslip back to Unpaid. If you press it by mistake,
        contact platform support. The Unpaid payslip count badge on Review &amp; Payment drops
        when the payslip becomes Paid.
      </Callout>

      <SubTitle icon={FileText}>Payslip PDF</SubTitle>
      <Bullets
        items={[
          <>
            PDF download is available only after the payslip is <B>Paid</B>.
          </>,
          <>
            The PDF is generated in landscape A4 with task details, payment breakdown,
            approval details and payment account details.
          </>,
          <>
            If generation fails a toast says <B>Could not create the PDF. Please try again.</B>
          </>,
        ]}
      />
    </section>
  );
}

function ManagerReportsSection() {
  return (
    <section id="manager-reports" className="scroll-mt-24">
      <SectionTitle
        icon={BarChart3}
        tag="Manager guide"
        title="Reports &amp; PDFs"
        subtitle="Monthly hours, amounts and work records"
      />

      <Callout type="info" title="Plan access">
        In the sidebar, <B>Reports</B> is unlocked for active <B>Trial</B>, <B>Pro</B> and{" "}
        <B>Enterprise</B> plans and locked on Free, Basic or expired plans. For now the plan
        lock is enforced on the sidebar; opening the reports URL directly may still load the
        page. Treat the sidebar lock as a plan feature, not a security boundary.
      </Callout>

      <P>
        The page is headed <B>Work Reports</B> with the subtitle “Monthly attendance, hours, and
        payment proof in one place.”
      </P>

      <SubTitle icon={Search}>Filters and controls</SubTitle>
      <Bullets
        items={[
          <>
            <B>Month</B> input — defaults to the current month.
          </>,
          <>
            <B>Include pending &amp; rejected</B> checkbox — off by default. Off shows only
            approved records; on also includes pending, rejected and currently checked-in
            records.
          </>,
          <>
            <B>Refresh</B> reloads the data. <B>Monthly PDF</B> in the top right is disabled
            when the current filter has no records.
          </>,
          <>
            A record belongs to the month of its <B>check-in time</B>, calculated in Pakistan
            Standard Time (PKT). A visit that checks in at the end of a month and checks out
            the next month is counted in the check-in month.
          </>,
        ]}
      />

      <SubTitle icon={BarChart3}>Summary tiles</SubTitle>
      <DocTable
        head={["Tile", "What it shows"]}
        rows={[
          ["Approved tasks", "Approved records in the selected filter."],
          ["Total hours", "Total logged working time."],
          ["Total amount", "Total payable amount (hours × hourly rate)."],
          ["Workers", "Number of workers active in the report."],
        ]}
        minWidth="min-w-[520px]"
      />

      <SubTitle icon={Users}>Tables</SubTitle>
      <Bullets
        items={[
          <>
            <B>By worker</B> — columns Worker, Tasks, Hours, Amount: how much work each worker
            logged and its value.
          </>,
          <>
            <B>By site</B> — columns Site, Tasks, Hours, Amount: the same breakdown per site
            (unnamed sites may show as Unnamed site or No site).
          </>,
          <>
            <B>Work records</B> — columns Date, Task (title and site), Worker, In, Out, Hours,
            Amount, Status, and a <B>View</B> action. Each row can be clicked (or selected with
            Enter/Space) to open the detail modal.
          </>,
          <>
            With no records for the month: <B>No records for this month</B> — “Worker check-in
            and check-out proof will appear here.”
          </>,
        ]}
      />

      <SubTitle icon={FileText}>Work record detail modal</SubTitle>
      <Bullets
        items={[
          <>
            Task title, site name, date and worker name, with a status badge; if the worker
            attempted the task more than once, an <B>Attempt N</B> badge is shown.
          </>,
          <>
            Four stats: <B>Check-in</B>, <B>Check-out</B>, <B>Hours</B> and <B>Amount</B>.
          </>,
          <>
            <B>Check-in photo</B> and <B>Check-out photo</B>.
          </>,
          <>
            <B>Check-in location</B> with latitude/longitude and a <B>View on map</B> link when
            recorded.
          </>,
          <>
            A <B>Task PDF</B> button, and a <B>Rejection reason</B> box when the record was
            rejected.
          </>,
        ]}
      />

      <SubTitle icon={FileText}>Downloading PDFs</SubTitle>
      <Bullets
        items={[
          <>
            <B>Monthly PDF</B> downloads the complete report for the selected month and filter.
            Success toast: <B>Monthly report downloaded.</B> With no matching rows the button
            is disabled and a direct request returns the error “There are no records for this
            month.”
          </>,
          <>
            <B>Task PDF</B> inside a work record detail modal downloads that single record.
            Success toast: <B>Task report downloaded.</B>
          </>,
          <>
            The monthly PDF includes the Proovix header, “MONTHLY WORK REPORT”, summary cards,
            By worker, By site and Work records tables, and a footer with manager name, month
            and page number. If generation fails: <B>Could not create the PDF. Please try
            again.</B>
          </>,
        ]}
      />

      <Callout type="success" title="Reports tips">
        For payroll or finance, keep <B>Include pending &amp; rejected</B> off so the report
        contains approved records only. Turn it on when investigating disputes, rejections or
        currently checked-in work. Change the month and press Refresh to load the latest data,
        and save the Monthly PDF for your records.
      </Callout>
    </section>
  );
}

function ManagerChatSection() {
  return (
    <section id="manager-chat" className="scroll-mt-24">
      <SectionTitle
        icon={MessageCircle}
        tag="Manager guide"
        title="Manager chat"
        subtitle="Message your assigned workers"
      />

      <Callout type="info" title="Plan access">
        Chat is unlocked when your subscription is active and on <B>Pro</B>, <B>Enterprise</B>{" "}
        or <B>Trial</B>. On Free, Basic, expired or inactive plans the sidebar item is locked
        with a Pro badge. If you open <K>/manager/chat</K> directly without access, the page
        shows <B>Chat is locked</B>; open <B>All Plans</B> from the sidebar to upgrade.
        Your workers follow the same team plan: on Free, Basic or expired plans their Chat
        sidebar item is locked too and they cannot message you until the team plan is upgraded.
      </Callout>

      <SubTitle icon={MessageCircle}>Layout and starting a chat</SubTitle>
      <Bullets
        items={[
          <>
            Heading <B>Chat</B> with the subtitle “Message your assigned workers”.
          </>,
          <>
            The left panel is <B>Workers</B> with the total count and a{" "}
            <B>Search workers</B> box (matches name and email). Only workers linked to your team
            are listed. Empty states: “No workers yet” or “No workers match your search”.
          </>,
          <>
            Click a worker to open the conversation. On mobile the worker list hides while a
            chat is open; use the <B>All workers</B> back button to return.
          </>,
          <>
            On desktop, before selecting someone, the right side shows “Select a worker to open
            chat”.
          </>,
        ]}
      />

      <SubTitle icon={Send}>Messages and limits</SubTitle>
      <Bullets
        items={[
          <>
            Type in <B>Type a message...</B> and press the send button. Messages can be up to{" "}
            <B>2000 characters</B>.
          </>,
          <>
            Use the <B>Attach media</B> button to add one file at a time. The picker accepts
            images, video and audio up to 25 MB and shows a preview with a Remove option. The
            server currently accepts <B>images only, up to 10 MB</B>, so share images under 10
            MB for reliable delivery.
          </>,
          <>
            Hover over your own message (or open it on mobile) to see the delete icon. Deleting
            asks <B>Delete this message?</B> in a browser confirmation.
          </>,
          <>
            Image messages open in a preview lightbox with a download button. Unread messages
            add a count badge to the Chat sidebar item and are marked read when you open the
            worker&apos;s conversation.
          </>,
        ]}
      />
    </section>
  );
}

function ManagerPlansSection() {
  return (
    <section id="manager-plans" className="scroll-mt-24">
      <SectionTitle
        icon={Crown}
        tag="Manager guide"
        title="Plans &amp; billing"
        subtitle="Upgrade, pay manually and manage your subscription"
      />

      <P>
        Open <B>All Plans</B> from the Account section. The page is headed{" "}
        <B>Plans &amp; billing</B> with the subtitle “Choose the plan that fits your team. All
        prices are in PKR.”
      </P>

      <SubTitle icon={ListChecks}>What the page shows</SubTitle>
      <Bullets
        items={[
          <>
            Filter tabs <B>All plans</B>, <B>Monthly</B> and <B>Yearly</B>.
          </>,
          <>
            A <B>Current subscription</B> strip with the current plan name, an <B>Active</B>{" "}
            badge and <B>Ends [date]</B> when the plan has an end date.
          </>,
          <>
            A <B>Manual payment under review</B> banner when you have submitted a manual
            payment that is waiting for approval, showing the amount, plan, reference and an{" "}
            <B>Awaiting admin review</B> badge.
          </>,
          <>
            The <B>Available plans</B> card grid and a footer about payment methods. There is
            no separate old-payments history list on this page.
          </>,
        ]}
      />

      <SubTitle icon={ListChecks}>Plan cards</SubTitle>
      <Bullets
        items={[
          <>
            Each card shows the plan name, price and period (or Free), an estimated per-worker
            price on paid plans, <B>Workers</B> and <B>Tasks</B> limits, and a{" "}
            <B>What&apos;s included</B> feature list. If a plan has more than four features a{" "}
            <B>Show N more features</B> / <B>Show less</B> toggle appears.
          </>,
          <>
            Badges: <B>Current</B> on your active plan, <B>Best value</B> on the plan with the
            lowest per-worker price.
          </>,
          <>
            Buttons: <B>Your active plan</B> on the current plan; <B>Cancel subscription</B>{" "}
            on an active paid plan; <B>Choose this plan</B> for a card upgrade;{" "}
            <B>Get started free</B> for Free; <B>Pay via bank / JazzCash</B> when manual
            payment is available for that plan; or <B>Not available</B> when a plan cannot be
            selected (for example an expired plan).
          </>,
        ]}
      />

      <SubTitle icon={Crown}>Default plan limits</SubTitle>
      <P>
        The app ships with these default values. The admin team can change plan limits and
        prices at any time, so the numbers shown on your <B>All Plans</B> page are the final
        ones.
      </P>
      <DocTable
        head={["Plan", "Workers", "Tasks", "Validity", "Chat & Reports in sidebar"]}
        rows={[
          ["Free", "5", "20", "Lifetime", "Locked"],
          ["Trial", "10", "50", "14 days", "Unlocked while active"],
          ["Basic", "20", "100", "30 days", "Locked"],
          ["Pro", "50", "500", "30 days", "Unlocked while active"],
          ["Enterprise", "100", "1000", "365 days", "Unlocked while active"],
        ]}
        minWidth="min-w-[680px]"
      />
      <Bullets
        items={[
          <>
            <B>Free</B> cannot be cancelled and has no expiry. A manager account may be on Free
            by default.
          </>,
          <>
            <B>Trial</B> is a one-time plan commonly given when a manager is approved. It
            cannot be claimed again once used.
          </>,
          <>
            Your plan must be <B>active</B> and not expired. Expired plans block adding new
            workers and tasks and lock paid features.
          </>,
        ]}
      />

      <SubTitle icon={CreditCard}>Upgrade with card (Safepay checkout)</SubTitle>
      <Numbered
        items={[
          <>
            On <B>All Plans</B>, find the plan you want and click <B>Choose this plan</B>.
          </>,
          <>
            You are taken to the Safepay checkout to complete the payment.
          </>,
          <>
            When you return, a toast says <B>Payment received. Confirming your plan...</B> and
            the app verifies the payment.
          </>,
          <>
            On success a toast says <B>Your plan is now active</B>, the subscription updates
            and the plan card shows the <B>Current</B> badge.
          </>,
        ]}
      />
      <Bullets
        items={[
          <>
            If you cancel at checkout: toast <B>Payment canceled</B>.
          </>,
          <>
            If verification is still pending: <B>Payment is still processing. Please refresh in
            a minute.</B> Refresh the page shortly.
          </>,
          <>
            If card payments are unavailable, the page shows “Card payments are temporarily
            unavailable...” and you can use bank transfer / JazzCash if manual payment is
            enabled.
          </>,
        ]}
      />

      <SubTitle icon={Wallet}>Manual payment (Bank / JazzCash / Easypaisa)</SubTitle>
      <P>
        If a paid plan card shows <B>Pay via bank / JazzCash</B>, follow these steps:
      </P>
      <ol className="mt-5 space-y-5">
        <Step n={1} title="Open the payment modal">
          Click <B>Pay via bank / JazzCash</B>. The modal is titled{" "}
          <B>Pay for [plan] — [price]</B>.
        </Step>
        <Step n={2} title="Choose a method and send the money">
          Select a <B>Payment method</B> (the options enabled by the platform, such as
          JazzCash, Easypaisa or Bank transfer). Copy the account details with the copy icon
          and transfer the exact amount from your own banking or wallet app.
        </Step>
        <Step n={3} title="Fill in the reference">
          Enter <B>Transaction ID / reference</B> — required, at least 4 and at most 120
          characters.
        </Step>
        <Step n={4} title="Attach the receipt (recommended)">
          Upload a receipt screenshot image up to <B>10 MB</B>. A preview appears. You can also
          add an optional <B>Note</B> up to 500 characters.
        </Step>
        <Step n={5} title="Submit and wait for approval">
          Press <B>Submit payment request</B>. Success shows a toast such as{" "}
          <B>Payment request submitted. An admin will verify it.</B> The page then shows the{" "}
          <B>Manual payment under review</B> banner with <B>Awaiting admin review</B>.
        </Step>
        <Step n={6} title="After approval">
          Once the admin team approves the payment, your plan becomes active, the subscription
          updates and the pending banner disappears.
        </Step>
      </ol>
      <Callout type="warn">
        A pending manual payment cannot be cancelled from the current interface, and there is
        no old payment history list on the page. Check the transaction ID and receipt carefully
        before submitting.
      </Callout>

      <SubTitle icon={AlertCircle}>Cancel a paid subscription</SubTitle>
      <Numbered
        items={[
          <>
            On your current paid plan card press <B>Cancel subscription</B>.
          </>,
          <>
            The modal asks <B>Cancel [plan] plan?</B> and warns: “Your team will lose this
            plan&apos;s limits and benefits. You can subscribe again at any time.”
          </>,
          <>
            Choose <B>Keep my plan</B> to stop, or <B>Yes, cancel</B> to confirm.
          </>,
        ]}
      />
      <Callout type="warn" title="Cancelling downgrades immediately">
        Confirming cancellation switches your subscription to the <B>Free</B> plan right away.
        You lose the paid plan&apos;s worker and task limits and features such as Chat and
        Reports lock again. You can subscribe again later. The Free plan itself cannot be
        cancelled.
      </Callout>

      <DocTable
        head={["Situation", "What happens"]}
        rows={[
          ["Active Trial, Pro or Enterprise", "Chat and Reports are unlocked in the sidebar."],
          ["Free or Basic plan", "Chat and Reports are locked with a Pro badge."],
          ["Expired or inactive plan", "New tasks and invites are blocked, paid features lock, and plan actions may show Not available."],
          ["Worker or task limit reached", "Invites fail with Worker limit reached (N); task creation fails with Task limit reached (N)."],
          ["Trial already used", "Trial cannot be claimed again; choose a paid plan or stay on Free."],
        ]}
        minWidth="min-w-[680px]"
      />
    </section>
  );
}

function ManagerProfileSection() {
  return (
    <section id="manager-profile" className="scroll-mt-24">
      <SectionTitle
        icon={UserCircle}
        tag="Manager guide"
        title="Profile &amp; settings"
        subtitle="Your account, password and subscription summary"
      />
      <P>
        Open <B>Profile</B> from the Account section of the sidebar, your sidebar user card, or
        the avatar in the top bar. The page is headed <B>Account settings</B>.
      </P>

      <SubTitle icon={CreditCard}>Left summary card</SubTitle>
      <Bullets
        items={[
          <>
            <B>Profile photo</B> — click the camera icon and pick a JPEG, PNG or WEBP image up
            to <B>5 MB</B>. After choosing, a note says “New photo selected. Save changes to
            apply it.” The photo is applied only when you save.
          </>,
          <>
            Your name, email, role badge <B>Manager</B>, and member since date. A{" "}
            <B>Verified</B> badge appears when your email is verified.
          </>,
          <>
            <B>Account information</B> — email address (with “Email verified” or a{" "}
            <B>Verify your email</B> link), phone number and hourly rate.
          </>,
          <>
            <B>Your subscription</B> — plan label, status (Active, Expired or Canceled), worker
            limit, validity (Lifetime or expiry date) and a <B>Manage subscription</B> button
            that opens All Plans.
          </>,
          <>
            <B>Unique account ID</B> — a copy button copies your ID and shows “ID copied
            successfully”.
          </>,
        ]}
      />

      <SubTitle icon={UserCircle}>Right settings form</SubTitle>
      <DocTable
        head={["Section", "Fields and notes"]}
        rows={[
          [
            "Personal details",
            "Full name, Email address and Phone number. If you change your email, save it first, then verify the new address.",
          ],
          [
            "Work information",
            "Hourly rate (PKR). The note says “This rate is used for your work-related pay calculations.” Worker payslips always use the worker’s own hourly rate, not yours.",
          ],
          [
            "Security settings",
            "New password with a show/hide eye icon and a strength meter (Too weak, Weak, Fair, Good, Strong). Minimum 6 characters. Leave the field empty if you do not want to change your password.",
          ],
        ]}
        minWidth="min-w-[640px]"
      />

      <Callout type="info">
        The manager profile does <B>not</B> show the worker-only sections: Payment details
        (bank or wallet) and Team membership. Those are available only on worker accounts.
      </Callout>

      <SubTitle icon={CheckCircle2}>Verify your email</SubTitle>
      <Numbered
        items={[
          <>
            Click <B>Verify your email</B> in the left card to open the <B>Verify your email</B>{" "}
            modal.
          </>,
          <>
            Press <B>Send verification code</B>. A 6-digit code is emailed to you.
          </>,
          <>
            Enter the code and press <B>Verify code</B>. If it does not arrive, check spam and
            use <B>Resend code</B> after the 60-second countdown.
          </>,
        ]}
      />

      <SubTitle icon={CheckCircle2}>Saving your changes</SubTitle>
      <P>
        Nothing is saved automatically. The sticky bar at the bottom shows{" "}
        <B>Unsaved changes</B> with a pulsing amber dot, or <B>Everything is up to date</B> with
        a green dot.
      </P>
      <Bullets
        items={[
          <>
            <B>Discard</B> resets the form to your last saved details.
          </>,
          <>
            <B>Save changes</B> shows Saving... while it works, then{" "}
            <B>Your changes have been saved.</B> Validation or server errors appear above the
            buttons, for example a password shorter than 6 characters.
          </>,
        ]}
      />
    </section>
  );
}

function ManagerHelpSection() {
  const rows = [
    [
      "I submitted a manager request but cannot open the dashboard",
      "Your account is pending manager until the admin team approves it. After approval, Log out and Sign in again.",
    ],
    [
      "Create task fails",
      "Select at least one worker, fill the required title, due date and time, and if the site toggle is on, enter a site name and pick a pin on the map. Read the exact error toast.",
    ],
    [
      "Task limit reached (N). Upgrade your plan.",
      "You have used all tasks allowed by your plan. Upgrade or renew in All Plans. The dashboard has no task delete button, so plan task usage carefully.",
    ],
    [
      "Worker limit reached (N). Upgrade your plan.",
      "Linked workers plus pending invitations have filled your plan seats. Wait for pending invites to be answered or upgrade your plan.",
    ],
    [
      "Invite fails with “Invitation already sent”",
      "That worker already has a pending invite from you. Ask them to accept or reject it from My invites.",
    ],
    [
      "Invite fails with “This worker already belongs to a manager”",
      "The worker is no longer free. Refresh Available Workers and pick another worker.",
    ],
    [
      "Approve and Reject buttons are disabled on a card",
      "Both check-in and check-out must be completed with time and photo proof. The warning on the card explains which part is missing.",
    ],
    [
      "Approval fails with an error",
      "The worker’s hourly rate or payment details are missing or incomplete. Ask the worker to complete Profile → Work information and Payment details, then approve again. Refresh if the message says the verification is already approved.",
    ],
    [
      "I clicked the trash icon instead of Reject",
      "Delete removes the verification and its linked report immediately, with no rejection record. The worker can check in again. Use Reject Verification when you want to formally reject work.",
    ],
    [
      "A worker is not on the live map",
      "Live tracking lists only workers who are currently checked in and have not checked out. The worker may not have checked in, may have already checked out, or their location is unavailable.",
    ],
    [
      "A worker marker turns amber",
      "Their last GPS update is older than 90 seconds. Check the worker’s internet, GPS and whether the app is in the background. Amber does not prove they left the site.",
    ],
    [
      "Verification & Approval is empty",
      "No worker currently has a completed check-in waiting for review. Cards appear after workers check in; approve and reject controls unlock after check-out proof is uploaded.",
    ],
    [
      "Reports does not load data",
      "Pick the correct month, press Refresh, and tick Include pending & rejected if you also need unapproved records. Default reports show approved records only.",
    ],
    [
      "Monthly PDF is disabled",
      "The selected month and filter have no matching records. Change the month or include pending and rejected records.",
    ],
    [
      "Chat is locked for my team",
      "Chat requires an active Pro, Enterprise or Trial plan. If you opened the URL directly while locked, go to All Plans from the sidebar to upgrade.",
    ],
    [
      "Chat attachment fails for video or audio",
      "The picker allows many formats up to 25 MB, but the server currently accepts images only up to 10 MB. Send an image under 10 MB.",
    ],
    [
      "I pressed Pay by mistake",
      "Pay marks the payslip Paid immediately with no confirmation and there is no button to undo it in the app. Contact platform support. Remember that only the manager should press Pay after sending the money.",
    ],
    [
      "Payslip PDF will not download",
      "PDF download appears only after the payslip is Paid. Mark it Paid first, then download.",
    ],
    [
      "Manual payment submitted but the plan is not active",
      "The request is waiting for admin approval. Check the Manual payment under review banner on All Plans; the plan activates after approval.",
    ],
    [
      "I cancelled my plan and lost features",
      "Cancelling downgrades to Free immediately. Chat and Reports lock and Free limits apply. Subscribe to a paid plan again to restore them.",
    ],
    [
      "Profile changes did not save",
      "Press Save changes in the sticky bar at the bottom. Check validation messages such as password length or invalid email.",
    ],
    [
      "Top bar search does not filter my tasks",
      "The top bar search does not filter the dashboard table right now. Use the Search by title or site box inside All tasks.",
    ],
    [
      "The app looks out of date after an update",
      "Refresh the page, and if needed do a hard refresh or clear the browser cache for the site.",
    ],
  ];

  return (
    <section id="manager-help" className="scroll-mt-24">
      <SectionTitle
        icon={AlertCircle}
        tag="Manager guide"
        title="Manager troubleshooting"
        subtitle="Quick answers when something is not working"
      />
      <DocTable head={["Problem", "What to do"]} rows={rows} minWidth="min-w-[760px]" />
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* More                                                                 */
/* ------------------------------------------------------------------ */

function MoreSections() {
  return (
    <>
      <section id="devices" className="scroll-mt-24">
        <SectionTitle
          icon={Monitor}
          title="Devices &amp; browsers"
          subtitle="Where Proovix works best"
        />
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <Card
            icon={Monitor}
            title="Website"
            text="Use an up-to-date Chrome or Edge on a computer. Best for managers, reports and PDFs."
          />
          <Card
            icon={Monitor}
            title="Desktop app"
            text="Windows installer from the site when offered. It uses the same account and opens the live web app in its own window."
          />
          <Card
            icon={Smartphone}
            title="Phone"
            text="Open the site in your mobile browser. GPS check-in needs location permission and a secure HTTPS connection. Use Add to Home Screen to install it as a PWA when offered."
          />
        </div>
        <Callout type="info">
          For field work, carry a phone with working GPS and camera, keep the browser page open
          while it says Locating..., and allow location for the Proovix site in your browser
          settings.
        </Callout>
      </section>

      <section id="faq" className="scroll-mt-24">
        <SectionTitle icon={Info} title="Quick FAQ" subtitle="Short answers for both roles" />
        <div className="mt-6 space-y-3">
          <Faq q="Is Proovix free for workers?">
            Workers register for free. Their manager&apos;s plan controls how many workers,
            tasks and features the team can use.
          </Faq>
          <Faq q="How is my pay calculated?">
            For each approved task: logged working hours × the worker&apos;s hourly rate. The
            payslip is generated when the manager approves the verification.
          </Faq>
          <Faq q="Does the Pay button send money?">
            No. Pay only marks the payslip as Paid in Proovix. The manager sends the money
            separately to the worker&apos;s bank or wallet account, then presses Pay.
          </Faq>
          <Faq q="When can I download a payslip PDF?">
            Only after the payslip is marked Paid. Both the manager and the worker can then
            download it from the payslip modal.
          </Faq>
          <Faq q="Can a worker belong to two managers?">
            No. A worker can belong to only one manager at a time. To switch, leave the current
            team from Profile → Team membership, then accept a new invite.
          </Faq>
          <Faq q="Why can’t a worker check in?">
            Most common causes: hourly rate or payment details are missing in Profile, the
            worker is outside the site radius, GPS is off or blocked, GPS accuracy is too weak,
            no photo is attached, or the task was already completed or approved.
          </Faq>
          <Faq q="Can a manager edit or delete a task?">
            Not in the current manager interface. Check all details before pressing Create
            task, and contact platform support if a task needs correction.
          </Faq>
          <Faq q="Can a pending invite be cancelled?">
            Not from the manager interface. The worker can press Reject in My invites, or
            accept to join. Pending invites still count toward the manager&apos;s worker
            limit.
          </Faq>
          <Faq q="What happens when a plan expires?">
            New tasks and invites are blocked, paid features such as Chat and Reports lock,
            and the dashboard banner shows that the plan has expired with a Renew plan button.
          </Faq>
          <Faq q="Why doesn’t the top bar search filter my tasks?">
            The top bar search currently does not filter the dashboard tables for workers or
            managers. Managers can use the Search by title or site box in All tasks; workers
            can find tasks in the Assigned to you list.
          </Faq>
        </div>
      </section>

      <section id="cta" className="scroll-mt-24">
        <div className="rounded-3xl border border-blue-500/20 bg-blue-600/[0.05] p-6 text-center sm:p-8">
          <h3 className="text-xl font-semibold text-slate-900 sm:text-2xl">Ready to use Proovix?</h3>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-500">
            Workers can create an account and accept a team invite. Managers can request
            access and start assigning GPS-verified field work.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <Link
              to={AUTH_PATH}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              Go to sign in
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-[var(--color-white)] px-5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Back to home
            </Link>
          </div>
        </div>
      </section>

      <footer className="flex flex-col items-center gap-3 border-t border-slate-200 pt-8 text-center text-xs text-slate-500">
        <p>Proovix documentation · Worker &amp; manager guide</p>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[var(--color-white)] px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
        >
          <ArrowUp className="h-3.5 w-3.5" />
          Back to top
        </button>
      </footer>
    </>
  );
}

export default DocumentationPage;
