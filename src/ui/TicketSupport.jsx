import { useContext, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertCircle,
  Bug,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Inbox,
  Info,
  Lightbulb,
  ListTodo,
  Loader2,
  Search,
  Send,
  Ticket,
} from "lucide-react";

import { context } from "../context/context.jsx";
import { createTicket } from "../api/ticket.api.js";
import {
  Card,
  PageHead,
  btnGhost,
  btnPrimary,
  focusRing,
  inputSoft,
} from "./DashboardKit.jsx";

const MAX_TITLE = 200;
const MAX_DESCRIPTION = 5000;

const TICKET_TYPES = [
  {
    value: "Bug",
    label: "Bug",
    hint: "Something is broken or not working as expected.",
    icon: Bug,
  },
  {
    value: "Feature Request",
    label: "Feature Request",
    hint: "An idea for a new feature or improvement.",
    icon: Lightbulb,
  },
  {
    value: "Task",
    label: "Task",
    hint: "Another task or change you need help with.",
    icon: ListTodo,
  },
];

const TEMPLATES = {
  Bug: "What happened:\n\nSteps to reproduce:\n1. \n2. \n3. \n\nWhat I expected:\n\nWhat actually happened:\n",
  "Feature Request":
    "What I would like to see:\n\nWhy it would help:\n\nExamples or references (optional):\n",
  Task: "What I need done:\n\nWhy it is needed / any deadline:\n\nAnything else we should know:\n",
};

const NEXT_STEPS = [
  { icon: Inbox, title: "Received", text: "Your ticket is in our queue." },
  { icon: Search, title: "In review", text: "The Proovix team looks into it." },
  {
    icon: CheckCircle2,
    title: "Resolved",
    text: "You can then open a new ticket.",
  },
];

const TIPS = [
  "Use a short, specific title.",
  "For bugs, list the steps to reproduce it.",
  "Say what you expected and what happened instead.",
  "Mention the page or screen where it occurred.",
];

const friendlyError = (message) => {
  const text = String(message || "").trim();

  if (!text) return "Could not create your ticket. Please try again.";
  if (text === "User is not verified.") {
    return "Your email is not verified yet. Please verify your email first, then open a ticket.";
  }
  if (text === "You already have an open ticket.") {
    return "You already have an open ticket. You can open a new one once the current ticket is resolved.";
  }

  return text;
};

function Counter({ value, max }) {
  const near = value >= max * 0.9;
  return (
    <span
      className={`text-[10px] tabular-nums ${
        near ? "text-[var(--pv-dashboard-rose-text)]" : "text-ink3"
      }`}
    >
      {value}/{max}
    </span>
  );
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1 flex items-center gap-1 text-[11px] text-[var(--pv-dashboard-rose-text)]"
    >
      <AlertCircle className="h-3 w-3 shrink-0" />
      {message}
    </p>
  );
}

