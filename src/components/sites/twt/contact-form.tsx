"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { useSearchString } from "@/hooks/use-search-string";
import {
  FIELD_ORDER,
  LIMITS,
  cleanValues,
  summaryLines,
  validate,
  type EnquiryErrorCode,
  type EnquiryErrors,
  type EnquiryField,
  type EnquiryValues,
} from "@/lib/enquiry";
import { cn } from "@/lib/utils";
import { CONTACT, whatsapp } from "./content";
import { eventTypeForService } from "./services-content";
import { readTheoryPrefill } from "./theory";
import { THEMES } from "./theory-content";

const { form } = CONTACT;

type FieldName = EnquiryField;
type Errors = Partial<Record<FieldName, string>>;

/** The words for each error code the shared rules (src/lib/enquiry.ts) can return. */
function messagesFor(codes: EnquiryErrors): Errors {
  const errors: Errors = {};
  for (const field of FIELD_ORDER) {
    const code = codes[field];
    if (!code) continue;
    const words = form.fields[field].errors as Partial<Record<EnquiryErrorCode, string>>;
    errors[field] = words[code] ?? Object.values(words)[0];
  }
  return errors;
}

/** The WhatsApp message with the visitor's answers: the fallback when the enquiry cannot be sent. */
function whatsappFor(values: EnquiryValues): string {
  return whatsapp([form.messageGreeting, "", ...summaryLines(values)].join("\n"));
}

type Status =
  | { state: "idle" }
  | { state: "sending" }
  | { state: "sent" }
  | { state: "unavailable"; whatsappUrl: string };

// tap-target widens the label's touch area to 44px; a tap on a label just focuses its field.
const label =
  "tap-target text-[10px] leading-none font-medium tracking-[0.22em] text-ink-soft uppercase";
const control =
  "block w-full border-0 border-b border-ink/30 bg-transparent px-0 text-[17px] text-ink outline-none transition-colors duration-300 placeholder:text-ink-soft focus:border-ink aria-invalid:border-clay";

type FieldProps = {
  name: FieldName;
  error?: string;
  required?: boolean;
  className?: string;
  children: (props: {
    id: string;
    name: FieldName;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
    "aria-required": boolean | undefined;
    required: boolean | undefined;
  }) => React.ReactNode;
};

/** A label, its control and its error message, wired together for screen readers. */
function Field({ name, error, required, className, children }: FieldProps) {
  const id = `contact-${name}`;
  return (
    <div className={className}>
      <label htmlFor={id} className={cn(label, "block")}>
        {form.fields[name].label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {children({
        id,
        name,
        "aria-invalid": Boolean(error),
        "aria-describedby": error ? `${id}-error` : undefined,
        "aria-required": required || undefined,
        required: required || undefined,
      })}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-[13.5px] leading-[1.3] text-clay">
          {error}
        </p>
      )}
    </div>
  );
}


const statusLink =
  "tap-target mt-4 inline-block border-b border-ink-soft/70 pb-[3px] text-[10px] leading-none font-medium tracking-[0.2em] text-ink-soft uppercase transition-colors outline-none hover:border-ink hover:text-ink focus-visible:text-ink";

/**
 * The enquiry form. It checks the answers, then sends them to /api/enquiry, which emails them to the
 * studio. It says "sent" only once the server confirms delivery; otherwise nothing is claimed, and
 * the visitor is offered the same answers as a ready-made WhatsApp message.
 */
