import { useEffect, useMemo, useRef, useState } from "react";
import { socket } from "../services/socket.js";

/**
 * Worker side live tracking.
 *
 * - Jab worker ka `myProgress === "checked_in"` ho, tab hi GPS bhejta hai.
 * - Har 10 second par update.
 * - Multiple active tasks ho to har task ke liye alag emit (server 3s
 *   throttle per socket rakhta hai, is liye stagger kiya gaya hai).
 * - Tab hidden ho to pause, wapas visible par foran bhejta hai.
 * - Check-out / task complete hote hi sharing khud band ho jati hai.
 */

const SEND_INTERVAL_MS = 10000; // 10 seconds
const MIN_GAP_MS = 8500; // watchPosition ke extra fixes ignore karne ke liye
const TASK_STAGGER_MS = 3100; // server-side throttle se bachne ke liye
const MAX_ACCURACY = 10000;

export default function useLiveLocationSharing(tasks) {
  const activeTaskIds = useMemo(() => {
    if (!Array.isArray(tasks)) return [];

    const ids = tasks
      .filter((task) => task?.myProgress === "checked_in" && task?._id)
      .map((task) => String(task._id));

    return [...new Set(ids)];
  }, [tasks]);

  const taskKey = activeTaskIds.join("|");

  const [sharing, setSharing] = useState(false);

  const latestPositionRef = useRef(null);
  const lastSentRef = useRef(0);
  const timersRef = useRef([]);

  useEffect(() => {
    const ids = taskKey ? taskKey.split("|") : [];

    const clearTimers = () => {
      timersRef.current.forEach((timer) => window.clearTimeout(timer));
      timersRef.current = [];
    };

    if (ids.length === 0) {
      // Cleanup pehle hi setSharing(false) chala chuka hota hai; yahan dobara
      // setState sirf extra render karta, is liye sirf refs reset karte hain.
      latestPositionRef.current = null;
      lastSentRef.current = 0;
      return undefined;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.geolocation
    ) {
      // Geolocation support nahi hai to sharing already false rehti hai
      // (initial state / pichla cleanup). Dobara setState ki zaroorat nahi.
      return undefined;
    }

    let cancelled = false;

    lastSentRef.current = 0;
    clearTimers();

    const send = () => {
      if (cancelled) return;
      if (typeof document !== "undefined" && document.hidden) return;

      const position = latestPositionRef.current;
      if (!position) return;

      const now = Date.now();
      if (now - lastSentRef.current < MIN_GAP_MS) return;
      lastSentRef.current = now;

      const { latitude, longitude, accuracy } = position.coords || {};

      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        return;
      }

      const cleanAccuracy = Math.min(
        Math.max(Number(accuracy) || 0, 0),
        MAX_ACCURACY
      );

      if (!socket.connected) socket.connect();

      clearTimers();

      ids.forEach((taskId, index) => {
        const timer = window.setTimeout(() => {
          if (cancelled || !socket.connected) return;

          socket.emit("live:location", {
            taskId,
            latitude,
            longitude,
            accuracy: cleanAccuracy,
          });
        }, index * TASK_STAGGER_MS);

        timersRef.current.push(timer);
      });
    };

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        latestPositionRef.current = position;
        setSharing(true);
        send();
      },
      () => {
        setSharing(false);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 20000,
      }
    );

    const interval = window.setInterval(send, SEND_INTERVAL_MS);

    const onVisibilityChange = () => {
      if (typeof document !== "undefined" && !document.hidden) {
        send();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelled = true;
      clearTimers();
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      navigator.geolocation.clearWatch(watchId);
      latestPositionRef.current = null;
      lastSentRef.current = 0;
      setSharing(false);
    };
  }, [taskKey]);

  return { sharing, activeTaskIds };
}