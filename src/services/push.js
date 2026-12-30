import {
  getPushPublicKey,
  subscribePush,
  unsubscribePush,
} from "../api/push.api.js";

const SW_TIMEOUT_MS = 15000;

// Kisi bhi promise ko timeout ke saath chalata hai taake UI hamesha load par atki na rahe.
const withTimeout = (promise, ms, message) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms)),
  ]);

// Browser me push support hai ya nahi.
export const pushSupported = () =>
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

// VAPID public key (base64) ko Uint8Array me convert karta hai.
const urlBase64ToUint8Array = (base64String) => {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
};

// Ready service worker ka wait karta hai (timeout ke saath).
// Dev server par SW register nahi hota, is liye pehle check karte hain.
async function getReadyRegistration() {
  const existing = await navigator.serviceWorker.getRegistration();

  if (!existing) {
    throw new Error(
      "Alerts need the app's service worker. Please use the deployed site, or run 'npm run build && npm run preview' locally."
    );
  }

  try {
    return await withTimeout(
      navigator.serviceWorker.ready,
      SW_TIMEOUT_MS,
      "Service worker is not ready yet. Reload the page and try again."
    );
  } catch (error) {
    // Agar registration active hai to usi se kaam chala lo.
    if (existing.active) return existing;
    throw error;
  }
}

export async function getCurrentPushSubscription() {
  if (!pushSupported()) return null;

  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return null;

  return registration.pushManager.getSubscription();
}

// App khulte hi: agar permission already granted hai to subscription backend se attach kar do.
export async function syncPushSubscription() {
  if (!pushSupported() || Notification.permission !== "granted") return false;

  const existing = await navigator.serviceWorker.getRegistration();
  if (!existing) return false;

  const registration = await withTimeout(
    navigator.serviceWorker.ready,
    SW_TIMEOUT_MS,
    "Service worker is not ready yet."
  );
  const subscription = await registration.pushManager.getSubscription();

  if (!subscription) return false;

  await subscribePush(subscription.toJSON());
  return true;
}

// User ke click par call hota hai (permission prompt ke liye user gesture zaroori hai).
export async function enablePushNotifications() {
  if (!pushSupported()) {
    throw new Error("Push notifications are not supported on this device.");
  }

  // Pehle SW check karo, taake permission maangne ke baad hang na ho.
  const registration = await getReadyRegistration();

  const permission = await Notification.requestPermission();

  if (permission !== "granted") {
    throw new Error(
      permission === "denied"
        ? "Notifications are blocked in browser settings."
        : "Notification permission was not granted."
    );
  }

  let subscription = await registration.pushManager.getSubscription();

  const publicKey = await getPushPublicKey();
  if (!publicKey) {
    throw new Error("Push notifications are not configured.");
  }

  if (!subscription) {
    subscription = await withTimeout(
      registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      }),
      20000,
      "Push service did not respond. Please try again."
    );
  }

  await subscribePush(subscription.toJSON());
  return subscription;
}

// Logout par server se subscription hata do (shared device par purani notifications na aayein).
export async function detachPushSubscription() {
  if (!pushSupported()) return;

  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return;

  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return;

  await unsubscribePush(subscription.endpoint);
}
