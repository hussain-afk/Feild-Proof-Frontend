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
            background: "#f9fafb",
            color: "#2e3b49",
            border: "1px solid #dde3ea",
            borderRadius: "12px",
            padding: "10px 14px",
            fontSize: "13px",
            fontWeight: "500",
            boxShadow: "0 10px 30px rgba(47, 60, 74, 0.12)",
          },
          success: {
            iconTheme: {
              primary: "#5e9a88",
              secondary: "#f9fafb",
            },
          },
          error: {
            duration: 4000,
            iconTheme: {
              primary: "#b96f6c",
              secondary: "#f9fafb",
            },
          },
        }}
      />

      {/* Soft refresh — page rehni chahiye */}
      {isOnline && isRefreshing && !isLoading && (
        <div className="fixed left-0 right-0 top-0 z-[9998] h-0.5 overflow-hidden bg-[#e2ebf4]">
          <div className="h-full w-1/3 animate-pulse bg-[#4d7aa8]" />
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
