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
  onCloseRef.current = onClose;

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
    <div className="fixed inset-0 z-[9999] flex items-end justify-center p-0 sm:items-center sm:p-6">
      {/* BACKDROP */}
      <div
        className="px-modal-backdrop fixed inset-0 bg-[var(--pv-dashboard-backdrop)]/40 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* MODAL PANEL */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? "px-modal-title" : undefined}
        className={`px-modal-panel relative flex max-h-[92dvh] w-full ${maxWidth} flex-col overflow-hidden rounded-t-2xl bg-card shadow-[0_24px_60px_-18px_var(--pv-shadow-deep)] ring-1 ring-line sm:max-h-[88dvh] sm:rounded-2xl`}
      >
        {/* HEADER */}
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-linesoft bg-card px-5 py-4 sm:px-6 sm:py-5">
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
                  className="truncate font-display text-[16px] font-semibold tracking-tight text-ink sm:text-[17px]"
                >
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink3 sm:text-[13px]">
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
              onClick={onClose}
              aria-label="Close modal"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-ink3 transition-colors hover:bg-card2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 active:scale-95"
            >
              <X size={18} strokeWidth={2} />
            </button>
          </div>
        </header>

        {/* SCROLLABLE BODY */}
        <div className="px-scrollbar min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
          {children}
        </div>

        {/* OPTIONAL STICKY FOOTER */}
        {footer && (
          <footer className="flex shrink-0 items-center justify-end gap-2.5 border-t border-linesoft bg-card2/70 px-5 py-3.5 sm:px-6">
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
        .px-modal-backdrop {
          animation: pxBackdropIn 0.18s ease-out both;
        }
        .px-modal-panel {
          animation: pxPanelIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .px-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: var(--pv-dashboard-scrollbar) transparent;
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