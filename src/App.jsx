import Routing from "./router/Routing";
import { Toaster } from "react-hot-toast";
import { useContext } from "react";
import { context } from "./context/context.jsx";
import LoadingState from "./ui/LoadingState.jsx";
import useOnlineStatus from "./hooks/useOnlineStatus.jsx";
import OfflinePage from "./ui/OfflinePage.jsx";

import "leaflet/dist/leaflet.css";

function App() {
  const { isLoading, isRefreshing } = useContext(context);
  const isOnline = useOnlineStatus();

  const handleRetry = () => {
    if (navigator.onLine) {
      window.location.reload();
    }
  };

  return (
    <div>
      <Toaster
        position="top-center"
        reverseOrder={false}
        gutter={8}
        containerStyle={{ top: 20 }}
        toastOptions={{
          duration: 3000,
          style: {
            background: "var(--color-card)",
            color: "var(--color-ink)",
            border: "1px solid var(--color-line)",
            borderRadius: "12px",
            padding: "10px 14px",
            fontSize: "13px",
            fontWeight: "500",
            boxShadow: "0 10px 30px var(--pv-shadow-toast)",
          },
          success: {
            iconTheme: {
              primary: "var(--color-sage)",
              secondary: "var(--color-card)",
            },
          },
          error: {
            duration: 4000,
            iconTheme: {
              primary: "var(--color-rose)",
              secondary: "var(--color-card)",
            },
          },
        }}
      />

      {/* Soft refresh — page rehni chahiye */}
      {isOnline && isRefreshing && !isLoading && (
        <div className="fixed left-0 right-0 top-0 z-[9998] h-0.5 overflow-hidden bg-[var(--color-accentsoft)]">
          <div className="h-full w-1/3 animate-pulse bg-[var(--color-accent)]" />
        </div>
      )}

      {!isOnline ? (
        <OfflinePage onRetry={handleRetry} />
      ) : isLoading ? (
        <LoadingState />
      ) : (
        <Routing />
      )}
    </div>
  );
}

export default App;
