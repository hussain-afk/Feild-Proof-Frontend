import { useState, useContext } from "react";
import useAuth from "../hooks/useAuth";
import { context } from "../context/context.jsx";
import ProovixLogo from "./ProovixLogo.jsx";
import WarningBanner from "./WarningBanner.jsx";

import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  Camera,
  Receipt,
  CheckCircle2,
  AlertCircle,
  LogIn,
  UserPlus,
  UserCog,
  ArrowRight,
  Info,
  ShieldCheck,
} from "lucide-react";

import LoadingState from "../ui/LoadingState.jsx";
import usePageMeta from "../hooks/usePageMeta.jsx";

/* -------------------------------------------------- */
/* Settings                                           */
/* -------------------------------------------------- */

const MANAGER_REQUEST_ROLE = "pending_manager";

const FIELDS = {
  name: {
    label: "Full name",
    icon: User,
    type: "text",
    placeholder: "Your full name",
    autoComplete: "name",
  },
  email: {
    label: "Email address",
    icon: Mail,
    type: "email",
    placeholder: "name@company.com",
    autoComplete: "email",
  },
  password: {
    label: "Password",
    icon: Lock,
    type: "password",
    placeholder: "Enter your password",
  },
};

const MODES = {
  login: {
    tab: "Sign in",
    icon: LogIn,
    title: "Welcome back",
    text: "Sign in to continue to your workspace.",
    button: "Sign in",
    fields: ["email", "password"],
    successText: "",
  },
  signup: {
    tab: "Register",
    icon: UserPlus,
    title: "Create your account",
    text: "Register as a worker. A manager can invite you to their team later.",
    button: "Create account",
    fields: ["name", "email", "password"],
    successText: "Registration successful. You can sign in now.",
  },
  managerRequest: {
    tab: "Manager",
    icon: UserCog,
    title: "Request manager access",
    text: "Create your account and request manager access.",
    button: "Request access",
    fields: ["name", "email", "password"],
    successText:
      "Your account was created and your manager request was sent. An admin will review it.",
    info: "An admin reviews every manager request before access is given.",
  },
};

const FEATURES = [
  { icon: MapPin, title: "GPS geo-fencing", text: "Check-ins count only inside the site radius." },
  { icon: Camera, title: "Live verification", text: "Photo and attendance proof on every visit." },
  { icon: Receipt, title: "Automated invoicing", text: "Tracked hours turn into clear billing." },
];

const EMPTY_FORM = { name: "", email: "", password: "" };

const inputClass =
  "h-10 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-10 text-sm text-slate-900 outline-none placeholder:text-slate-400 transition hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15";

/* -------------------------------------------------- */
/* Logo                                               */
/* -------------------------------------------------- */

function Logo({ compact = false }) {
  return (
    <ProovixLogo
      alt="Proovix"
      className={`w-auto object-contain ${compact ? "h-9" : "h-10"}`}
    />
  );
}

/* -------------------------------------------------- */
/* Input Field                                        */
/* -------------------------------------------------- */