export function ContactForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>({ state: "idle" });
  // Arriving from a quiz result: the address carries the result and the answers, which start the form off.
  const search = useSearchString();
  const prefill = readTheoryPrefill(search);
  // Arriving from a service page: ?service=birthdays chooses the event type.
  const eventType =
    prefill?.eventType ?? eventTypeForService(new URLSearchParams(search).get("service")) ?? "";
  // The two prefilled fields are uncontrolled, so they start over when a prefill arrives or changes.
  const fresh = `${prefill?.themeId ?? "none"}-${eventType}`;
  const sending = status.state === "sending";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const formElement = event.currentTarget;
    const data = new FormData(formElement);
    const values = cleanValues(
      Object.fromEntries(FIELD_ORDER.map((name) => [name, String(data.get(name) ?? "")])),
    );

    const found = messagesFor(validate(values));
    setErrors(found);
    const firstInvalid = FIELD_ORDER.find((name) => found[name]);
    if (firstInvalid) {
      setStatus({ state: "idle" });
      (formElement.elements.namedItem(firstInvalid) as HTMLElement | null)?.focus();
      return;
    }

    setStatus({ state: "sending" });
    try {
      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          website: String(data.get("website") ?? ""),
          pageUrl: window.location.href,
        }),
      });
      const answer = (await response.json().catch(() => null)) as {
        ok?: boolean;
        errors?: EnquiryErrors;
      } | null;
      if (response.ok && answer?.ok) {
        formElement.reset();
        setStatus({ state: "sent" });
        return;
      }
      // The server disagreed with an answer: show it on the field instead of giving up.
      if (response.status === 400 && answer?.errors && Object.keys(answer.errors).length > 0) {
        const serverErrors = messagesFor(answer.errors);
        setErrors(serverErrors);
        setStatus({ state: "idle" });
        const first = FIELD_ORDER.find((name) => serverErrors[name]);
        if (first) (formElement.elements.namedItem(first) as HTMLElement | null)?.focus();
        return;
      }
    } catch {
      // Offline or the request failed: fall through to WhatsApp.
    }
    setStatus({ state: "unavailable", whatsappUrl: whatsappFor(values) });
  }

  /** Clears a field's error as soon as the visitor starts fixing it. */
  function onInput(event: FormEvent<HTMLFormElement>) {
    const { name } = event.target as HTMLInputElement;
    if (name in errors) setErrors((current) => ({ ...current, [name]: undefined }));
    if (status.state === "sent") setStatus({ state: "idle" });
  }

  const f = form.fields;

  return (
    <form id={form.id} noValidate onSubmit={onSubmit} onInput={onInput} className="scroll-mt-8">
      <h2 className="text-[clamp(1.75rem,2.8vw,2.75rem)] leading-[1.1] font-normal text-ink">
        {form.title}
      </h2>
      <p className="mt-4 max-w-[30rem] text-[17px] leading-[1.45] text-ink-soft">{form.intro}</p>
      {prefill && (
        <p className="mt-5 border-l-2 border-forest pl-4 text-[15.5px] leading-[1.4] text-ink">
          {form.theoryNote(THEMES[prefill.themeId].name)}
        </p>
      )}

      {/* The honeypot: hidden from people and screen readers, so only a script fills it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2">
        <Field name="name" error={errors.name} required>
          {(props) => (
            <input
              {...props}
              type="text"
              autoComplete="name"
              maxLength={LIMITS.name}
              placeholder={f.name.placeholder}
              className={cn(control, "h-11")}
            />
          )}
        </Field>

        <Field name="phone" error={errors.phone} required>
          {(props) => (
            <input
              {...props}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder={f.phone.placeholder}
              className={cn(control, "h-11")}
            />
          )}
        </Field>

        <Field key={`eventType-${fresh}`} name="eventType" error={errors.eventType} required>
          {(props) => (
            <div className="relative">
              <select
                {...props}
                defaultValue={eventType}
                className={cn(control, "h-11 appearance-none pr-7 invalid:text-ink-soft")}
              >
                <option value="" disabled>
                  {f.eventType.placeholder}
                </option>
                {f.eventType.options.map((option) => (
                  <option key={option} value={option} className="text-ink">
                    {option}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-0 size-4 -translate-y-1/2 text-ink-soft"
                strokeWidth={1.3}
                aria-hidden="true"
              />
            </div>
          )}
        </Field>

        <Field name="date" error={errors.date}>
          {(props) => (
            <input
              {...props}
              type="text"
              autoComplete="off"
              maxLength={LIMITS.date}
              placeholder={f.date.placeholder}
              className={cn(control, "h-11")}
            />
          )}
        </Field>

        <Field name="guests" error={errors.guests}>
          {(props) => (
            <input
              {...props}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder={f.guests.placeholder}
              className={cn(control, "h-11")}
            />
          )}
        </Field>

        <Field name="venue" error={errors.venue}>
          {(props) => (
            <input
              {...props}
              type="text"
              autoComplete="off"
              maxLength={LIMITS.venue}
              placeholder={f.venue.placeholder}
              className={cn(control, "h-11")}
            />
          )}
        </Field>

        <Field
          key={`details-${fresh}`}
          name="details"
          error={errors.details}
          className="sm:col-span-2"
        >
          {(props) => (
            <textarea
              {...props}
              defaultValue={prefill?.details}
              rows={4}
              maxLength={LIMITS.details}
              placeholder={f.details.placeholder}
              className={cn(control, "resize-y py-3 leading-[1.5]")}
            />
          )}
        </Field>
      </div>

      <div className="mt-10 flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-7">
        <button
          type="submit"
          disabled={sending}
          aria-disabled={sending}
          className="group inline-flex h-[46px] items-center gap-2.5 bg-forest px-[30px] text-[15px] leading-none tracking-[0.02em] text-cream transition-colors duration-300 outline-none hover:bg-[#3b4936] focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory disabled:cursor-wait disabled:opacity-70"
        >
          {sending ? form.sendingLabel : form.submitLabel}
          <ArrowRight
            className="size-[13px] transition-transform duration-300 group-hover:translate-x-0.5"
            strokeWidth={1.3}
            aria-hidden="true"
          />
        </button>
        <p className="max-w-[20rem] text-[13.5px] leading-[1.4] text-ink-soft">
          {form.privacyNote} {form.requiredNote}
        </p>
      </div>

      <div role="status" aria-live="polite">
        {status.state === "sent" && (
          <div className="mt-8 border-t border-line pt-6">
            <p className="text-[22px] leading-[1.15] text-ink italic">{form.sent.title}</p>
            <p className="mt-2 max-w-[30rem] text-[15.5px] leading-[1.45] text-ink-soft">
              {form.sent.body}
            </p>
            <p className="mt-4 text-[15.5px] leading-[1.45] text-ink-soft">
              {form.sent.whatsappNote}{" "}
              <a
                href={whatsapp(form.messageGreeting)}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(statusLink, "mt-0 ml-1")}
              >
                {form.sent.linkLabel}
              </a>
            </p>
          </div>
        )}
        {status.state === "unavailable" && (
          <div className="mt-8 border-t border-line pt-6">
            <p className="text-[22px] leading-[1.15] text-ink italic">{form.unavailable.title}</p>
            <p className="mt-2 max-w-[30rem] text-[15.5px] leading-[1.45] text-ink-soft">
              {form.unavailable.body}
            </p>
            <div className="flex flex-wrap items-center gap-x-7">
              <a
                href={status.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={statusLink}
              >
                {form.unavailable.linkLabel}
              </a>
              <button type="submit" className={cn(statusLink, "bg-transparent")}>
                {form.unavailable.retryLabel}
              </button>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
