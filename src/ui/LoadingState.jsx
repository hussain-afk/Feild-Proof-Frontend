import logo from "/favicon.png";

function LoadingState({
  message = "Loading Proovix",
  subtext = "Preparing your workspace...",
  fullScreen = true,
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`relative flex w-full flex-col items-center justify-center overflow-hidden px-4 text-center select-none ${
        fullScreen
          ? "fixed inset-0 z-[9999] min-h-screen bg-[#f8fafc]"
          : "min-h-[60vh] rounded-2xl bg-transparent"
      }`}
    >
      <style>{`
        @keyframes px-spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes px-breathe {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(0.96); opacity: 0.88; }
        }
        .px-ring {
          animation: px-spin 1.1s cubic-bezier(0.55, 0.15, 0.45, 0.85) infinite;
        }
        .px-logo {
          animation: px-breathe 2.4s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .px-ring, .px-logo { animation: none !important; }
        }
      `}</style>

      {/* Subtle ambient backdrop glow (fullScreen only) */}
      {fullScreen && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(14,165,233,0.07)_0%,transparent_65%)]"
        />
      )}

      {/* Loader Core */}
      <div className="relative flex h-20 w-20 items-center justify-center">
        {/* Outer subtle halo */}
        <div className="absolute -inset-2 rounded-full bg-sky-500/5 blur-md" />

        {/* Base Track */}
        <div className="absolute inset-0 rounded-full border-[3px] border-slate-200/80" />

        {/* Smooth Gradient-Feel Spinning Arc */}
        <div className="px-ring absolute inset-0 rounded-full border-[3px] border-transparent border-t-blue-600 border-r-sky-400/50" />

        {/* Crisp White Inner Logo Container */}
        <div className="px-logo relative flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-[0_4px_20px_-2px_rgba(15,23,42,0.08)] ring-1 ring-slate-900/5">
          <img
            src={logo}
            alt=""
            draggable={false}
            className="h-8 w-8 object-contain"
          />
        </div>
      </div>

      {/* Typography */}
      <div className="mt-6 flex flex-col items-center">
        <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
          {message}
        </h2>
        {subtext && (
          <p className="mt-1 text-xs font-normal tracking-wide text-slate-500">
            {subtext}
          </p>
        )}
      </div>

      <span className="sr-only">
        {message}. {subtext}
      </span>
    </div>
  );
}

export default LoadingState;