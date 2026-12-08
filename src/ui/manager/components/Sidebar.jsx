import { useState, useContext, useEffect } from "react";
import feildproofLogo from "../../../assets/fieldproof-logo.png";
import {
  ListTodo,
  ClipboardCheck,
  FileText,
  UserCircle,
  Users,
  Mail,
  BadgeCheck,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  ShieldCheck,
  X,
  MessageCircle,
  Lock,
  CreditCard,
} from "lucide-react";
import useAuth from "../../../hooks/useAuth";
import { context } from "../../../context/context.jsx";
import { NavLink } from "react-router-dom";
import { canUseChatPlan } from "../../../utils/PlanAccess.jsx";

const ACCENT = {
  pill: "border-violet-500/20 bg-violet-500/10 text-violet-300",
  dot: "bg-violet-400",
  tile: "bg-gradient-to-br from-violet-400 to-indigo-700 shadow-violet-600/30",
  glow: "bg-violet-500/10",
  line: "via-violet-500/40",
  active:
    "bg-gradient-to-r from-violet-500/[0.16] via-violet-500/[0.06] to-transparent text-violet-100 ring-1 ring-inset ring-violet-500/20",
  activeIcon:
    "bg-violet-500/20 text-violet-300 shadow-[0_0_18px_rgba(139,92,246,0.22)]",
  activeBar: "from-violet-300 to-violet-500",
  focus:
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/60",
};