function Field({ id, label, icon: Icon, type = "text", ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-medium text-slate-600">
        {label}
      </label>

      <div className="relative">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

        <input
          id={id}
          required
          type={isPassword && visible ? "text" : type}
          className={inputClass}
          {...inputProps}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
            className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            {visible ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------- */
/* Notice                                             */
/* -------------------------------------------------- */

function Notice({ notice }) {
  if (!notice) return null;

  const success = notice.type === "success";
  const Icon = success ? CheckCircle2 : AlertCircle;

  return (
    <div
      role={success ? "status" : "alert"}
      className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-xs ${
        success
          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700"
          : "border-rose-500/20 bg-rose-500/10 text-rose-700"
      }`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="leading-relaxed">{notice.text}</p>
    </div>
  );
}

/* -------------------------------------------------- */
/* Feature Panel                                      */
/* -------------------------------------------------- */

function FeaturePanel() {
  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-slate-200 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-7 lg:flex">
      <div>
        <Logo />

        <h1 className="mt-7 text-2xl font-bold leading-tight tracking-tight text-slate-900">
          Work smarter.
          <span className="block text-blue-600">Verify everything.</span>
        </h1>

        <p className="mt-3 max-w-xs text-sm leading-6 text-slate-600">
          Manage field teams, track attendance and keep every work operation
          transparent.
        </p>

        <div className="mt-6 space-y-2.5">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-500/20 bg-blue-600/10 text-blue-600">
                <Icon size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{title}</p>
                <p className="text-xs leading-snug text-slate-500">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
        <p className="text-[11px] text-slate-400">
          © {new Date().getFullYear()} Proovix
        </p>
        <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
          <ShieldCheck size={13} className="text-emerald-600" />
          Secure workspace
        </span>
      </div>
    </aside>
  );
}

/* -------------------------------------------------- */
/* Auth Page                                          */
/* -------------------------------------------------- */

function AuthPage() {
  const { isLoading } = useContext(context);
  const { register, login } = useAuth();

  usePageMeta({
    title: "Sign in or Register | Proovix",
    description:
      "Sign in to your Proovix workspace or create a worker account. Managers can request approval from an administrator.",
    canonical: "/auth",
    noIndex: true,
  });

  const [authMode, setAuthMode] = useState("login");
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);

  const mode = MODES[authMode];
  const isLogin = authMode === "login";

  const handleChange = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
  };

  const switchMode = (key) => {
    setAuthMode(key);
    setNotice(null);
    setForm((prev) => ({ ...prev, password: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setNotice(null);

    const values = {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
    };

    if (mode.fields.some((key) => !values[key])) {
      setNotice({ type: "error", text: "Please fill in all the fields." });
      return;
    }

    setLoading(true);

    try {
      if (authMode === "login") {
        await login(values.email, values.password);
      }
      if (authMode === "signup") {
        await register(values.name, values.email, values.password);
      }
      if (authMode === "managerRequest") {
        await register(
          values.name,
          values.email,
          values.password,
          MANAGER_REQUEST_ROLE
        );
      }

      if (mode.successText) {
        setNotice({ type: "success", text: mode.successText });
        setForm(EMPTY_FORM);
      }
    } catch (error) {
      setNotice({
        type: "error",
        text:
          error?.response?.data?.message ||
          error?.message ||
          "Something went wrong. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  if (isLoading) {
    return <LoadingState />;
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[var(--pv-marketing-page)] text-slate-900">
      <WarningBanner />

      <div className="relative flex flex-1 items-center justify-center px-4 py-6">
      {/* Background glow */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-80 w-80 rounded-full bg-blue-600/[0.08] blur-[100px]" />
        <div className="absolute -bottom-40 -right-40 h-80 w-80 rounded-full bg-indigo-600/[0.08] blur-[100px]" />
      </div>

      {/* Card */}
      <div
        className={`relative grid w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 ${
          isLogin ? "max-w-[380px]" : "max-w-3xl lg:grid-cols-[0.9fr_1.1fr]"
        }`}
      >
        {!isLogin && <FeaturePanel />}

        <main className="flex min-w-0 flex-col justify-center p-6 sm:p-7">
          <div className="mx-auto w-full max-w-sm">
            {/* Logo (login always, others on mobile only) */}
            <div
              className={`mb-5 flex justify-center ${
                isLogin ? "" : "lg:hidden"
              }`}
            >
              <Logo compact />
            </div>

            {/* Tabs */}
            <div
              role="tablist"
              aria-label="Account options"
              className="mb-5 grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
            >
              {Object.entries(MODES).map(([key, item]) => {
                const TabIcon = item.icon;
                const active = authMode === key;

                return (
                  <button
                    key={key}
                    id={`tab-${key}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls="auth-form"
                    onClick={() => switchMode(key)}
                    className={`flex h-8 items-center justify-center gap-1.5 rounded-md px-1 text-xs font-medium transition ${
                      active
                        ? "bg-blue-600 text-white shadow shadow-blue-600/20"
                        : "text-slate-500 hover:bg-slate-100/60 hover:text-slate-800"
                    }`}
                  >
                    <TabIcon size={13} className="shrink-0" />
                    {item.tab}
                  </button>
                );
              })}
            </div>

            {/* Heading */}
            <div className="mb-4">
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                {mode.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                {mode.text}
              </p>
            </div>

            {/* Form */}
            <form
              id="auth-form"
              role="tabpanel"
              aria-labelledby={`tab-${authMode}`}
              onSubmit={handleSubmit}
              className="space-y-3.5"
            >
              {mode.fields.map((key) => (
                <Field
                  key={key}
                  id={`auth-${key}`}
                  {...FIELDS[key]}
                  autoComplete={
                    key === "password"
                      ? isLogin
                        ? "current-password"
                        : "new-password"
                      : FIELDS[key].autoComplete
                  }
                  value={form[key]}
                  onChange={handleChange(key)}
                />
              ))}

              {mode.info && (
                <div className="flex items-start gap-2 rounded-lg border border-blue-500/20 bg-blue-600/[0.06] px-3 py-2.5 text-xs leading-relaxed text-blue-800">
                  <Info size={14} className="mt-0.5 shrink-0" />
                  <p>{mode.info}</p>
                </div>
              )}

              <div aria-live="polite">
                <Notice notice={notice} />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:from-blue-700 hover:to-indigo-700 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Please wait...
                  </>
                ) : (
                  <>
                    {mode.button}
                    <ArrowRight
                      size={16}
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </>
                )}
              </button>
            </form>

            {/* Switch mode */}
            <p className="mt-4 border-t border-slate-200 pt-4 text-center text-xs text-slate-500">
              {isLogin ? (
                <>
                  New to Proovix?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("signup")}
                    className="font-semibold text-blue-600 transition hover:text-blue-700"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="font-semibold text-blue-600 transition hover:text-blue-700"
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          </div>
        </main>
      </div>
      </div>
    </div>
  );
}

export default AuthPage;