import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

// Slim in-flow strip — sirf network disconnect par dikhta hai.
// Koi page replace nahi karta; content banner ke neeche normal rehta hai.
function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex w-full items-center justify-center gap-2 border-b border-[var(--pv-dashboard-amber-border)] bg-amberbg px-4 py-1.5 text-xs font-medium text-[var(--pv-dashboard-amber-text)]"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
      <span>You are offline</span>
    </div>
  );
}

export default OfflineBanner;