function UserAvatar({
  user,
  subscription,
  className = "",
  showStatus = false,
}) {
  const initial = user?.name?.charAt(0)?.toUpperCase() || "M";

  const plan = subscription?.plan?.toLowerCase();

  const isPro = plan === "pro";
  const isBasicOrEnterprise = ["basic", "enterprise"].includes(plan);

  const hasPremiumRing = isPro || isBasicOrEnterprise;

  const ringStyle = isPro
    ? "bg-gradient-to-tr from-blue-500 via-purple-500 via-pink-500 to-red-500 shadow-[0_0_15px_rgba(139,92,246,0.35)] hover:shadow-[0_0_22px_rgba(168,85,247,0.5)]"
    : isBasicOrEnterprise
      ? "bg-gradient-to-tr from-blue-400 via-sky-500 to-cyan-400 shadow-[0_0_12px_rgba(59,130,246,0.3)] hover:shadow-[0_0_18px_rgba(59,130,246,0.5)]"
      : "";

  return (
    <div
      className={`relative isolate shrink-0 ${
        hasPremiumRing
          ? `rounded-full ${ringStyle} p-[5px] transition-all duration-300`
          : ""
      } ${className}`}
    >
      <div
        className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#111827] text-sm font-semibold text-white ${
          hasPremiumRing ? "ring-2 ring-[#0d1524]" : ""
        }`}
      >
        {user?.avatar ? (
          <img
            src={user.avatar}
            alt={user?.name ? `${user.name} avatar` : "User avatar"}
            className="h-full w-full rounded-full object-cover transition-transform duration-500 hover:scale-110"
          />
        ) : (
          <span
            className={
              isPro
                ? "bg-gradient-to-br from-blue-300 via-purple-300 to-pink-300 bg-clip-text text-transparent"
                : isBasicOrEnterprise
                  ? "bg-gradient-to-br from-blue-300 to-cyan-300 bg-clip-text text-transparent"
                  : ""
            }
          >
            {initial}
          </span>
        )}
      </div>

      {showStatus && (
        <span className="absolute bottom-0 right-0 z-10 flex h-3.5 w-3.5 items-center justify-center rounded-full border-[2.5px] border-[#0d1524] bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]">
          <span className="h-1 w-1 rounded-full bg-white" />
        </span>
      )}
    </div>
  );
}

function ManagerSidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const { user, mySubscription } = useContext(context);
  const chatOpen = canUseChatPlan(mySubscription);
  const { logout } = useAuth();

  const planLabel = mySubscription?.plan
    ? mySubscription.plan.charAt(0).toUpperCase() +
      mySubscription.plan.slice(1).toLowerCase()
    : null;

  const onLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Error during logout:", error);
    }
  };

  const sections = [
    {
      title: "Workspace",
      items: [
        {
          id: "tasks",
          label: "Home",
          path: "/manager",
          icon: ListTodo,
          end: true,
        },
        {
          id: "verification",
          label: "Verification & Approval",
          path: "/manager/verification",
          icon: BadgeCheck,
          end: false,
        },
        {
          id: "reviewed",
          label: "Review & Payment",
          path: "/manager/reviewed",
          icon: ClipboardCheck,
          end: false,
        },
        {
          id: "reports",
          label: "Reports",
          path: "/manager/reports",
          icon: FileText,
          end: false,
        },
        {
          id: "chat",
          label: "Chat",
          path: "/manager/chat",
          icon: MessageCircle,
          end: false,
          locked: !chatOpen,
          badge: chatOpen ? null : "Pro",
        },
      ],
    },
    {
      title: "Team",
      items: [
        {
          id: "available-workers",
          label: "Available workers",
          path: "/manager/available-workers",
          icon: Users,
          end: false,
        },
        {
          id: "pending-invites",
          label: "Pending invites",
          path: "/manager/pending-invites",
          icon: Mail,
          end: false,
        },
      ],
    },
    {
      title: "Account",
      items: [
        {
          id: "All Plans",
          label: "All Plans",
          path: "/manager/plans",
          icon: CreditCard,
          end: false,
        },
        {
          id: "profile",
          label: "Profile",
          path: `/manager/me/${user?._id}`,
          icon: UserCircle,
          end: false,
        },
      ],
    },
  ];

  const profilePath = `/manager/me/${user?._id}`;
  const showLabels = !isCollapsed || isMobileOpen;

  useEffect(() => {
    if (!isMobileOpen) return;
    const onKey = (e) => e.key === "Escape" && setIsMobileOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [isMobileOpen]);

  const rolePill = (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${ACCENT.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${ACCENT.dot}`} />
      Manager
    </span>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex w-full items-center justify-between border-b border-slate-800/80 bg-[#0a0f1a]/90 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2.5">
          <img src={feildproofLogo} alt="FieldProof Logo" className="h-10 w-auto" />
          {rolePill}
        </div>

        <button
          type="button"
          onClick={() => setIsMobileOpen((o) => !o)}
          aria-label={isMobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMobileOpen}
          className={`flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/40 text-slate-300 transition hover:border-slate-700 hover:bg-slate-800 hover:text-white ${ACCENT.focus}`}
        >
          {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm lg:hidden"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Manager navigation"
        className={`fixed left-0 top-0 z-50 flex h-[100dvh] shrink-0 flex-col border-r border-slate-800/80 bg-gradient-to-b from-[#0c1120] via-[#0a0f1a] to-[#080d15] transition-all duration-300 motion-reduce:transition-none lg:sticky
          ${isMobileOpen ? "w-[272px] translate-x-0 shadow-2xl shadow-black/60" : "-translate-x-full lg:translate-x-0"}
          ${isCollapsed ? "lg:w-[76px]" : "lg:w-[272px]"}
        `}
      >
        {/* Ambient accent */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className={`absolute -top-24 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full blur-3xl ${ACCENT.glow}`} />
          <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent to-transparent ${ACCENT.line}`} />
        </div>

        {/* Collapse */}
        <button
          type="button"
          onClick={() => setIsCollapsed((c) => !c)}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`absolute -right-3 top-8 z-50 hidden h-6 w-6 items-center justify-center rounded-full border border-slate-700 bg-[#0d1524] text-slate-400 shadow-lg shadow-black/40 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white lg:flex ${ACCENT.focus}`}
        >
          {isCollapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>

        {/* Brand */}
        <div className="relative flex h-[4.5rem] shrink-0 items-center gap-3 border-b border-slate-800/80 px-4">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-lg ${ACCENT.tile}`}>
            <ShieldCheck className="h-5 w-5" />
          </div>
          {showLabels && (
            <>
              <img
                src={feildproofLogo}
                alt="FieldProof Logo"
                className="h-9 w-auto min-w-0"
              />
              <span className="ml-auto hidden lg:inline-flex">{rolePill}</span>
            </>
          )}
          <button
            type="button"
            onClick={() => setIsMobileOpen(false)}
            aria-label="Close menu"
            className={`ml-auto rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white lg:hidden ${ACCENT.focus}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-5 [scrollbar-width:thin] [scrollbar-color:#1e293b_transparent]">
          <div className="space-y-5">
            {sections.map((section, sectionIndex) => (
              <div key={section.title}>
                {showLabels ? (
                  <p className="mb-2 flex items-center gap-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                    {section.title}
                    <span className="h-px flex-1 bg-slate-800/80" />
                  </p>
                ) : (
                  sectionIndex > 0 && (
                    <div className="mx-auto mb-3 h-px w-6 bg-slate-800" />
                  )
                )}

                <ul className="space-y-1">
                  {section.items.map((item) => {
                    const Icon = item.icon;

                    // ----- LOCKED (chat free plan) -----
                    if (item.locked) {
                      return (
                        <li key={item.id}>
                          <div
                            title={
                              showLabels
                                ? "Upgrade to Pro or Enterprise"
                                : `${item.label} · Pro only`
                            }
                            aria-disabled="true"
                            className={`group relative flex h-11 cursor-not-allowed items-center gap-3 rounded-xl text-[13px] font-medium text-slate-500 opacity-80 ${
                              showLabels ? "px-2.5" : "justify-center px-0"
                            }`}
                          >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800/40 text-slate-600">
                              <Icon className="h-4 w-4" strokeWidth={1.75} />
                            </span>
                            {showLabels && (
                              <>
                                <span className="min-w-0 flex-1 truncate">
                                  {item.label}
                                </span>
                                {item.badge ? (
                                  <span className="shrink-0 rounded-full border border-amber-500/20 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                                    {item.badge}
                                  </span>
                                ) : (
                                  <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                                )}
                              </>
                            )}
                            {!showLabels && (
                              <Lock className="absolute bottom-1.5 right-2.5 h-3 w-3 text-slate-500" />
                            )}
                          </div>
                        </li>
                      );
                    }

                    // ----- NORMAL LINK -----
                    return (
                      <li key={item.id}>
                        <NavLink
                          to={item.path}
                          end={item.end}
                          onClick={() => setIsMobileOpen(false)}
                          title={showLabels ? undefined : item.label}
                          aria-label={item.label}
                          className={({ isActive }) =>
                            `group relative flex h-11 items-center gap-3 rounded-xl text-[13px] font-medium transition-all duration-200 ${ACCENT.focus} ${
                              showLabels ? "px-2.5" : "justify-center px-0"
                            } ${
                              isActive
                                ? ACCENT.active
                                : "text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
                            }`
                          }
                        >
                          {({ isActive }) => (
                            <>
                              {isActive && (
                                <span
                                  className={`absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b ${ACCENT.activeBar}`}
                                />
                              )}
                              <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200 ${
                                  isActive
                                    ? ACCENT.activeIcon
                                    : "bg-slate-800/40 text-slate-500 group-hover:bg-slate-800 group-hover:text-slate-200"
                                }`}
                              >
                                <Icon className="h-4 w-4" strokeWidth={1.75} />
                              </span>
                              {showLabels && (
                                <span className="min-w-0 flex-1 truncate">
                                  {item.label}
                                </span>
                              )}
                            </>
                          )}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </nav>

        {/* Footer */}
        <div className="relative shrink-0 border-t border-slate-800/80 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {showLabels ? (
            <div className="flex items-center gap-2.5 rounded-2xl border border-slate-800/70 bg-gradient-to-b from-[#0d1524] to-[#0b101b] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <NavLink
                to={profilePath}
                onClick={() => setIsMobileOpen(false)}
                title="View profile"
                className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 transition hover:bg-white/[0.05] ${ACCENT.focus}`}
              >
                <UserAvatar user={user} subscription={mySubscription} showStatus className="h-10 w-10" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-medium text-white">
                      {user?.name || "Manager"}
                    </p>
                    {planLabel && (
                      <span className="shrink-0 rounded-full border border-violet-500/20 bg-violet-500/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-violet-300">
                        {planLabel}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[11px] text-slate-500">
                    {user?.email || "manager@fieldproof.com"}
                  </p>
                </div>
              </NavLink>
              <button
                type="button"
                onClick={onLogout}
                title="Log out"
                aria-label="Log out"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400 ${ACCENT.focus}`}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <NavLink
                to={profilePath}
                title="View profile"
                className={`rounded-full ${ACCENT.focus}`}
              >
                <UserAvatar user={user} subscription={mySubscription} showStatus className="h-10 w-10" />
              </NavLink>
              <button
                type="button"
                onClick={onLogout}
                title="Log out"
                aria-label="Log out"
                className={`flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400 ${ACCENT.focus}`}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

export default ManagerSidebar;
