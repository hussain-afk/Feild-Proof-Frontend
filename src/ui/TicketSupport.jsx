import { useContext, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertCircle,
  Bug,
  CheckCircle2,
  Lightbulb,
  ListTodo,
  Loader2,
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

export default function TicketSupport() {
  const { user } = useContext(context);

  const [title, setTitle] = useState("");
  const [ticketType, setTicketType] = useState("Bug");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createdTicket, setCreatedTicket] = useState(null);

  const selectedType = TICKET_TYPES.find(
    (item) => item.value === ticketType
  );

  const handleSubmit = async (event) => {
    event.preventDefault();

    const cleanTitle = title.trim();
    const cleanDescription = description.trim();

    if (!cleanTitle || !cleanDescription) {
      setError("Please enter a title and describe the issue.");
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
      setCreatedTicket(data?.ticket || null);
      setTitle("");
      setTicketType("Bug");
      setDescription("");
    } catch (submitError) {
      setError(friendlyError(submitError?.message));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-full text-ink">
      <div className="mx-auto flex max-w-3xl flex-col gap-4 p-4 sm:px-6 sm:py-[22px]">
        <PageHead
          title="Support"
          sub="Ran into a problem or need something changed? Open a ticket and the Proovix team will help you out."
        />

        {createdTicket ? (
          <Card className="p-5 sm:p-6">
            <div className="flex flex-col items-center text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sagebg text-[var(--pv-dashboard-sage-icon)]">
                <CheckCircle2 className="h-6 w-6" strokeWidth={1.8} />
              </span>

              <h2 className="mt-3 font-display text-[17px] font-semibold text-ink">
                Ticket created
              </h2>

              <p className="mt-1 max-w-md text-xs leading-relaxed text-ink3">
                Our team has received your ticket. Keep the ticket number below
                for your reference.
              </p>

              <div className="mt-4 inline-flex items-center gap-2 rounded-[10px] border border-line bg-card2 px-4 py-2.5">
                <Ticket
                  className="h-4 w-4 text-[var(--pv-dashboard-accent-icon)]"
                  strokeWidth={1.8}
                />
                <span className="text-[11px] font-medium text-ink3">
                  Ticket number
                </span>
                <span className="font-display text-[15px] font-semibold tabular-nums text-ink">
                  #{createdTicket.ticketNumber}
                </span>
              </div>

              <p className="mt-4 max-w-md text-[11px] leading-relaxed text-ink3">
                Only one open ticket is allowed at a time. Once this ticket is
                resolved, you can come back here to open a new one.
              </p>
            </div>
          </Card>
        ) : (
          <Card as="form" onSubmit={handleSubmit} className="p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-accentsoft text-[var(--pv-dashboard-accent-icon)] ring-1 ring-line sm:flex">
                <Ticket className="h-[18px] w-[18px]" strokeWidth={1.8} />
              </span>

              <div className="min-w-0">
                <h2 className="font-display text-[14px] font-semibold text-ink">
                  Open a ticket
                </h2>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink3">
                  Signed in as{" "}
                  <span className="font-medium text-ink2">
                    {user?.name || user?.email || "your account"}
                  </span>
                  . Describe the issue clearly so we can resolve it faster.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="ticket-title"
                  className="mb-1.5 block text-[11.5px] font-semibold text-ink2"
                >
                  Title
                </label>
                <input
                  id="ticket-title"
                  type="text"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={MAX_TITLE}
                  placeholder="Short summary of the issue"
                  disabled={submitting}
                  className={`${inputSoft} h-10 text-[13px] disabled:cursor-not-allowed disabled:opacity-60`}
                />
                <p className="mt-1 text-right text-[10px] tabular-nums text-ink3">
                  {title.length}/{MAX_TITLE}
                </p>
              </div>

              <fieldset>
                <legend className="mb-1.5 text-[11.5px] font-semibold text-ink2">
                  Ticket type
                </legend>

                <div className="grid gap-2 sm:grid-cols-3">
                  {TICKET_TYPES.map((item) => {
                    const Icon = item.icon;
                    const active = ticketType === item.value;

                    return (
                      <button
                        key={item.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setTicketType(item.value)}
                        disabled={submitting}
                        className={`flex min-h-[44px] items-center gap-2 rounded-[9px] border px-3 py-2 text-left text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${focusRing} ${
                          active
                            ? "border-accent/50 bg-accentsoft text-[var(--pv-dashboard-accent-strong)]"
                            : "border-line bg-card text-ink2 hover:bg-card2 hover:text-ink"
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active
                              ? "text-[var(--pv-dashboard-accent-icon)]"
                              : "text-ink3"
                          }`}
                          strokeWidth={1.7}
                        />
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {selectedType ? (
                  <p className="mt-1.5 text-[10.5px] text-ink3">
                    {selectedType.hint}
                  </p>
                ) : null}
              </fieldset>

              <div>
                <label
                  htmlFor="ticket-description"
                  className="mb-1.5 block text-[11.5px] font-semibold text-ink2"
                >
                  Description
                </label>
                <textarea
                  id="ticket-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={MAX_DESCRIPTION}
                  rows={6}
                  placeholder="What happened? If it is a bug, add the steps to reproduce it and what you expected to happen."
                  disabled={submitting}
                  className={`${inputSoft} h-auto min-h-[132px] resize-y py-2.5 text-[13px] leading-relaxed disabled:cursor-not-allowed disabled:opacity-60`}
                />
                <p className="mt-1 text-right text-[10px] tabular-nums text-ink3">
                  {description.length}/{MAX_DESCRIPTION}
                </p>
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

              <div className="flex flex-col-reverse gap-2 border-t border-linesoft pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[10.5px] leading-relaxed text-ink3">
                  Only one open ticket is allowed at a time.
                </p>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTitle("");
                      setTicketType("Bug");
                      setDescription("");
                      setError("");
                    }}
                    disabled={submitting}
                    className={`${btnGhost} h-10`}
                  >
                    Clear
                  </button>

                  <button
                    type="submit"
                    disabled={submitting}
                    className={`${btnPrimary} h-10`}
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
      </div>
    </div>
  );
}
