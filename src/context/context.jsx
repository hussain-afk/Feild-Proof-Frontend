import { createContext, useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { MailWarning } from "lucide-react";

import {
  getCurrentUser,
  getAllUsers,
  getMyWorkers,
  getAvailableWorkers,
} from "../api/auth.api.js";

import { getAllTasks, getMyTasks } from "../api/task.api.js";
import { getNotifications } from "../api/notification.api.js";

import {
  getVerificationStatusAPI,
  getMyApprovedTasks,
  getMyRejectedTasks,
} from "../api/verification.api.js";

import {
  getAdminInfos,
  getManagerRequests,
  getAllPlans,
  getManualPayments,
} from "../api/admin.api.js";
import { getUnreadCounts } from "../api/chat.api.js";

import {
  getWorkerInvitations,
  getWorkerSentInvitations,
  getAvailableManagers,
  getManagerInvitations,
  getManagerReceivedInvitations,
} from "../api/invitation.api.js";

import { getMySubscription } from "../api/billing.api.js";
import { socket } from "../services/socket.js";
import Modal from "../ui/Modal.jsx";

// eslint-disable-next-line react-refresh/only-export-components
export const context = createContext();

const getId = (item) => item?._id || item?.id;

const pendingOnly = (list) =>
  (Array.isArray(list) ? list : []).filter(
    (r) => String(r?.status || "pending").toLowerCase() === "pending"
  );

const addIfNew = (list, item) =>
  list.some((x) => getId(x) === getId(item)) ? list : [item, ...list];

const sameUser = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const HOME = {
  manager: "/manager",
  admin: "/admin",
  worker: "/worker",
};

const REFRESH_GAP = 30 * 1000;
const POLL_MS = 60 * 1000;

const ok = (result) =>
  result?.status === "fulfilled" ? result.value : null;

const ContextProvider = ({ children }) => {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [allTasks, setAllTasks] = useState([]);
  const [myTasks, setMyTasks] = useState([]);
  const [adminInfos, setAdminInfos] = useState(null);
  const [adminPaymentCounts, setAdminPaymentCounts] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [chatUnread, setChatUnread] = useState({ total: 0, byUser: {} });
  const [verificationStatus, setVerificationStatus] = useState([]);
  const [managerRequests, setManagerRequests] = useState([]);
  const [myWorkers, setMyWorkers] = useState([]);
  const [myApprovedTasks, setMyApprovedTasks] = useState([]);
  const [myRejectedTasks, setMyRejectedTasks] = useState([]);
  const [availableWorkers, setAvailableWorkers] = useState([]);
  const [myInvitations, setMyInvitations] = useState([]);
  const [mySentInvitations, setMySentInvitations] = useState([]);
  const [availableManagers, setAvailableManagers] = useState([]);
  const [managerInvitations, setManagerInvitations] = useState([]);
  const [managerReceivedInvitations, setManagerReceivedInvitations] = useState([]);

  const [mySubscription, setMySubscription] = useState(null);
  const [allPlans, setAllPlans] = useState([]);

  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const userId = user?._id || user?.id;
  const role = user?.role;

  const busy = useRef(false);
  const lastFetch = useRef(0);
  const initialLoadDone = useRef(false);
  const verifyShown = useRef(false);
  const roleRef = useRef(null);
  const prevUserId = useRef(null);
  const navRef = useRef(navigate);
  const refreshRef = useRef(null);
  const syncRef = useRef(null);

  const notificationAudio = useRef(null);
  const soundEnabled = useRef(false);
  const playedNotifications = useRef(new Set());

  useEffect(() => {
    navRef.current = navigate;
  }, [navigate]);

  useEffect(() => {
    roleRef.current = role || null;
  }, [role]);

  useEffect(() => {
    notificationAudio.current = new Audio("/notification.mp3");
    notificationAudio.current.volume = 0.5;
    notificationAudio.current.preload = "auto";

    return () => {
      if (notificationAudio.current) {
        notificationAudio.current.pause();
        notificationAudio.current = null;
      }
    };
  }, []);

  const enableNotificationSound = useCallback(async () => {
    const audio = notificationAudio.current;

    if (!audio) return;

    try {
      audio.volume = 0;
      await audio.play();
      audio.pause();
      audio.currentTime = 0;
      audio.volume = 0.5;

      soundEnabled.current = true;

      toast.success("Notification sound enabled!");
    } catch {
      soundEnabled.current = false;
      toast.error("Please try enabling sound again.");
    }
  }, []);

  const playNotificationSound = useCallback((notification) => {
    const audio = notificationAudio.current;

    if (!soundEnabled.current || !audio) return;

    const id = getId(notification);

    if (id && playedNotifications.current.has(String(id))) return;

    if (id) {
      playedNotifications.current.add(String(id));

      if (playedNotifications.current.size > 100) {
        const firstId = playedNotifications.current.values().next().value;
        playedNotifications.current.delete(firstId);
      }
    }

    audio.currentTime = 0;
    audio.play().catch(() => { });
  }, []);

  const fetchReviewedTasks = useCallback(async () => {
    const [a, r] = await Promise.allSettled([
      getMyApprovedTasks(),
      getMyRejectedTasks(),
    ]);

    if (a.status === "fulfilled") {
      setMyApprovedTasks(a.value || []);
    }

    if (r.status === "fulfilled") {
      setMyRejectedTasks(r.value || []);
    }
  }, []);

  const refreshChatUnread = useCallback(async () => {
    try {
      const data = await getUnreadCounts();
      setChatUnread({
        total: Number(data?.total) || 0,
        byUser: data?.byUser || {},
      });
    } catch {
      // silent - badge purani value hi dikhata rahega
    }
  }, []);

  const fetchRoleData = useCallback(
    async (userRole) => {
      if (!userRole) return;

      // Requests shuru hone se PEHLE time stamp — warna socket connect
      // (jo load ke doran hota hai) isi data ko dobara fetch kar deta hai.
      lastFetch.current = Date.now();

      try {
        if (userRole === "manager") {
          const res = await Promise.allSettled([
            getAllTasks(),
            getVerificationStatusAPI(),
            getMyWorkers(),
            getAvailableWorkers(),
            getManagerInvitations(),
            getMySubscription(),
            getAllPlans(),
            getNotifications(),
            getUnreadCounts(),
            getManagerReceivedInvitations(),
          ]);

          setAllTasks(ok(res[0]) || []);
          setVerificationStatus(ok(res[1]) || []);
          setMyWorkers(ok(res[2]) || []);
          setAvailableWorkers(ok(res[3]) || []);
          setManagerInvitations(ok(res[4]) || []);

          const subscriptionResult = ok(res[5]);

          if (subscriptionResult) {
            setMySubscription(subscriptionResult);
          }

          setAllPlans(ok(res[6]) || []);
          setNotifications(ok(res[7]) || []);

          const unread = ok(res[8]);
          if (unread) {
            setChatUnread({
              total: Number(unread.total) || 0,
              byUser: unread.byUser || {},
            });
          }

          setManagerReceivedInvitations(ok(res[9]) || []);

          await fetchReviewedTasks();
        }

        if (userRole === "worker") {
          const res = await Promise.allSettled([
            getMyTasks(),
            getNotifications(),
            getWorkerInvitations(),
            getUnreadCounts(),
            getWorkerSentInvitations(),
            getAvailableManagers(),
          ]);

          setMyTasks(ok(res[0]) || []);
          setNotifications(ok(res[1]) || []);
          setMyInvitations(ok(res[2]) || []);

          const unread = ok(res[3]);
          if (unread) {
            setChatUnread({
              total: Number(unread.total) || 0,
              byUser: unread.byUser || {},
            });
          }

          setMySentInvitations(ok(res[4]) || []);
          setAvailableManagers(ok(res[5]) || []);

          await fetchReviewedTasks();
        }

        if (userRole === "admin") {
          const res = await Promise.allSettled([
            getAdminInfos(),
            getAllUsers(),
            getManagerRequests(),
            getManualPayments({ limit: 1 }),
          ]);

          setAdminInfos(ok(res[0]) || []);
          setAllUsers(ok(res[1]) || []);
          setManagerRequests(pendingOnly(ok(res[2])));
          setAdminPaymentCounts(ok(res[3])?.counts || {});
        }

        lastFetch.current = Date.now();
      } catch {
        // silent
      }
    },
    [fetchReviewedTasks]
  );

  const syncUser = useCallback(
    async (partial) => {
      try {
        const fresh = partial ? null : await getCurrentUser();

        if (!partial && !fresh) return;

        setUser((prev) => {
          const next = partial ? { ...prev, ...partial } : fresh;
          return sameUser(prev, next) ? prev : next;
        });

        const newRole = (partial || fresh)?.role;

        if (newRole && newRole !== roleRef.current) {
          roleRef.current = newRole;
          await fetchRoleData(newRole);
        }
      } catch {
        // silent
      }
    },
    [fetchRoleData]
  );

  const refresh = useCallback(async (options = {}) => {
    if (!roleRef.current || busy.current) return;

    // Pehla load mukammal hone tak koi refresh nahi — duplicate calls se bachao
    if (!options.force && !initialLoadDone.current) return;

    if (!options.force && Date.now() - lastFetch.current < REFRESH_GAP) return;

    busy.current = true;
    setIsRefreshing(true);

    try {
      await Promise.all([
        fetchRoleData(roleRef.current),
        syncUser(),
      ]);
    } catch {
      // silent
    } finally {
      busy.current = false;
      setIsRefreshing(false);
    }
  }, [fetchRoleData, syncUser]);

  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  useEffect(() => {
    syncRef.current = syncUser;
  }, [syncUser]);

  const addTask = useCallback((task) => {
    if (task && getId(task)) {
      setAllTasks((old) => addIfNew(old, task));
    }
  }, []);

  const removeTask = useCallback((taskId) => {
    const drop = (old) => old.filter((t) => getId(t) !== taskId);

    setAllTasks(drop);
    setMyTasks(drop);
  }, []);

  useEffect(() => {
    let stop = false;

    (async () => {
      try {
        setIsLoading(true);

        const current = await getCurrentUser();

        if (stop) return;

        setUser(current);

        if (!current) return;

        if (current.isBanned) {
          toast.error(
            "Your account has been banned. Please contact support."
          );

          navRef.current("/banned");
          return;
        }

        await fetchRoleData(current.role);

        if (stop) return;

        // User ne is tab mein pehle dismiss kar diya tha? Phir dobara na dikhao
        const verifyDismissed =
          typeof sessionStorage !== "undefined" &&
          sessionStorage.getItem("fp_verify_dismissed") === "1";

        if (
          current.isVerified === false &&
          !verifyShown.current &&
          !verifyDismissed
        ) {
          verifyShown.current = true;
          setIsVerifyModalOpen(true);
        }

        if (
          window.location.pathname === "/auth" &&
          HOME[current.role]
        ) {
          navRef.current(HOME[current.role]);
        }
      } catch {
        // silent
      } finally {
        initialLoadDone.current = true;

        if (!stop) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      stop = true;
    };
  }, [fetchRoleData]);

  useEffect(() => {
    if (prevUserId.current && !userId) {
      busy.current = false;
      lastFetch.current = 0;
      roleRef.current = null;
      playedNotifications.current.clear();
      soundEnabled.current = false;

      // Agla user is tab mein khud modal dekh sake
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.removeItem("fp_verify_dismissed");
      }

      setAllUsers([]);
      setAllTasks([]);
      setMyTasks([]);
      setAdminInfos([]);
      setAdminPaymentCounts({});
      setNotifications([]);
      setChatUnread({ total: 0, byUser: {} });
      setVerificationStatus([]);
      setManagerRequests([]);
      setMyWorkers([]);
      setMyApprovedTasks([]);
      setMyRejectedTasks([]);
      setAvailableWorkers([]);
      setMyInvitations([]);
      setManagerInvitations([]);
      setMySubscription(null);
      setAllPlans([]);
    }

    prevUserId.current = userId || null;
  }, [userId]);

  useEffect(() => {
    if (!userId) return;

    const onFocus = () => {
      if (document.visibilityState === "visible") {
        refreshRef.current?.();
      }
    };

    document.addEventListener("visibilitychange", onFocus);
    window.addEventListener("focus", onFocus);

    const timer = setInterval(() => {
      if (
        !socket.connected &&
        document.visibilityState === "visible"
      ) {
        refreshRef.current?.();
      }
    }, POLL_MS);

    return () => {
      document.removeEventListener("visibilitychange", onFocus);
      window.removeEventListener("focus", onFocus);
      clearInterval(timer);
    };
  }, [userId]);

  useEffect(() => {
    if (!userId) return;

    const onConnect = () => {
      socket.emit("join_room", userId);

      if (Date.now() - lastFetch.current > REFRESH_GAP) {
        refreshRef.current?.();
      }
    };

    const onConnectError = () => { };

    socket.on("connect", onConnect);
    socket.on("connect_error", onConnectError);

    socket.connect();

    if (socket.connected) {
      onConnect();
    }

    return () => {
      socket.off("connect", onConnect);
      socket.off("connect_error", onConnectError);
      socket.disconnect();
    };
  }, [userId]);

  useEffect(() => {
    if (!userId) return;

    let softTimer;

    const softRefresh = () => {
      clearTimeout(softTimer);

      softTimer = setTimeout(() => {
        refreshRef.current?.();
      }, 400);
    };

    const onNewTask = (data = {}) => {
      const task = data.task || data.data;

      if (task && getId(task)) {
        setAllTasks((old) => addIfNew(old, task));
        setMyTasks((old) => addIfNew(old, task));
      }

      if (data.notification) {
        setNotifications((old) =>
          addIfNew(old, data.notification)
        );

        playNotificationSound(data.notification);
      }

      toast.success(data.message || "New task assigned!");
    };

    const onTaskCreated = (data = {}) => {
      const task = data.task || data.data;

      if (task && getId(task)) {
        setAllTasks((old) => addIfNew(old, task));
      } else {
        softRefresh();
      }
    };

    const onTaskUpdate = (data = {}) => {
      const updated = data.task || data.data || data;
      const id = getId(updated);

      if (!id) return softRefresh();

      const merge = (old) =>
        old.map((t) =>
          getId(t) === id ? { ...t, ...updated } : t
        );

      setAllTasks(merge);
      setMyTasks(merge);
    };

    const onTaskDelete = (data = {}) => {
      const id = data.taskId || data.id || getId(data.task);

      if (!id) return softRefresh();

      const drop = (old) =>
        old.filter((t) => getId(t) !== id);

      setAllTasks(drop);
      setMyTasks(drop);
    };

    const onNotification = (data = {}) => {
      const n = data.notification || data;

      if (getId(n)) {
        setNotifications((old) => addIfNew(old, n));
      }

      playNotificationSound(n);
    };

    const onUserUpdated = (data = {}) => {
      if (data.user?.isBanned) {
        setUser(data.user);
        navRef.current("/banned");
        return;
      }

      syncRef.current?.(data.user);

      // Worker ka manager badla (invite accept) to tasks/team data turant refresh karo.
      if (roleRef.current === "worker" && data.user?.managerId) {
        lastFetch.current = 0;
        refreshRef.current?.({ force: true });
      }
    };

    const debounced = (fn) => {
      let t;

      const run = () => {
        clearTimeout(t);
        t = setTimeout(fn, 500);
      };

      run.cancel = () => clearTimeout(t);

      return run;
    };

    const reloadVerifications = debounced(async () => {
      try {
        setVerificationStatus(
          (await getVerificationStatusAPI()) || []
        );
      } catch {
        // silent
      }
    });

    const reloadWorkers = debounced(async () => {
      try {
        setMyWorkers((await getMyWorkers()) || []);
      } catch {
        // silent
      }
    });

    const reloadAvailable = debounced(async () => {
      try {
        setAvailableWorkers(
          (await getAvailableWorkers()) || []
        );
      } catch {
        // silent
      }
    });

    const reloadWorkerInvites = debounced(async () => {
      try {
        const [incoming, sent] = await Promise.all([
          getWorkerInvitations(),
          getWorkerSentInvitations(),
        ]);
        setMyInvitations(incoming || []);
        setMySentInvitations(sent || []);
      } catch {
        // silent
      }
    });

    const reloadManagerInvites = debounced(async () => {
      try {
        const [sent, received] = await Promise.all([
          getManagerInvitations(),
          getManagerReceivedInvitations(),
        ]);
        setManagerInvitations(sent || []);
        setManagerReceivedInvitations(received || []);
      } catch {
        // silent
      }
    });

    // Admin ne naya plan banaya - plans + subscription data refresh
    const reloadPlans = debounced(async () => {
      try {
        setAllPlans((await getAllPlans()) || []);
      } catch {
        // silent
      }
    });

    const reloadAdminInfos = debounced(async () => {
      try {
        setAdminInfos((await getAdminInfos()) || []);
      } catch {
        // silent
      }
    });

    const reloadManagerRequests = debounced(async () => {
      try {
        setManagerRequests(pendingOnly(await getManagerRequests()));
        setAllUsers((await getAllUsers()) || []);
      } catch {
        // silent
      }
    });

    const reloadPaymentCounts = debounced(async () => {
      try {
        const payments = await getManualPayments({ limit: 1 });

        if (payments?.counts) {
          setAdminPaymentCounts(payments.counts);
        }
      } catch {
        // silent
      }
    });

    const reloadChatUnread = debounced(() => {
      refreshChatUnread();
    });

    const handleSubscriptionUpdate = (data) => {
      if (!data) return;

      // Worker ke liye ye uske manager ki subscription hai — usi se team chat
      // ka lock/unlock decide hota hai.
      if (roleRef.current === "worker") {
        setUser((prev) => {
          if (!prev?.managerId) return prev;

          const manager =
            typeof prev.managerId === "object"
              ? prev.managerId
              : { _id: prev.managerId };

          return {
            ...prev,
            managerId: {
              ...manager,
              subscription: data,
            },
          };
        });
        return;
      }

      setMySubscription(data);
    };

    const reloadReviewedTasks = debounced(async () => {
      await fetchReviewedTasks();
    });

    const updates = [
      "task_updated",
      "task_status_updated",
      "task_updated_by_worker",
    ];

    const deletes = [
      "task_deleted",
      "task_removed",
    ];

    socket.on("new_task_assigned", onNewTask);
    socket.on("new_notification", onNotification);
    socket.on("user_updated", onUserUpdated);
    socket.on("task_created", onTaskCreated);
    socket.on("reviewed_tasks_updated", reloadReviewedTasks);

    updates.forEach((e) => socket.on(e, onTaskUpdate));
    deletes.forEach((e) => socket.on(e, onTaskDelete));

    if (role === "manager") {
      socket.on("verification_updated", reloadVerifications);
      socket.on("my_workers_updated", reloadWorkers);
      socket.on("available_workers_updated", reloadAvailable);
      socket.on("manager_invites_updated", reloadManagerInvites);
      socket.on("invite_received", reloadManagerInvites);
      socket.on("invite_updated", reloadManagerInvites);
      socket.on("subscription", handleSubscriptionUpdate);
      socket.on("plans_updated", reloadPlans);
    }

    if (role === "worker") {
      socket.on("invite_received", reloadWorkerInvites);
      socket.on("invite_updated", reloadWorkerInvites);
      socket.on("subscription", handleSubscriptionUpdate);
    }

    if (role === "manager" || role === "worker") {
      socket.on("chat:message", reloadChatUnread);
      socket.on("chat:message_deleted", reloadChatUnread);
      socket.on("chat:read", reloadChatUnread);
    }

    if (role === "admin") {
      socket.on("admin_info_updated", reloadAdminInfos);
      socket.on("manager_requests_updated", reloadManagerRequests);
      socket.on("manual_payments_updated", reloadPaymentCounts);
    }

    return () => {
      clearTimeout(softTimer);

      reloadVerifications.cancel();
      reloadWorkers.cancel();
      reloadAvailable.cancel();
      reloadWorkerInvites.cancel();
      reloadManagerInvites.cancel();
      reloadAdminInfos.cancel();
      reloadManagerRequests.cancel();
      reloadPaymentCounts.cancel();
      reloadReviewedTasks.cancel();
      reloadPlans.cancel();
      reloadChatUnread.cancel();

      socket.off("new_task_assigned", onNewTask);
      socket.off("new_notification", onNotification);
      socket.off("user_updated", onUserUpdated);
      socket.off("task_created", onTaskCreated);

      updates.forEach((e) => socket.off(e, onTaskUpdate));
      deletes.forEach((e) => socket.off(e, onTaskDelete));

      socket.off("verification_updated", reloadVerifications);
      socket.off("my_workers_updated", reloadWorkers);
      socket.off("available_workers_updated", reloadAvailable);
      socket.off("manager_invites_updated", reloadManagerInvites);
      socket.off("invite_updated", reloadManagerInvites);
      socket.off("invite_updated", reloadWorkerInvites);
      socket.off("invite_received", reloadManagerInvites);
      socket.off("invite_received", reloadWorkerInvites);
      socket.off("admin_info_updated", reloadAdminInfos);
      socket.off("manager_requests_updated", reloadManagerRequests);
      socket.off("manual_payments_updated", reloadPaymentCounts);
      socket.off("chat:message", reloadChatUnread);
      socket.off("chat:message_deleted", reloadChatUnread);
      socket.off("chat:read", reloadChatUnread);
      socket.off("subscription", handleSubscriptionUpdate);
      socket.off("plans_updated", reloadPlans);
      socket.off("reviewed_tasks_updated", reloadReviewedTasks);
    };
  }, [userId, role, playNotificationSound, fetchReviewedTasks, refreshChatUnread]);

  // Verification modal band karna — is tab ke liye yaad rakho
  const dismissVerifyModal = useCallback(() => {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem("fp_verify_dismissed", "1");
    }
    setIsVerifyModalOpen(false);
  }, []);

  const goToProfileForVerification = useCallback(() => {
    dismissVerifyModal();

    // Sirf in roles ke paas profile page hai
    const profileRoles = ["admin", "manager", "worker"];

    if (!userId || !profileRoles.includes(role)) return;

    navRef.current(`/${role}/me/${userId}`);
  }, [dismissVerifyModal, role, userId]);

  return (
    <>
      <context.Provider
        value={{
          isCreateTaskModalOpen,
          setIsCreateTaskModalOpen,

          paymentModalOpen,
          setPaymentModalOpen,

          user,
          setUser,

          allUsers,
          setAllUsers,

          allTasks,
          setAllTasks,

          myTasks,
          setMyTasks,

          notifications,
          setNotifications,

          chatUnread,
          refreshChatUnread,

          verificationStatus,
          setVerificationStatus,

          // Sirf app boot ke liye — har action apna local loader rakhta hai.
          isLoading,

          isRefreshing,
          setIsRefreshing,

          adminInfos,
          setAdminInfos,

          adminPaymentCounts,
          setAdminPaymentCounts,

          managerRequests,
          setManagerRequests,

          myWorkers,
          setMyWorkers,

          myApprovedTasks,
          setMyApprovedTasks,

          myRejectedTasks,
          setMyRejectedTasks,

          availableWorkers,
          setAvailableWorkers,

          myInvitations,
          setMyInvitations,

          mySentInvitations,
          setMySentInvitations,

          availableManagers,
          setAvailableManagers,

          managerInvitations,
          setManagerInvitations,

          managerReceivedInvitations,
          setManagerReceivedInvitations,

          mySubscription,
          setMySubscription,

          allPlans,
          setAllPlans,

          refresh,
          syncUser,
          addTask,
          removeTask,
          fetchRoleData,
          fetchReviewedTasks,

          enableNotificationSound,
        }}
      >
        {children}
      </context.Provider>

      <Modal
        isOpen={isVerifyModalOpen && user?.isVerified !== true}
        onClose={dismissVerifyModal}
        title="Verify your email"
        subtitle="Confirm your email to unlock all features."
        maxWidth="max-w-lg"
      >
        <div className="flex flex-col items-center text-center">
          <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-500/20 bg-blue-600/10 sm:mb-4 sm:h-14 sm:w-14">
            <MailWarning className="h-6 w-6 text-blue-600 sm:h-7 sm:w-7" />
          </div>

          <h2 className="text-base font-semibold text-slate-900 sm:text-lg">
            Email verification required
          </h2>

          <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-slate-500 sm:text-sm">
            Please verify your email address to unlock all features of your
            account. Go to your profile to verify.
          </p>

          <div className="mt-4 w-full rounded-xl border border-slate-200 bg-[var(--color-white)] px-3.5 py-3 text-left sm:mt-5 sm:px-4">
            <p className="text-xs font-medium text-slate-400">
              Can&apos;t find the email?
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Check spam/junk, or resend the code from your profile.
            </p>
          </div>

          <div className="mt-5 flex w-full flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={dismissVerifyModal}
              className="h-11 w-full shrink-0 rounded-xl border border-slate-300 bg-slate-100 text-sm font-medium text-slate-600 transition hover:bg-slate-200 sm:flex-1"
            >
              Later
            </button>

            <button
              type="button"
              onClick={goToProfileForVerification}
              className="h-11 w-full shrink-0 rounded-xl bg-blue-600 text-sm font-medium text-white transition hover:bg-blue-700 sm:flex-1"
            >
              Verify now
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default ContextProvider;