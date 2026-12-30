import { useContext, useEffect, useId, useRef, useState } from "react";
import { Bell, BellRing, Loader2, MapPin, Trash2, Volume2 } from "lucide-react";
import toast from "react-hot-toast";

import { context } from "../context/context";
import useNotification from "../hooks/useNotification";
import usePushNotifications from "../hooks/usePushNotifications.jsx";
import { markNotificationsRead } from "../api/notification.api.js";
import { focusRing } from "./DashboardKit.jsx";

const formatTimeAgo = (isoString) => {
  if (!isoString) return "";

  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";

  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

/* ------------------------------------------------------------------ */
/* One notification row                                                 */
/* ------------------------------------------------------------------ */

function NotificationItem({ notification, onDelete, deleting }) {
  const id = notification._id || notification.id;
  const unread = !notification.isRead;
  const location = notification.task?.siteLocation?.name;

  const meta = [
    formatTimeAgo(notification.createdAt),
    notification.sender?.name || "Manager",
  ].filter(Boolean);

  return (
    <li
      className={`group relative flex gap-2.5 px-4 py-3 transition-colors hover:bg-card2 ${
        unread ? "bg-accentsoft/40" : ""
      }`}
    >
      {/* Unread marker */}
      <span
        aria-hidden="true"
        className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${
          unread ? "bg-accent" : "bg-transparent"
        }`}
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3
            className={`truncate text-[12.5px] ${
              unread ? "font-semibold text-ink" : "font-medium text-ink2"
            }`}
          >
            {notification.title || "Task update"}
            {unread && <span className="sr-only"> (unread)</span>}
          </h3>

          <button
            type="button"
            onClick={(event) => onDelete(event, id)}
            disabled={deleting}
            title="Delete notification"
            aria-label="Delete notification"
            className={`-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink3 transition hover:bg-rosebg hover:text-[var(--pv-dashboard-rose-text)] disabled:cursor-not-allowed disabled:opacity-50 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 ${focusRing}`}
          >
            {deleting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} />
            )}
          </button>
        </div>

        <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-ink3">
          {notification.message || "You have a new update."}
        </p>

        <p className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-[10.5px] text-ink3">
          {meta.join(" · ")}

          {location && (
            <span className="inline-flex min-w-0 items-center gap-1 text-accent">
              <span aria-hidden="true">·</span>
              <MapPin className="h-3 w-3 shrink-0" strokeWidth={1.7} />
              <span className="truncate">{location}</span>
            </span>
          )}
        </p>
      </div>
    </li>
  );
}

function GroupLabel({ children }) {
  return (
    <li className="bg-card2/60 px-4 pb-1.5 pt-2.5 text-[9.5px] font-semibold uppercase tracking-[0.11em] text-[var(--pv-dashboard-section-label)]">
      {children}
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Dropdown                                                             */
/* ------------------------------------------------------------------ */

function NotificationDropdown() {
  const { notifications, setNotifications, enableNotificationSound } =
    useContext(context);
  const { handleDeleteNotification } = useNotification();
  const { supported, permission, subscribed, busy, enable } =
    usePushNotifications();

  const [notifOpen, setNotifOpen] = useState(false);
  const [panelTop, setPanelTop] = useState(72);
  const [deletingId, setDeletingId] = useState(null);

  const notifRef = useRef(null);
  const bellRef = useRef(null);
  const panelId = useId();

  const list = Array.isArray(notifications) ? notifications : [];
  const unreadList = list.filter((n) => !n.isRead);
  const readList = list.filter((n) => n.isRead);
  const unreadCount = unreadList.length;

  // Dropdown kholte hi unread notifications read mark karo (badge clear)
  useEffect(() => {
    if (!notifOpen || unreadCount === 0) return;

    let cancelled = false;

    markNotificationsRead()
      .then(() => {
        if (cancelled) return;

        setNotifications((items) =>
          (items || []).map((item) => ({ ...item, isRead: true }))
        );
      })
      .catch(() => {
        // silent - agli baar try hoga
      });

    return () => {
      cancelled = true;
    };
  }, [notifOpen, unreadCount, setNotifications]);

  useEffect(() => {
    if (!notifOpen) return;

    const handleOutsideClick = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setNotifOpen(false);
        bellRef.current?.focus();
      }
    };

    // Phone par panel poori chaudai mein bell ke neeche khulta hai
    const updatePosition = () => {
      const rect = bellRef.current?.getBoundingClientRect();
      if (rect) setPanelTop(Math.round(rect.bottom + 10));
    };

    updatePosition();

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [notifOpen]);

  const handleDelete = async (event, notificationId) => {
    event.stopPropagation();

    if (!notificationId || deletingId) return;

    setDeletingId(notificationId);

    try {
      await handleDeleteNotification(notificationId);
    } finally {
      setDeletingId(null);
    }
  };

  const handleEnablePush = async () => {
    if (!supported) {
      toast.error("Push notifications are not supported on this device.");
      return;
    }

    if (permission === "denied") {
      toast.error(
        "Notifications are blocked. Allow them from browser site settings."
      );
      return;
    }

    const result = await enable();

    if (result.ok) {
      toast.success("Notifications enabled for this device.");
    } else if (result.message) {
      toast.error(result.message);
    }
  };

  const renderItems = (items) =>
    items.map((notification) => {
      const id = notification._id || notification.id;

      return (
        <NotificationItem
          key={id}
          notification={notification}
          onDelete={handleDelete}
          deleting={deletingId === id}
        />
      );
    });

  return (
    <>
      <div ref={notifRef} className="relative shrink-0">
        {/* Bell */}
        <button
          ref={bellRef}
          type="button"
          onClick={() => setNotifOpen((open) => !open)}
          aria-haspopup="dialog"
          aria-expanded={notifOpen}
          aria-controls={panelId}
          aria-label={
            unreadCount > 0
              ? `Notifications, ${unreadCount} unread`
              : "Notifications"
          }
          className={`relative flex h-[34px] w-[34px] items-center justify-center rounded-[9px] border transition-colors ${focusRing} ${
            notifOpen
              ? "border-line bg-card2 text-ink"
              : "border-line bg-card text-[var(--pv-dashboard-notification-muted)] hover:bg-card2 hover:text-ink"
          }`}
        >
          <Bell className="h-[15px] w-[15px]" strokeWidth={1.7} />

          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute right-[7px] top-[7px] flex h-[15px] min-w-[15px] -translate-y-1/3 translate-x-1/3 items-center justify-center rounded-full border-[1.5px] border-topbar bg-accent px-1 text-[9px] font-semibold leading-none text-[var(--pv-dashboard-button-text)]"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>

        {/* Panel */}
        {notifOpen && (
          <div
            id={panelId}
            role="dialog"
            aria-label="Notifications"
            style={{ "--fp-top": `${panelTop}px` }}
            className="fp-notification-panel fixed inset-x-3 top-[var(--fp-top)] z-[100] overflow-hidden rounded-[14px] border border-line bg-card shadow-[0_18px_44px_-16px_var(--pv-shadow-deep)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2.5 sm:w-[360px]"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-linesoft px-4 py-3">
              <div className="min-w-0">
                <h2 className="font-display text-[13px] font-semibold text-ink">
                  Notifications
                </h2>
                <p className="mt-0.5 text-[10.5px] text-ink3">
                  {unreadCount > 0
                    ? `${unreadCount} unread`
                    : list.length > 0
                      ? "You're all caught up"
                      : "Nothing new"}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleEnablePush}
                  disabled={busy || !supported}
                  title={
                    !supported
                      ? "Push notifications not supported on this device"
                      : permission === "denied"
                        ? "Notifications blocked in browser settings"
                        : subscribed
                          ? "Notifications are on for this device"
                          : "Get alerts even when Proovix is closed"
                  }
                  className={`flex h-[30px] items-center gap-1.5 rounded-lg border border-line bg-card px-2.5 text-[11px] font-medium text-ink2 transition hover:bg-card2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.7} />
                  ) : (
                    <BellRing className="h-3.5 w-3.5 text-ink3" strokeWidth={1.7} />
                  )}
                  {subscribed ? "Alerts on" : "Alerts"}
                </button>

                <button
                  type="button"
                  onClick={enableNotificationSound}
                  title="Enable notification sound"
                  className={`flex h-[30px] items-center gap-1.5 rounded-lg border border-line bg-card px-2.5 text-[11px] font-medium text-ink2 transition hover:bg-card2 hover:text-ink ${focusRing}`}
                >
                  <Volume2 className="h-3.5 w-3.5 text-ink3" strokeWidth={1.7} />
                  Sound
                </button>
              </div>
            </div>

            {!subscribed && supported && permission !== "denied" && (
              <p className="border-b border-linesoft bg-card2/40 px-4 py-2 text-[10.5px] leading-relaxed text-ink3">
                Turn on alerts to get notified on this device even when Proovix
                is closed.
              </p>
            )}

            {/* List */}
            <div className="max-h-[min(26rem,65vh)] overflow-y-auto [scrollbar-color:var(--pv-dashboard-scrollbar)_transparent] [scrollbar-width:thin]">
              {list.length > 0 ? (
                <ul className="divide-y divide-[var(--color-linesoft)]">
                  {unreadList.length > 0 && (
                    <>
                      {readList.length > 0 && <GroupLabel>New</GroupLabel>}
                      {renderItems(unreadList)}
                    </>
                  )}

                  {readList.length > 0 && (
                    <>
                      {unreadList.length > 0 && <GroupLabel>Earlier</GroupLabel>}
                      {renderItems(readList)}
                    </>
                  )}
                </ul>
              ) : (
                <div className="flex flex-col items-center px-6 py-10 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-[11px] border border-line bg-card2 text-ink3">
                    <Bell className="h-[18px] w-[18px]" strokeWidth={1.7} />
                  </div>
                  <h3 className="mt-3 text-[12.5px] font-semibold text-ink">
                    No notifications
                  </h3>
                  <p className="mt-1 max-w-[230px] text-[11px] leading-relaxed text-ink3">
                    Task updates will appear here as soon as there is something
                    new.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fp-notification-enter {
          from { opacity: 0; transform: translateY(-6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .fp-notification-panel {
          animation: fp-notification-enter 150ms ease-out;
        }
        @media (prefers-reduced-motion: reduce) {
          .fp-notification-panel { animation: none; }
        }
      `}</style>
    </>
  );
}

export default NotificationDropdown;
