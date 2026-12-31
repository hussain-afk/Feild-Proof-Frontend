import { useState, useContext, useEffect } from "react";
import ProovixLogo from "../../ProovixLogo.jsx";
import {
  LayoutDashboard,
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
  X,
  MessageCircle,
  Lock,
  CreditCard,
  LifeBuoy,
  Inbox,
  CalendarDays,
} from "lucide-react";
import useAuth from "../../../hooks/useAuth";
import { context } from "../../../context/context.jsx";
import { socket } from "../../../services/socket.js";
import { getMyRequests } from "../../../api/customerRequest.api.js";
import { getTeamLeaves } from "../../../api/leave.api.js";
import { NavLink } from "react-router-dom";
import { canUseChatPlan, canUseReports } from "../../../utils/PlanAccess.jsx";
import { initialsOf, focusRing } from "../../DashboardKit.jsx";

function UserAvatar({ user, className = "" }) {
  const pic = user?.avatar || user?.profilePic;

  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-chip font-display text-[11px] font-semibold text-chiptext ring-2 ring-card ${className}`}
    >
      {pic ? (
        <img
          src={pic}
          alt={user?.name ? `${user.name} avatar` : "User avatar"}
          className="h-full w-full object-cover"
        />
      ) : (
        initialsOf(user?.name, "M")
      )}
    </span>
  );
}

function ManagerSidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [requestUnread, setRequestUnread] = useState(0);
  const [leavePending, setLeavePending] = useState(0);

  const {
    user,
    mySubscription,
    myWorkers,
    verificationStatus,
    myApprovedTasks,
    managerInvitations,
    managerReceivedInvitations,
    chatUnread,
  } = useContext(context);
  const chatOpen = canUseChatPlan(mySubscription);
  const reportsOpen = canUseReports(mySubscription);
  const { logout } = useAuth();

  // Sidebar badges (sirf real pending/unread numbers)
  const counts = {
    verification: (verificationStatus || []).filter(
      (v) => !v.isVerified && v.checkOut?.time && v.checkOut?.photoUrl
    ).length,
    reviewed: (myApprovedTasks || []).filter(
      (item) => item?.payslip && item.payslip.status === "unpaid"
    ).length,
    "pending-invites":
      (managerInvitations || []).length +
      (managerReceivedInvitations || []).length,
    requests: requestUnread,
    leave: leavePending,
    chat: chatOpen ? Number(chatUnread?.total) || 0 : 0,
  };

  const onLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Error during logout:", error);
    }
  };

  const profilePath = user?._id ? `/manager/me/${user._id}` : "/manager";

  const sections = [
    {
      title: "Overview",
      items: [
        {
          id: "home",
          label: "Dashboard",
          path: "/manager",
          icon: LayoutDashboard,
          end: true,
        },
      ],
    },
    {
      title: "Work",
      items: [
        {
          id: "requests",
          label: "Customer Requests",
          path: "/manager/requests",
          icon: Inbox,
          end: false,
        },
        {
          id: "leave",
          label: "Leave Requests",
          path: "/manager/leave",
          icon: CalendarDays,
          end: false,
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
          locked: !reportsOpen,
          badge: reportsOpen ? null : "Pro",
          icon: FileText,
          end: false,
        },
      ],
    },
    {
      title: "Team",
      items: [
        {
          id: "chat",
          label: "Chat",
          path: "/manager/chat",
          icon: MessageCircle,
          end: false,
          locked: !chatOpen,
          badge: chatOpen ? null : "Pro",
        },
        {
          id: "available-workers",
          label: "Available Workers",
          path: "/manager/available-workers",
          icon: Users,
          end: false,
        },
        {
          id: "pending-invites",
          label: "Pending Invites",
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
          id: "plans",
          label: "All Plans",
          path: "/manager/plans",
          icon: CreditCard,
          end: false,
        },
        {
          id: "support",
          label: "Support",
          path: "/manager/support",
          icon: LifeBuoy,
          end: false,
        },
        {
          id: "profile",
          label: "Profile",
          path: profilePath,
          icon: UserCircle,
          end: false,
        },
      ],
    },
  ];

  // Plan mini-card (soft mockup style, real numbers)
  const planRaw = String(mySubscription?.plan || "").trim();
  const planLabel = planRaw
    ? `${planRaw.charAt(0).toUpperCase()}${planRaw.slice(1).toLowerCase()} plan`
    : "Team plan";
  const workerLimit = Number(mySubscription?.workerLimit) || 0;
  const workerCount = Array.isArray(myWorkers) ? myWorkers.length : 0;
  const planPct =
    workerLimit > 0
      ? Math.min(100, Math.round((workerCount / workerLimit) * 100))
      : 0;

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

  // Customer request unread badge — page khud bhi fetch karta hai, ye sirf count sync karta hai.
  useEffect(() => {
    let alive = true;

    const refreshRequests = async () => {
      try {
        const data = await getMyRequests();
        if (alive) setRequestUnread(Number(data?.unreadCount) || 0);
      } catch {
        // Badge best-effort hai; failure par purana count rehta hai.
      }
    };

    const onRefresh = () => void refreshRequests();

    void refreshRequests();
    socket.on("customer-request:new", onRefresh);
    socket.on("customer-request:read", onRefresh);
    socket.on("connect", onRefresh);
    window.addEventListener("customer-requests:changed", onRefresh);

    return () => {
      alive = false;
      socket.off("customer-request:new", onRefresh);
      socket.off("customer-request:read", onRefresh);
      socket.off("connect", onRefresh);
      window.removeEventListener("customer-requests:changed", onRefresh);
    };
  }, []);

  // Pending leave requests badge - page khud bhi fetch karta hai, ye sirf count sync karta hai.
  useEffect(() => {
    let alive = true;

    const refreshLeaves = async () => {
      try {
        const data = await getTeamLeaves();
        if (alive) setLeavePending((data?.pending || []).length);
      } catch {
        // Badge best-effort hai; failure par purana count rehta hai.
      }
    };

    const onRefresh = () => void refreshLeaves();

    void refreshLeaves();
    socket.on("leave:updated", onRefresh);
    socket.on("connect", onRefresh);
    window.addEventListener("leave:changed", onRefresh);

    return () => {
      alive = false;
      socket.off("leave:updated", onRefresh);
      socket.off("connect", onRefresh);
      window.removeEventListener("leave:changed", onRefresh);
    };
  }, []);

  const rolePill = (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-2.5 py-0.5 text-[11px] font-medium text-ink2">
      <span className="h-1.5 w-1.5 rounded-full bg-accent" />
      Manager
    </span>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex w-full items-center justify-between border-b border-line bg-panel px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2.5">
          <ProovixLogo alt="Proovix" className="h-9 w-auto" />
          {rolePill}
        </div>

        <button
          type="button"
          onClick={() => setIsMobileOpen((o) => !o)}
          aria-label={isMobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMobileOpen}
          className={`flex h-10 w-10 items-center justify-center rounded-[10px] border border-line bg-card text-ink2 transition hover:bg-card2 hover:text-ink ${focusRing}`}
        >
          {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[var(--pv-dashboard-backdrop)]/45 backdrop-blur-sm lg:hidden"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Manager navigation"
        className={`fixed left-0 top-0 z-50 flex h-[100dvh] shrink-0 flex-col border-r border-line bg-panel transition-all duration-300 motion-reduce:transition-none lg:sticky
          ${isMobileOpen ? "w-[232px] translate-x-0 shadow-[0_18px_45px_-18px_var(--pv-shadow-deep)]" : "-translate-x-full lg:translate-x-0"}
          ${isCollapsed ? "lg:w-[76px]" : "lg:w-[222px]"}
        `}
      >
        {/* Collapse */}
        <button
          type="button"
          onClick={() => setIsCollapsed((c) => !c)}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`absolute -right-3 top-9 z-50 hidden h-6 w-6 items-center justify-center rounded-full border border-line bg-card text-ink3 shadow-[0_1px_4px_var(--pv-shadow-knob)] transition hover:bg-card2 hover:text-ink lg:flex ${focusRing}`}
        >
          {isCollapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>

        {/* Brand */}
        <div
          className={`flex shrink-0 items-center gap-2 pb-3 pt-[18px] ${
            showLabels ? "px-4" : "justify-center px-2"
          }`}
        >
          {showLabels ? (
            <ProovixLogo alt="Proovix" className="h-9 w-auto min-w-0" />
          ) : (
            <img
              src="/icons/icon-192.png"
              alt="Proovix"
              className="h-9 w-9 shrink-0 rounded-[10px]"
            />
          )}
          <button
            type="button"
            onClick={() => setIsMobileOpen(false)}
            aria-label="Close menu"
            className={`ml-auto rounded-lg p-1.5 text-ink3 transition hover:bg-card2 hover:text-ink lg:hidden ${focusRing}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3.5 pb-2">
          {sections.map((section, sectionIndex) => (
            <div key={section.title} className={sectionIndex === 0 ? "" : "mt-4"}>
              {showLabels ? (
                <p className="mb-1.5 px-2.5 text-[9.5px] font-semibold uppercase tracking-[0.13em] text-[var(--pv-dashboard-section-label)]">
                  {section.title}
                </p>
              ) : (
                sectionIndex > 0 && (
                  <div className="mx-auto mb-2.5 h-px w-6 bg-line" />
                )
              )}

              <ul className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;

                  // ----- LOCKED (chat on free plan) -----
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
                          className={`flex min-h-[36px] cursor-not-allowed items-center gap-2.5 rounded-[9px] text-[12.5px] font-medium text-ink3 ${
                            showLabels
                              ? "px-2.5 py-2"
                              : "relative justify-center px-0 py-2"
                          }`}
                        >
                          <Icon
                            className="h-4 w-4 shrink-0 text-[var(--pv-dashboard-muted-icon)]"
                            strokeWidth={1.7}
                          />
                          {showLabels && (
                            <>
                              <span className="min-w-0 flex-1 leading-[1.3]">
                                {item.label}
                              </span>
                              {item.badge ? (
                                <span className="shrink-0 rounded-full bg-amberbg px-1.5 py-px text-[10px] font-semibold text-[var(--pv-dashboard-amber-text)]">
                                  {item.badge}
                                </span>
                              ) : (
                                <Lock className="h-3.5 w-3.5 shrink-0" />
                              )}
                            </>
                          )}
                          {!showLabels && (
                            <Lock className="absolute bottom-1.5 right-2.5 h-3 w-3" />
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
                          `group relative flex min-h-[36px] items-center gap-2.5 rounded-[9px] text-[12.5px] transition-colors ${focusRing} ${
                            showLabels ? "px-2.5 py-2" : "justify-center px-0 py-2"
                          } ${
                            isActive
                              ? "bg-accentsoft font-semibold text-[var(--pv-dashboard-accent-strong)]"
                              : "font-medium text-ink2 hover:bg-[var(--color-linesoft)] hover:text-ink"
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon
                              className={`h-4 w-4 shrink-0 transition-colors ${
                                isActive
                                  ? "text-[var(--pv-dashboard-accent-icon)]"
                                  : "text-[var(--pv-dashboard-icon-inactive)] group-hover:text-ink2"
                              }`}
                              strokeWidth={isActive ? 2 : 1.7}
                            />
                            {showLabels && (
                              <>
                                <span className="min-w-0 flex-1 leading-[1.3]">
                                  {item.label}
                                </span>
                                {counts[item.id] > 0 && (
                                  <span className="shrink-0 rounded-full bg-accentsoft px-1.5 py-px text-[10px] font-semibold tabular-nums text-[var(--pv-dashboard-accent-strong)]">
                                    {counts[item.id] > 99 ? "99+" : counts[item.id]}
                                  </span>
                                )}
                              </>
                            )}
                            {!showLabels && counts[item.id] > 0 && (
                              <span
                                aria-hidden="true"
                                className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-accent"
                              />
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
        </nav>

        {/* Footer: plan mini-card + user row */}
        <div className="mt-auto shrink-0 px-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
          {showLabels ? (
            <div className="flex flex-col gap-2.5">
              <div className="rounded-xl border border-line bg-card px-2.5 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <b className="truncate text-[11.5px] font-semibold text-ink">
                    {planLabel}
                  </b>
                  <span className="shrink-0 text-[10px] tabular-nums text-ink3">
                    {workerLimit > 0
                      ? `${workerCount} / ${workerLimit}`
                      : `${workerCount}`}
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] text-ink3">
                  Workers on your team
                </p>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-[var(--pv-dashboard-progress-track)]">
                  <div
                    className="h-full rounded-full bg-[var(--pv-dashboard-progress-fill)] transition-[width] duration-500"
                    style={{ width: `${planPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-line bg-card px-2.5 py-2">
                <NavLink
                  to={profilePath}
                  onClick={() => setIsMobileOpen(false)}
                  title="View profile"
                  className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-lg ${focusRing}`}
                >
                  <UserAvatar user={user} className="h-[30px] w-[30px]" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 break-words text-[11.5px] font-semibold leading-[1.2] text-ink">
                      {user?.name || "Manager"}
                    </p>
                    <p className="truncate text-[10px] text-ink3">Manager</p>
                  </div>
                </NavLink>
                <button
                  type="button"
                  onClick={onLogout}
                  title="Log out"
                  aria-label="Log out"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink3 transition hover:bg-rosebg hover:text-[var(--pv-dashboard-rose-text)] ${focusRing}`}
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.7} />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <NavLink
                to={profilePath}
                title={user?.name || "Profile"}
                className={`rounded-full ${focusRing}`}
              >
                <UserAvatar user={user} className="h-8 w-8" />
              </NavLink>
              <button
                type="button"
                onClick={onLogout}
                title="Log out"
                aria-label="Log out"
                className={`flex h-9 w-9 items-center justify-center rounded-[9px] text-ink3 transition hover:bg-rosebg hover:text-[var(--pv-dashboard-rose-text)] ${focusRing}`}
              >
                <LogOut className="h-4 w-4" strokeWidth={1.7} />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

export default ManagerSidebar;
