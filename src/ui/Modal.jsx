import { useEffect, useRef } from "react";
import { X } from "lucide-react";

const Modal = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon: Icon,
  footer,
  children,
  maxWidth = "max-w-2xl",
}) => {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onCloseRef.current?.();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-end justify-center sm:items-center sm:p-6">
      {/* BACKDROP */}
      <div
        className="px-modal-backdrop fixed inset-0 bg-[var(--pv-dashboard-backdrop)]/45 backdrop-blur-[2px]"
        onClick={() => onCloseRef.current?.()}
        aria-hidden="true"
      />

      {/* MODAL PANEL */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? "px-modal-title" : undefined}
        className={`px-modal-panel relative flex w-full ${maxWidth} flex-col overflow-hidden rounded-t-[22px] bg-card shadow-[0_24px_60px_-18px_var(--pv-shadow-deep)] ring-1 ring-line sm:rounded-2xl`}
      >
        {/* Mobile bottom-sheet handle */}
        <div
          aria-hidden="true"
          className="flex shrink-0 justify-center pb-1.5 pt-2.5 sm:hidden"
        >
          <span className="h-1 w-10 rounded-full bg-line" />
        </div>

        {/* HEADER */}
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-linesoft bg-card px-4 pb-3.5 pt-1 sm:items-start sm:gap-4 sm:px-6 sm:py-5">
          <div className="flex min-w-0 items-start gap-3.5">
            {Icon && (
              <div className="mt-0.5 hidden h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-accentsoft text-[var(--pv-dashboard-accent-icon)] ring-1 ring-line sm:flex">
                <Icon size={18} strokeWidth={2} />
              </div>
            )}

            <div className="min-w-0">
              {title && (
                <h2
                  id="px-modal-title"
                  className="break-words font-display text-[15.5px] font-semibold leading-snug tracking-tight text-ink sm:truncate sm:text-[17px]"
                >
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-ink3 sm:text-[13px]">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <kbd className="hidden rounded border border-line bg-card2 px-1.5 py-0.5 font-sans text-[10px] font-medium text-ink3 sm:inline-block">
              ESC
            </kbd>
            <button
              type="button"
              onClick={() => onCloseRef.current?.()}
              aria-label="Close modal"
              className="-mr-1.5 -mt-1 flex h-10 w-10 items-center justify-center rounded-xl text-ink3 transition-colors hover:bg-card2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 active:scale-95 sm:m-0 sm:h-8 sm:w-8 sm:rounded-lg"
            >
              <X size={19} strokeWidth={2} />
            </button>
          </div>
        </header>

        {/* SCROLLABLE BODY */}
        <div className="px-scrollbar min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:py-6">
          {children}
        </div>

        {/* OPTIONAL STICKY FOOTER */}
        {footer && (
          <footer className="flex shrink-0 flex-col-reverse items-stretch gap-2 border-t border-linesoft bg-card2/70 px-4 pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-3 sm:flex-row sm:items-center sm:justify-end sm:gap-2.5 sm:px-6 sm:py-3.5">
            {footer}
          </footer>
        )}
      </div>

      <style>{`
        @keyframes pxBackdropIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes pxPanelIn {
          from {
            opacity: 0;
            transform: translateY(10px) scale(0.985);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes pxSheetIn {
          from {
            opacity: 0;
            transform: translateY(32px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .px-modal-backdrop {
          animation: pxBackdropIn 0.18s ease-out both;
        }
        .px-modal-panel {
          max-height: calc(100vh - 0.75rem);
          max-height: calc(100dvh - 0.75rem);
          animation: pxSheetIn 0.26s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        @media (min-width: 640px) {
          .px-modal-panel {
            max-height: 88vh;
            max-height: 88dvh;
            animation-name: pxPanelIn;
            animation-duration: 0.22s;
          }
        }
        .px-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: var(--pv-dashboard-scrollbar) transparent;
          -webkit-overflow-scrolling: touch;
        }
        .px-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .px-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .px-scrollbar::-webkit-scrollbar-thumb {
          background: var(--pv-dashboard-scrollbar);
          border-radius: 9999px;
        }
        .px-scrollbar::-webkit-scrollbar-thumb:hover {
          background: var(--pv-dashboard-scrollbar-hover);
        }
        @media (prefers-reduced-motion: reduce) {
          .px-modal-backdrop,
          .px-modal-panel {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
};

export default Modal;
