import { registerSW } from "virtual:pwa-register";

// Service worker registration + update handling.
//
// Problem yeh tha ke purana SW cached index.html serve karta rehta tha, is
// liye normal reload par purana UI aata tha. Ab:
// - navigation requests network-first hain (vite.config.js)
// - naya SW milte hi update check hota hai
// - naya SW control lete hi page ek dafa reload hota hai
export const initPWA = () => {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return;
  }

  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    // Pehli install par reload ki zaroorat nahi. Sirf update par reload.
    if (!hadController || reloading) return;

    reloading = true;
    window.location.reload();
  });

  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;

      // Har ghante update check.
      setInterval(() => registration.update(), 60 * 60 * 1000);

      // Tab wapas visible hone par bhi check.
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          registration.update();
        }
      });
    },
  });
};
