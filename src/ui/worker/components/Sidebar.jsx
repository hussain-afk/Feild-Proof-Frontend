import { useState, useContext, useEffect, useMemo } from "react";
import ProovixLogo from "../../ProovixLogo.jsx";
import {
  LayoutDashboard,
  UserCircle,
  ClipboardCheck,
  CalendarDays,
  Lock,
  Mail,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  MessageCircle,
  LifeBuoy,
} from "lucide-react";
import useAuth from "../../../hooks/useAuth";
import { context } from "../../../context/context.jsx";
import { NavLink } from "react-router-dom";
import { canUseChatPlan } from "../../../utils/PlanAccess.jsx";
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
        initialsOf(user?.name, "W")
      )}
    </span>
  );
}

function WorkerSidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const { user, myTasks, myInvitations, chatUnread } = useContext(context);
  const { logout } = useAuth();

  const isFreeWorker = !user?.managerId;
  // Chat tabhi unlocked hai jab manager ke paas active chat-capable plan ho.
  const chatOpen = !isFreeWorker && canUseChatPlan(user?.managerId?.subscription);
  const profilePath = user?._id ? `/worker/me/${user._id}` : "/worker";

  // Sidebar badges (sirf real pending/unread numbers)
  const counts = {
    tasks: (myTasks || []).filter(
      (t) => t?.status === "pending" || t?.status === "rejected"
    ).length,
    "my-invites": (myInvitations || []).length,
    chat: chatOpen ? Number(chatUnread?.total) || 0 : 0,
  };

  const onLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Error during logout:", error);
    }
  };

  const sections = useMemo(
    () => [
      {
        title: "Work",
        items: [
          {
            id: "tasks",
            label: "My tasks",
            path: "/worker",
            icon: LayoutDashboard,
            end: true,
            needsTeam: true,
          },
          {
            id: "reviewed",
            label: "Reviewed tasks",
            path: "/worker/reviewed",
            icon: ClipboardCheck,
            end: false,
            needsTeam: true,
          },
          {
            id: "leave",
            label: "Leave",
            path: "/worker/leave",
            icon: CalendarDays,
            end: false,
            needsTeam: true,
          },
        ],
      },
      {
        title: "Team",
        items: [
          {
            id: "my-invites",
            label: "My invites",
            path: "/worker/my-invites",
            icon: Mail,
            end: false,
            needsTeam: false,
          },
          {
            id: "chat",
            label: "Chat",
            path: "/worker/chat",
            icon: MessageCircle,
            end: false,
            needsTeam: true,
          },
        ],
      },
      {
        title: "Account",
        items: [
          {
            id: "support",
            label: "Support",
            path: "/worker/support",
            icon: LifeBuoy,
            end: false,
            needsTeam: false,
          },
          {
            id: "profile",
            label: "Profile",
            path: profilePath,
            icon: UserCircle,
            end: false,
            needsTeam: false,
          },
        ],
      },
    ],
    [profilePath]
  );

  // Task progress mini-card (soft mockup style, real numbers)
  const taskList = Array.isArray(myTasks) ? myTasks : [];
  const doneCount = taskList.filter((task) => {
    const status = String(task?.status || "").toLowerCase();
    return status === "completed" || status === "approved";
  }).length;
  const taskPct = taskList.length
    ? Math.round((doneCount / taskList.length) * 100)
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

  const rolePill = (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-2.5 py-0.5 text-[11px] font-medium text-ink2">
      <span className="h-1.5 w-1.5 rounded-full bg-sage" />
      Worker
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
        aria-label="Worker navigation"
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
          {isFreeWorker && showLabels && (
            <NavLink
              to="/worker/my-invites"
              onClick={() => setIsMobileOpen(false)}
              className={`mb-4 flex items-start gap-2.5 rounded-xl border border-[var(--pv-worker-amber-shell-border)] bg-amberbg p-3 transition hover:border-[var(--pv-worker-amber-shell-hover)] ${focusRing}`}
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--pv-worker-amber-icon-bg)] text-[var(--pv-dashboard-amber-text)]">
                <Lock className="h-3.5 w-3.5" strokeWidth={1.8} />
              </span>
              <span className="text-[11px] leading-relaxed text-[var(--pv-worker-amber-body)]">
                <span className="block font-semibold text-[var(--pv-worker-amber-heading)]">
                  Tasks are locked
                </span>
                Join a manager&apos;s team from My invites to unlock them.
              </span>
            </NavLink>
          )}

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
                  const teamLocked = isFreeWorker && item.needsTeam;
                  const planLocked =
                    !isFreeWorker && item.id === "chat" && !chatOpen;
                  const locked = teamLocked || planLocked;

                  if (locked) {
                    return (
                      <li key={item.id}>
                        <div
                          title={
                            planLocked
                              ? showLabels
                                ? "Ask your manager to upgrade the team plan"
                                : `${item.label} · Pro only`
                              : showLabels
                                ? "Join a team to unlock"
                                : `${item.label} · Join a team`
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
                              {planLocked ? (
                                <span className="shrink-0 rounded-full bg-amberbg px-1.5 py-px text-[10px] font-semibold text-[var(--pv-dashboard-amber-text)]">
                                  Pro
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

        {/* Footer: progress mini-card + user row */}
        <div className="mt-auto shrink-0 px-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
          {showLabels ? (
            <div className="flex flex-col gap-2.5">
              <div className="rounded-xl border border-line bg-card px-2.5 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <b className="truncate text-[11.5px] font-semibold text-ink">
                    Task progress
                  </b>
                  <span className="shrink-0 text-[10px] tabular-nums text-ink3">
                    {doneCount} / {taskList.length}
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] text-ink3">Tasks completed</p>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-[var(--pv-dashboard-progress-track)]">
                  <div
                    className="h-full rounded-full bg-[var(--pv-dashboard-progress-fill)] transition-[width] duration-500"
                    style={{ width: `${taskPct}%` }}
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
                      {user?.name || "Worker"}
                    </p>
                    <p className="truncate text-[10px] text-ink3">Worker</p>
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

export default WorkerSidebar;
