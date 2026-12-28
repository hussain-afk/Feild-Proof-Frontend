import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  User,
} from "lucide-react";

import ProovixLogo from "../ProovixLogo.jsx";
import WarningBanner from "../WarningBanner.jsx";
import usePageMeta from "../../hooks/usePageMeta.jsx";
import {
  getPublicFormInfo,
  submitCustomerRequest,
} from "../../api/customerRequest.api.js";

const EMPTY_FORM = {
  name: "",
  phone: "",
  email: "",
  message: "",
  address: "",
};

const LIMITS = {
  name: 80,
  phone: 30,
  email: 120,
  message: 1000,
  address: 300,
};

const STEPS = [
  {
    icon: FileText,
    title: "Share your details",
    text: "Tell us who you are and what you need in a few quick fields.",
  },
  {
    icon: Send,
    title: "The manager gets it instantly",
    text: "Your request is delivered straight to the manager's dashboard.",
  },
  {
    icon: Phone,
    title: "You get a callback",
    text: "The manager reviews your request and contacts you to plan the work.",
  },
];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-white";

const initialsOf = (name) =>
  String(name || "M")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "M";

const validate = (values) => {
  const errors = {};
  const name = values.name.trim();
  const phone = values.phone.trim();
  const email = values.email.trim();
  const message = values.message.trim();
  const address = values.address.trim();

  if (!name) {
    errors.name = "Please enter your name.";
  } else if (name.length > LIMITS.name) {
    errors.name = `Name must be ${LIMITS.name} characters or fewer.`;
  }

  if (!phone) {
    errors.phone = "Please enter your phone number.";
  } else if (!/^[0-9+\-\s()]{7,30}$/.test(phone)) {
    errors.phone = "Please enter a valid phone number.";
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Please enter a valid email address.";
  } else if (email.length > LIMITS.email) {
    errors.email = `Email must be ${LIMITS.email} characters or fewer.`;
  }

  if (!message) {
    errors.message = "Please describe what you need.";
  } else if (message.length > LIMITS.message) {
    errors.message = `Message must be ${LIMITS.message} characters or fewer.`;
  }

  if (address.length > LIMITS.address) {
    errors.address = `Address must be ${LIMITS.address} characters or fewer.`;
  }

  return errors;
};

