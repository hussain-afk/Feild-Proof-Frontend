import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { context } from "../context/context.jsx";
import { getMaintenanceStatus } from "../api/maintenance.api.js";
import { socket } from "../services/socket.js";
import MaintenancePage from "../ui/MaintenancePage.jsx";

const MIN_GAP = 30 * 1000;
const POLL_TICK = 60 * 1000; 
const FALLBACK_EVERY = 5 * 60 * 1000;
const RATE_LIMIT_COOLDOWN = 60 * 1000; 

let inFlight = null;
let lastCheckAt = 0;
let blockedUntil = 0;
let lastStatus = { active: false };

const fetchStatus = (force = false) => {
  if (inFlight) return inFlight;

  const now = Date.now();
  if (now < blockedUntil) return Promise.resolve(null);
  if (!force && now - lastCheckAt < MIN_GAP) return Promise.resolve(null);

  lastCheckAt = now;

  inFlight = getMaintenanceStatus()
    .then((data) => {
      if (data) lastStatus = data;
      return data;
    })
    .catch((error) => {
      const code = error?.response?.status ?? error?.status;
      if (code === 429) blockedUntil = Date.now() + RATE_LIMIT_COOLDOWN;
      console.error("Maintenance status check failed:", error);
      return null;
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
};

function MaintenanceGate({ children }) {
  const { user } = useContext(context);
  const { pathname } = useLocation();

  const [status, setStatus] = useState(lastStatus);
  const statusRef = useRef(status);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const check = useCallback(async (force = false) => {
    const data = await fetchStatus(force);
    if (data) setStatus(data);
  }, []);

  useEffect(() => {
    const initialCheck = setTimeout(() => {
      void check();
    }, 0);

    const timer = setInterval(() => {
      if (document.visibilityState !== "visible") return;

      const active = statusRef.current.active;
      if (socket.connected && !active) return;
      if (!socket.connected && !active && Date.now() - lastCheckAt < FALLBACK_EVERY) {
        return;
      }

      void check();
    }, POLL_TICK);

    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", onVisible);

    const handleMaintenanceUpdate = (data) => {
      if (data) {
        lastStatus = data;
        setStatus(data);
      }
    };

    const handleConnect = () => {
      void check();
    };

    socket.on("maintenance:updated", handleMaintenanceUpdate);
    socket.on("connect", handleConnect);

    return () => {
      clearTimeout(initialCheck);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);

      socket.off("maintenance:updated", handleMaintenanceUpdate);
      socket.off("connect", handleConnect);
    };
  }, [check]);

  const isAdmin = user?.role === "admin";
  const isAuthRoute = pathname.startsWith("/auth");

  if (status.active && !isAdmin && !isAuthRoute) {
    return <MaintenancePage status={status} onCheck={() => check(true)} />;
  }

  return children;
}

export default MaintenanceGate;