import React from "react";
import logo from "/favicon.png";

function LoadingState({
  message = "Loading FieldProof",
  subtext = "Preparing your workspace",
  fullScreen = true, // false: sirf page ke hisse mein dikhe (sidebar/header na dhake)
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`flex w-full flex-col items-center justify-center text-center text-slate-100 ${
        fullScreen
          ? "fixed inset-0 z-[9999] min-h-screen bg-[#070a12]"
          : "min-h-[60vh]" 
      }`}
    >
      {/* Local keyframes for the indeterminate progress bar */}
      <style>{`
        @keyframes fp-slide {
          0%   { transform: translateX(-100%); }
          100% { transform: translateX(350%); }
        }
        @media (prefers-reduced-motion: reduce) {
          .fp-bar { animation: none !important; width: 100% !important; }
        }
      `}</style>

      {/* Soft background glow (full screen only) */}
      {fullScreen && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-72 w-72 rounded-full bg-sky-500/10 blur-3xl"
        />
      )}

      <div className="relative flex h-[96px] w-[96px] items-center justify-center">
        {/* Static track */}
        <div className="absolute inset-0 rounded-full border-4 border-slate-800" />

        {/* Spinning arc (only the ring rotates, not the logo) */}
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-sky-500 border-r-sky-500/40 motion-reduce:animate-none" />

        {/* Logo stays upright, gentle pulse */}
        <div className="h-[64px] w-[64px] animate-pulse overflow-hidden rounded-full bg-slate-900 shadow-lg shadow-sky-500/20 ring-1 ring-slate-700 motion-reduce:animate-none">
          <img
            src={logo}
            alt=""
            draggable={false}
            className="h-full w-full rounded-full select-none object-contain p-2"
          />
        </div>
      </div>

      <p className="mt-6 text-base font-semibold tracking-wide text-white">
        {message}
      </p>
      <p className="mt-1 text-sm text-slate-400">{subtext}</p>

      {/* Indeterminate progress bar */}
      <div className="mt-5 h-1 w-40 overflow-hidden rounded-full bg-slate-800">
        <div
          className="fp-bar h-full w-1/3 rounded-full bg-gradient-to-r from-sky-500 to-cyan-300"
          style={{ animation: "fp-slide 1.4s ease-in-out infinite" }}
        />
      </div>

      <span className="sr-only">{message}. {subtext}</span>
    </div>
  );
}

export default LoadingState;
