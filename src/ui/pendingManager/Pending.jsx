import { useContext } from "react";
import { context } from "../../context/context.jsx";
import useAuth from "../../hooks/useAuth.jsx";
import { LogOut, ShieldCheck, Clock3, Info } from "lucide-react";
import usePageMeta from "../../hooks/usePageMeta.jsx";
import WarningBanner from "../WarningBanner.jsx";

function Pending() {
  const { user } = useContext(context);
  const { logout } = useAuth();

  usePageMeta({
    title: "Approval Pending | Proovix",
    description: "This Proovix manager account is waiting for administrator approval.",
    canonical: "/",
    noIndex: true,
  });

  const isPending = user?.role === "pending_manager";

  const onLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <div
      role="status"
      className="fixed inset-0 z-[2000] flex min-h-screen w-full flex-col overflow-y-auto bg-[var(--pv-marketing-page)] text-slate-900"
    >
      <WarningBanner />

      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-10">
      {/* soft background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/[0.07] blur-[100px]"
      />

      <div className="relative z-10 w-full max-w-md text-center">
        {/* Icon */}
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-500/25 bg-blue-600/10">
          <ShieldCheck className="h-8 w-8 text-blue-600" strokeWidth={1.8} />
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Approval pending
        </h1>

        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-slate-500">
          Your manager request is with the admin team. You will get access to
          the manager dashboard after it is approved.
        </p>

        {user?.name && (
          <p className="mt-2 text-xs text-slate-500">
            Signed in as{" "}
            <span className="font-medium text-slate-400">{user.name}</span>
          </p>
        )}

        {/* Badge */}
        <div className="mt-6 flex justify-center">
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium ${
              isPending
                ? "border-amber-400/25 bg-amber-500/10 text-amber-700"
                : "border-emerald-400/25 bg-emerald-500/10 text-emerald-700"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isPending ? "animate-pulse bg-amber-500" : "bg-emerald-500"
              }`}
            />
            <Clock3 className="h-3.5 w-3.5" />
            {isPending ? "Waiting for approval" : "Approved"}
          </span>
        </div>

        {/* Info box */}
        <div className="mt-8 rounded-2xl border border-slate-200 bg-[var(--color-white)] p-4 text-left">
          <div className="flex gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600/10">
              <Info className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-800">
                What happens next?
              </p>
              <p className="mt-1 text-sm leading-relaxed text-slate-500">
                An admin will review your request. After approval, sign in again
                to open your manager workspace.
              </p>
            </div>
          </div>
        </div>

        {/* Logout */}
        <button
          type="button"
          onClick={onLogout}
          className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-100 text-sm font-medium text-slate-800 transition hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-700"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>

        <p className="mt-5 text-xs text-slate-500">
          Thank you for your patience.
        </p>
      </div>
      </div>
    </div>
  );
}

export default Pending;