function Steps({ activeIndex = 0 }) {
  return (
    <ol className="space-y-0">
      {NEXT_STEPS.map((step, index) => {
        const Icon = step.icon;
        const done = index < activeIndex;
        const active = index === activeIndex;
        const last = index === NEXT_STEPS.length - 1;

        return (
          <li key={step.title} className="relative flex gap-3 pb-4 last:pb-0">
            {!last ? (
              <span
                aria-hidden="true"
                className="absolute left-[13px] top-7 h-[calc(100%-1.5rem)] w-px bg-line"
              />
            ) : null}
            <span
              className={`relative z-10 flex h-[27px] w-[27px] shrink-0 items-center justify-center rounded-full ring-1 ${
                active || done
                  ? "bg-accentsoft text-[var(--pv-dashboard-accent-icon)] ring-accent/40"
                  : "bg-card2 text-ink3 ring-line"
              }`}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.9} />
            </span>
            <div className="min-w-0 pt-0.5">
              <p
                className={`text-xs font-semibold ${
                  active || done ? "text-ink" : "text-ink2"
                }`}
              >
                {step.title}
                {active ? (
                  <span className="ml-2 rounded-full bg-accentsoft px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-[var(--pv-dashboard-accent-strong)]">
                    Now
                  </span>
                ) : null}
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink3">
                {step.text}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default function TicketSupport() {
  const { user } = useContext(context);

  const [title, setTitle] = useState("");
  const [ticketType, setTicketType] = useState("Bug");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({ title: "", description: "" });
  const [submitting, setSubmitting] = useState(false);
  const [createdTicket, setCreatedTicket] = useState(null);
  const [submitted, setSubmitted] = useState(null);
  const [copied, setCopied] = useState(false);

  const titleRef = useRef(null);
  const descriptionRef = useRef(null);
  const successRef = useRef(null);
  const typeRefs = useRef([]);

  const selectedType = TICKET_TYPES.find((item) => item.value === ticketType);
  const displayName = user?.name || user?.email || "your account";
  const initial = String(displayName).trim().charAt(0).toUpperCase() || "?";

  useEffect(() => {
    if (createdTicket) successRef.current?.focus();
  }, [createdTicket]);

  const validate = (nextTitle = title, nextDescription = description) => {
    const next = {
      title: nextTitle.trim() ? "" : "Please enter a title.",
      description: nextDescription.trim()
        ? ""
        : "Please describe the issue.",
    };
    setFieldErrors(next);
    return next;
  };

  const resetForm = () => {
    setTitle("");
    setTicketType("Bug");
    setDescription("");
    setError("");
    setFieldErrors({ title: "", description: "" });
  };

  const handleTypeKeyDown = (event, index) => {
    const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const dir = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
    const next = (index + dir + TICKET_TYPES.length) % TICKET_TYPES.length;
    setTicketType(TICKET_TYPES[next].value);
    typeRefs.current[next]?.focus();
  };

  const handleCopy = async () => {
    if (!createdTicket?.ticketNumber) return;
    try {
      await navigator.clipboard.writeText(String(createdTicket.ticketNumber));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy. Please copy the number manually.");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const cleanTitle = title.trim();
    const cleanDescription = description.trim();

    const problems = validate(cleanTitle, cleanDescription);
    if (problems.title || problems.description) {
      setError("");
      (problems.title ? titleRef : descriptionRef).current?.focus();
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const data = await createTicket({
        title: cleanTitle,
        ticketType,
        description: cleanDescription,
      });

      toast.success(data?.message || "Ticket created successfully.");
      setSubmitted({ title: cleanTitle, ticketType });
      setCreatedTicket(data?.ticket || {});
      resetForm();
    } catch (submitError) {
      setError(friendlyError(submitError?.message));
    } finally {
      setSubmitting(false);
    }
  };

  const SubmittedIcon =
    TICKET_TYPES.find((item) => item.value === submitted?.ticketType)?.icon ||
    Ticket;

  return (
    <div className="min-h-full text-ink">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 p-4 sm:px-6 sm:py-[22px]">
        <PageHead
          title="Support"
          sub="Ran into a problem or need something changed? Open a ticket and the Proovix team will help you out."
        />

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
          {createdTicket ? (
            <Card className="p-5 sm:p-6">
              <div className="flex flex-col items-center text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sagebg text-[var(--pv-dashboard-sage-icon)] ring-8 ring-sagebg/40">
                  <CheckCircle2 className="h-7 w-7" strokeWidth={1.8} />
                </span>

                <h2
                  ref={successRef}
                  tabIndex={-1}
                  className="mt-4 font-display text-lg font-semibold text-ink outline-none"
                >
                  Ticket created
                </h2>

                <p className="mt-1 max-w-md text-xs leading-relaxed text-ink3">
                  Our team has received your ticket. Keep the ticket number
                  below for your reference.
                </p>

                <div className="mt-5 inline-flex items-center gap-3 rounded-[12px] border border-line bg-card2 py-2 pl-4 pr-2">
                  <Ticket
                    className="h-4 w-4 text-[var(--pv-dashboard-accent-icon)]"
                    strokeWidth={1.8}
                  />
                  <span className="text-[11px] font-medium text-ink3">
                    Ticket number
                  </span>
                  <span className="font-display text-base font-semibold tabular-nums text-ink">
                    #{createdTicket.ticketNumber}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    aria-label="Copy ticket number"
                    className={`inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-line bg-card px-2.5 text-[11px] font-medium text-ink2 transition hover:bg-card2 hover:text-ink ${focusRing}`}
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
                    ) : (
                      <Copy className="h-3.5 w-3.5" strokeWidth={1.8} />
                    )}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              {submitted ? (
                <div className="mt-6 rounded-[12px] border border-linesoft bg-card2/60 p-4 text-left">
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-accentsoft text-[var(--pv-dashboard-accent-icon)] ring-1 ring-line">
                      <SubmittedIcon className="h-4 w-4" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-ink3">
                        {submitted.ticketType}
                      </p>
                      <p className="mt-0.5 break-words text-[13px] font-medium text-ink">
                        {submitted.title}
                      </p>
                    </div>
                    <span className="ml-auto shrink-0 rounded-full bg-sagebg px-2 py-0.5 text-[10.5px] font-semibold text-[var(--pv-dashboard-sage-icon)]">
                      Open
                    </span>
                  </div>
                </div>
              ) : null}

              <p className="mt-4 text-center text-[11px] leading-relaxed text-ink3">
                Only one open ticket is allowed at a time. Once this ticket is
                resolved, you can come back here to open a new one.
              </p>
            </Card>
          ) : (
            <Card
              as="form"
              onSubmit={handleSubmit}
              noValidate
              aria-busy={submitting}
              className="p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-accentsoft text-[var(--pv-dashboard-accent-icon)] ring-1 ring-line sm:flex">
                    <Ticket className="h-[18px] w-[18px]" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-[15px] font-semibold text-ink">
                      Open a ticket
                    </h2>
                    <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink3">
                      Describe the issue clearly so we can resolve it faster.
                    </p>
                  </div>
                </div>

                <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-card2 py-1 pl-1 pr-3 text-[11px] text-ink2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accentsoft text-[10px] font-semibold text-[var(--pv-dashboard-accent-strong)]">
                    {initial}
                  </span>
                  <span className="truncate font-medium">{displayName}</span>
                </span>
              </div>

              <div className="mt-6 space-y-5">
                {/* Ticket type */}
                <fieldset>
                  <legend className="mb-2 text-[11.5px] font-semibold text-ink2">
                    What kind of ticket is this?
                  </legend>

                  <div
                    role="radiogroup"
                    aria-label="Ticket type"
                    className="grid gap-2 sm:grid-cols-3"
                  >
                    {TICKET_TYPES.map((item, index) => {
                      const Icon = item.icon;
                      const active = ticketType === item.value;

                      return (
                        <button
                          key={item.value}
                          ref={(node) => (typeRefs.current[index] = node)}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          tabIndex={active ? 0 : -1}
                          onClick={() => setTicketType(item.value)}
                          onKeyDown={(event) => handleTypeKeyDown(event, index)}
                          disabled={submitting}
                          className={`relative flex flex-col items-start gap-2 rounded-[11px] border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${focusRing} ${
                            active
                              ? "border-accent/50 bg-accentsoft shadow-sm"
                              : "border-line bg-card hover:border-accent/30 hover:bg-card2"
                          }`}
                        >
                          <span
                            className={`flex h-8 w-8 items-center justify-center rounded-[8px] ring-1 ${
                              active
                                ? "bg-card text-[var(--pv-dashboard-accent-icon)] ring-accent/30"
                                : "bg-card2 text-ink3 ring-line"
                            }`}
                          >
                            <Icon className="h-4 w-4" strokeWidth={1.8} />
                          </span>
                          <span
                            className={`text-[12.5px] font-semibold ${
                              active
                                ? "text-[var(--pv-dashboard-accent-strong)]"
                                : "text-ink"
                            }`}
                          >
                            {item.label}
                          </span>
                          <span className="text-[10.5px] leading-snug text-ink3">
                            {item.hint}
                          </span>
                          {active ? (
                            <span className="absolute right-2.5 top-2.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--pv-dashboard-accent-icon)] text-white">
                              <Check className="h-2.5 w-2.5" strokeWidth={3} />
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* Title */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="ticket-title"
                      className="text-[11.5px] font-semibold text-ink2"
                    >
                      Title
                    </label>
                    <Counter value={title.length} max={MAX_TITLE} />
                  </div>
                  <input
                    id="ticket-title"
                    ref={titleRef}
                    type="text"
                    value={title}
                    onChange={(event) => {
                      setTitle(event.target.value);
                      if (fieldErrors.title)
                        setFieldErrors((p) => ({ ...p, title: "" }));
                    }}
                    onBlur={() => {
                      if (title.length && !title.trim()) validate();
                    }}
                    maxLength={MAX_TITLE}
                    placeholder={
                      ticketType === "Bug"
                        ? "e.g. Photo upload fails on the check-in screen"
                        : ticketType === "Feature Request"
                        ? "e.g. Export task reports as PDF"
                        : "Short summary of what you need"
                    }
                    disabled={submitting}
                    aria-invalid={Boolean(fieldErrors.title)}
                    aria-describedby={
                      fieldErrors.title ? "ticket-title-error" : undefined
                    }
                    className={`${inputSoft} h-10 text-[13px] disabled:cursor-not-allowed disabled:opacity-60 ${
                      fieldErrors.title ? "ring-1 ring-rose-500/50" : ""
                    }`}
                  />
                  <FieldError id="ticket-title-error" message={fieldErrors.title} />
                </div>

                {/* Description */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <label
                      htmlFor="ticket-description"
                      className="text-[11.5px] font-semibold text-ink2"
                    >
                      Description
                    </label>
                    {!description.trim() ? (
                      <button
                        type="button"
                        onClick={() => {
                          setDescription(TEMPLATES[ticketType] || "");
                          setFieldErrors((p) => ({ ...p, description: "" }));
                          setTimeout(() => descriptionRef.current?.focus(), 0);
                        }}
                        disabled={submitting}
                        className={`inline-flex items-center gap-1 rounded text-[11px] font-medium text-[var(--pv-dashboard-accent-strong)] hover:underline ${focusRing}`}
                      >
                        <FileText className="h-3 w-3" strokeWidth={2} />
                        Use a {selectedType?.label.toLowerCase()} template
                      </button>
                    ) : null}
                  </div>
                  <textarea
                    id="ticket-description"
                    ref={descriptionRef}
                    value={description}
                    onChange={(event) => {
                      setDescription(event.target.value);
                      if (fieldErrors.description)
                        setFieldErrors((p) => ({ ...p, description: "" }));
                    }}
                    onKeyDown={(event) => {
                      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                        event.preventDefault();
                        event.currentTarget.form?.requestSubmit();
                      }
                    }}
                    maxLength={MAX_DESCRIPTION}
                    rows={8}
                    placeholder="What happened? If it is a bug, add the steps to reproduce it and what you expected to happen."
                    disabled={submitting}
                    aria-invalid={Boolean(fieldErrors.description)}
                    aria-describedby={
                      fieldErrors.description
                        ? "ticket-description-error"
                        : "ticket-description-help"
                    }
                    className={`${inputSoft} h-auto min-h-[164px] resize-y py-2.5 text-[13px] leading-relaxed disabled:cursor-not-allowed disabled:opacity-60 ${
                      fieldErrors.description ? "ring-1 ring-rose-500/50" : ""
                    }`}
                  />
                  <FieldError
                    id="ticket-description-error"
                    message={fieldErrors.description}
                  />
                  <div className="mt-1 flex items-center justify-between gap-3">
                    <p
                      id="ticket-description-help"
                      className="text-[10.5px] text-ink3"
                    >
                      {description.trim().length > 0 &&
                      description.trim().length < 30
                        ? "Add a few more details so we can help faster."
                        : "Tip: press Ctrl/⌘ + Enter to submit."}
                    </p>
                    <Counter value={description.length} max={MAX_DESCRIPTION} />
                  </div>
                </div>

                {error ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-[10px] border border-rose-500/25 bg-rosebg px-3 py-2.5 text-xs text-[var(--pv-dashboard-rose-text)]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                ) : null}

                <div className="flex flex-col-reverse gap-3 border-t border-linesoft pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="flex items-center gap-1.5 text-[10.5px] leading-relaxed text-ink3">
                    <Info className="h-3 w-3 shrink-0" />
                    Only one open ticket is allowed at a time.
                  </p>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={resetForm}
                      disabled={
                        submitting || (!title && !description && !error)
                      }
                      className={`${btnGhost} h-10`}
                    >
                      Clear
                    </button>

                    <button
                      type="submit"
                      disabled={submitting}
                      className={`${btnPrimary} h-10 min-w-[140px]`}
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" strokeWidth={1.8} />
                      )}
                      {submitting ? "Submitting..." : "Submit ticket"}
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Side panel */}
          <aside className="flex flex-col gap-4 lg:sticky lg:top-4">
            <Card className="p-4">
              <h3 className="font-display text-[13px] font-semibold text-ink">
                What happens next
              </h3>
              <div className="mt-4">
                <Steps activeIndex={createdTicket ? 1 : 0} />
              </div>
            </Card>

            {!createdTicket ? (
              <Card className="p-4">
                <h3 className="flex items-center gap-2 font-display text-[13px] font-semibold text-ink">
                  <Lightbulb
                    className="h-4 w-4 text-[var(--pv-dashboard-accent-icon)]"
                    strokeWidth={1.8}
                  />
                  Tips for a great ticket
                </h3>
                <ul className="mt-3 space-y-2">
                  {TIPS.map((tip) => (
                    <li
                      key={tip}
                      className="flex items-start gap-2 text-[11.5px] leading-relaxed text-ink2"
                    >
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--pv-dashboard-sage-icon)]"
                        strokeWidth={2.2}
                      />
                      {tip}
                    </li>
                  ))}
                </ul>
              </Card>
            ) : null}
          </aside>
        </div>
      </div>
    </div>
  );
}