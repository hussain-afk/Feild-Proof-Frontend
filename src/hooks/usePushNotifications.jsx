import { useCallback, useEffect, useState } from "react";
import {
  enablePushNotifications,
  getCurrentPushSubscription,
  pushSupported,
  syncPushSubscription,
} from "../services/push.js";

export default function usePushNotifications() {
  const supported = pushSupported();

  const [permission, setPermission] = useState(() =>
    supported ? Notification.permission : "unsupported"
  );
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!pushSupported()) return;

    setPermission(Notification.permission);

    const subscription = await getCurrentPushSubscription().catch(() => null);
    setSubscribed(Boolean(subscription));
  }, []);

  useEffect(() => {
    if (!pushSupported()) return;

    let cancelled = false;

    (async () => {
      try {
        if (Notification.permission === "granted") {
          await syncPushSubscription();
        }
      } catch {
        // silent — agli baar click/login par retry hoga
      } finally {
        if (!cancelled) await refresh();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [refresh]);

  const enable = useCallback(async () => {
    if (busy) return { ok: false };

    setBusy(true);

    try {
      await enablePushNotifications();
      await refresh();
      return { ok: true };
    } catch (error) {
      await refresh();

      let message = error?.message || "Could not enable notifications.";

      if (error?.code === "ECONNABORTED") {
        message = "Server is taking too long to respond. Please try again.";
      } else if (error?.isAxiosError && !error?.response) {
        message = "Could not reach the server. Please check your connection.";
      } else if (error?.response?.data?.message) {
        message = error.response.data.message;
      }

      return { ok: false, message };
    } finally {
      setBusy(false);
    }
  }, [busy, refresh]);

  return { supported, permission, subscribed, busy, enable, refresh };
}