function Field({
  id,
  label,
  icon: Icon,
  error,
  optional,
  multiline = false,
  children,
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold text-slate-700"
      >
        <span>{label}</span>
        {optional && (
          <span className="text-[11px] font-normal text-slate-400">
            Optional
          </span>
        )}
      </label>

      <div className="relative">
        {Icon && (
          <Icon
            aria-hidden="true"
            className={`pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400 ${
              multiline ? "top-3.5" : "top-1/2 -translate-y-1/2"
            }`}
          />
        )}
        {children}
      </div>

      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 flex items-start gap-1.5 text-xs leading-5 text-rose-600"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

function StatusCard({ children }) {
  return (
    <div className="mx-auto w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_28px_80px_-36px_rgba(15,23,42,0.35)]">
      <div
        aria-hidden="true"
        className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-blue-400"
      />
      <div className="p-6 sm:p-10">{children}</div>
    </div>
  );
}

function CustomerRequestForm() {
  const { managerId } = useParams();

  const [status, setStatus] = useState("loading"); // loading | ready | invalid | error
  const [managerName, setManagerName] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  usePageMeta({
    title: managerName
      ? `Send a request to ${managerName} | Proovix`
      : "Send a request | Proovix",
    description:
      "Share your details and the manager will contact you about your request.",
    canonical: "/",
    noIndex: true,
  });

  const loadForm = useCallback(async () => {
    setStatus("loading");

    try {
      const data = await getPublicFormInfo(managerId);
      setManagerName(data?.manager?.name || "the manager");
      setStatus("ready");
    } catch (error) {
      if (error?.status === 404 || error?.status === 400) {
        setStatus("invalid");
      } else {
        setStatus("error");
      }
    }
  }, [managerId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadForm();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadForm]);

  const handleChange = (field) => (event) => {
    const { value } = event.target;

    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => (prev[field] ? { ...prev, [field]: "" } : prev));
    if (submitError) setSubmitError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    const nextErrors = validate(form);
    setErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    setSubmitError("");

    try {
      await submitCustomerRequest(managerId, {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        message: form.message.trim(),
        address: form.address.trim(),
      });
      setSubmitted(true);
    } catch (error) {
      if (error?.status === 404 || error?.status === 400) {
        setStatus("invalid");
      } else {
        setSubmitError(
          error?.message || "Something went wrong. Please try again."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resetForAnother = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setSubmitError("");
    setSubmitted(false);
  };

  const inputClass = (field, extra = "") =>
    `h-12 w-full rounded-xl border bg-slate-50/70 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-2 ${extra} ${
      errors[field]
        ? "border-rose-300 focus:border-rose-400 focus:ring-rose-500/20"
        : "border-slate-200 hover:border-slate-300 focus:border-blue-400 focus:ring-blue-500/20"
    }`;

  const showForm = status === "ready" && !submitted;

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[var(--pv-marketing-page)] text-slate-900 antialiased">
      <WarningBanner />

      {/* Background decoration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -right-48 -top-48 h-[520px] w-[520px] rounded-full bg-blue-600/10 blur-3xl" />
        <div className="absolute -bottom-56 -left-48 h-[460px] w-[460px] rounded-full bg-indigo-600/[0.08] blur-3xl" />
        <div
          className="absolute inset-0 opacity-70"
          style={{
            backgroundImage:
              "linear-gradient(rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.18) 1px, transparent 1px)",
            backgroundSize: "46px 46px",
            maskImage:
              "linear-gradient(to bottom, rgba(0,0,0,0.7), transparent 78%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, rgba(0,0,0,0.7), transparent 78%)",
          }}
        />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pb-2 pt-5 sm:px-6 lg:px-8">
        <ProovixLogo alt="Proovix" className="h-9 w-auto sm:h-10" />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500 shadow-sm backdrop-blur">
          <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
          Request form
        </span>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-start px-4 pb-10 pt-5 sm:px-6 lg:items-center lg:px-8 lg:pb-16">
        {showForm ? (
          <div className="grid w-full items-start gap-7 lg:grid-cols-[0.85fr_1.15fr] lg:gap-10 xl:gap-14">
            {/* Left intro */}
            <aside>
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-600/15 bg-blue-600/[0.06] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-700">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                Customer request
              </span>

              <h1 className="mt-4 font-display text-3xl font-bold leading-[1.08] tracking-[-0.03em] text-slate-900 sm:text-4xl lg:text-5xl">
                Tell us what you need.{" "}
                <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  We&apos;ll take it from here.
                </span>
              </h1>

              <p className="mt-4 max-w-md text-sm leading-7 text-slate-500 sm:text-base">
                Fill in the short form and{" "}
                <span className="font-semibold text-slate-700">
                  {managerName}
                </span>{" "}
                will receive it right away and get back to you.
              </p>

              {/* Manager card */}
              <div className="mt-6 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/85 p-3.5 shadow-sm backdrop-blur">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 font-display text-sm font-bold text-white shadow-lg shadow-blue-600/20">
                  {initialsOf(managerName)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {managerName}
                  </p>
                  <p className="text-xs text-slate-500">
                    Your contact for this request
                  </p>
                </div>
                <ShieldCheck className="ml-auto h-5 w-5 shrink-0 text-emerald-500" />
              </div>

              {/* Steps (desktop) */}
              <ol className="mt-5 hidden space-y-2.5 lg:block">
                {STEPS.map(({ icon: Icon, title, text }, index) => (
                  <li
                    key={title}
                    className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white/65 px-3.5 py-3"
                  >
                    <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600/10 text-blue-700">
                      <Icon className="h-4 w-4" />
                      <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[9px] font-bold text-white">
                        {index + 1}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800">
                        {title}
                      </p>
                      <p className="mt-0.5 text-xs leading-5 text-slate-500">
                        {text}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </aside>

            {/* Form card */}
            <section
              aria-label="Customer request form"
              className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_30px_80px_-38px_rgba(15,23,42,0.4)]"
            >
              <div
                aria-hidden="true"
                className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-blue-400"
              />

              <div className="p-5 sm:p-7 lg:p-8">
                <div className="mb-6 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                      Send a request to {managerName}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Takes less than a minute. No account needed.
                    </p>
                  </div>
                  <span className="hidden shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:inline-flex">
                    Free
                  </span>
                </div>

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <Field
                    id="request-name"
                    label="Your name"
                    icon={User}
                    error={errors.name}
                  >
                    <input
                      id="request-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      maxLength={LIMITS.name}
                      required
                      value={form.name}
                      onChange={handleChange("name")}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={
                        errors.name ? "request-name-error" : undefined
                      }
                      placeholder="e.g. Sana Ahmed"
                      className={inputClass("name")}
                    />
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      id="request-phone"
                      label="Phone number"
                      icon={Phone}
                      error={errors.phone}
                    >
                      <input
                        id="request-phone"
                        name="phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        maxLength={LIMITS.phone}
                        required
                        value={form.phone}
                        onChange={handleChange("phone")}
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={
                          errors.phone ? "request-phone-error" : undefined
                        }
                        placeholder="0300 1234567"
                        className={inputClass("phone")}
                      />
                    </Field>

                    <Field
                      id="request-email"
                      label="Email"
                      icon={Mail}
                      error={errors.email}
                      optional
                    >
                      <input
                        id="request-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        maxLength={LIMITS.email}
                        value={form.email}
                        onChange={handleChange("email")}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={
                          errors.email ? "request-email-error" : undefined
                        }
                        placeholder="you@example.com"
                        className={inputClass("email")}
                      />
                    </Field>
                  </div>

                  <Field
                    id="request-message"
                    label="What do you need?"
                    icon={MessageSquare}
                    error={errors.message}
                    multiline
                  >
                    <textarea
                      id="request-message"
                      name="message"
                      rows={4}
                      maxLength={LIMITS.message}
                      required
                      value={form.message}
                      onChange={handleChange("message")}
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={
                        errors.message ? "request-message-error" : undefined
                      }
                      placeholder="Describe the work, problem or service you need."
                      className="min-h-[116px] w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-10 pr-3.5 text-sm leading-6 text-slate-900 placeholder:text-slate-400 transition hover:border-slate-300 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 aria-[invalid=true]:border-rose-300"
                    />
                  </Field>

                  <Field
                    id="request-address"
                    label="Address / location"
                    icon={MapPin}
                    error={errors.address}
                    optional
                  >
                    <input
                      id="request-address"
                      name="address"
                      type="text"
                      autoComplete="street-address"
                      maxLength={LIMITS.address}
                      value={form.address}
                      onChange={handleChange("address")}
                      aria-invalid={Boolean(errors.address)}
                      aria-describedby={
                        errors.address ? "request-address-error" : undefined
                      }
                      placeholder="House, street, area or city"
                      className={inputClass("address")}
                    />
                  </Field>

                  {submitError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm leading-5 text-rose-700"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <p>{submitError}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className={`group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:from-blue-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Send request
                        <ArrowRight
                          aria-hidden="true"
                          className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                        />
                      </>
                    )}
                  </button>

                  <p className="flex items-center justify-center gap-1.5 text-center text-xs leading-5 text-slate-500">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    Your details are shared only with {managerName}.
                  </p>
                </form>
              </div>
            </section>
          </div>
        ) : (
          <StatusCard>
            {status === "loading" && (
              <div
                role="status"
                aria-live="polite"
                className="flex flex-col items-center px-2 py-10 text-center"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600/10">
                  <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
                </div>
                <h1 className="mt-5 font-display text-xl font-bold tracking-tight text-slate-900">
                  Checking this form...
                </h1>
                <p className="mt-1.5 text-sm text-slate-500">
                  Please wait a moment.
                </p>
              </div>
            )}

            {status === "invalid" && (
              <div className="flex flex-col items-center px-2 py-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
                  <AlertCircle className="h-7 w-7 text-slate-500" />
                </div>
                <h1 className="mt-5 font-display text-xl font-bold tracking-tight text-slate-900">
                  This form is not available
                </h1>
                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  Please check the link or contact the manager directly for a
                  new form link.
                </p>
              </div>
            )}

            {status === "error" && (
              <div
                role="alert"
                className="flex flex-col items-center px-2 py-8 text-center"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50">
                  <AlertCircle className="h-7 w-7 text-amber-600" />
                </div>
                <h1 className="mt-5 font-display text-xl font-bold tracking-tight text-slate-900">
                  Could not load the form
                </h1>
                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  Something went wrong on our side. Please try again.
                </p>
                <button
                  type="button"
                  onClick={() => void loadForm()}
                  className={`mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-800 ${focusRing}`}
                >
                  <RefreshCw className="h-4 w-4" />
                  Try again
                </button>
              </div>
            )}

            {status === "ready" && submitted && (
              <div
                role="status"
                aria-live="polite"
                className="flex flex-col items-center px-2 py-6 text-center"
              >
                <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50">
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full ring-8 ring-emerald-500/10"
                  />
                  <CheckCircle2 className="h-9 w-9 text-emerald-600" />
                </div>

                <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-slate-900">
                  Request sent successfully
                </h1>
                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  Your request has been delivered. {managerName} will review it
                  and contact you soon.
                </p>

                <div className="mt-5 flex w-full max-w-xs items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3 text-left">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 font-display text-xs font-bold text-white">
                    {initialsOf(managerName)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {managerName}
                    </p>
                    <p className="text-xs text-slate-500">
                      Has received your request
                    </p>
                  </div>
                  <CheckCircle2 className="ml-auto h-5 w-5 shrink-0 text-emerald-500" />
                </div>

                <button
                  type="button"
                  onClick={resetForAnother}
                  className={`mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 ${focusRing}`}
                >
                  <Send className="h-4 w-4" />
                  Send another request
                </button>

                <p className="mt-4 text-xs text-slate-400">
                  You can safely close this page.
                </p>
              </div>
            )}
          </StatusCard>
        )}
      </main>

      <footer className="relative z-10 pb-6 text-center text-xs text-slate-400">
        Powered by Proovix
      </footer>
    </div>
  );
}

export default CustomerRequestForm;
