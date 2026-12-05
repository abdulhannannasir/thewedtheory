/**
 * The enquiry form's rules, shared by the form in the browser, the API route on the server
 * (src/app/api/enquiry/route.ts) and the unit tests (tests/enquiry.test.ts). Plain TypeScript with no
 * imports, so all three can load it. It returns error *codes*; the words shown to visitors live in
 * content.ts (CONTACT.form).
 */

export const FIELD_ORDER = [
  "name",
  "phone",
  "eventType",
  "date",
  "guests",
  "venue",
  "details",
] as const;

export type EnquiryField = (typeof FIELD_ORDER)[number];
export type EnquiryValues = Record<EnquiryField, string>;
export type EnquiryErrorCode = "required" | "invalid" | "tooLong";
export type EnquiryErrors = Partial<Record<EnquiryField, EnquiryErrorCode>>;

/**
 * Event types. The first four match the service pages (see `eventType` in services-content.ts), so
 * /contact?service=birthdays chooses "Birthday" on its own: keep those labels in step.
 */
export const EVENT_TYPES = [
  "Wedding",
  "Birthday",
  "Social event",
  "Corporate event",
  "Something else",
] as const;

/** Longest accepted answers, in characters. The form and the server enforce the same limits. */
export const LIMITS = { name: 80, date: 80, venue: 140, details: 1500 } as const;

/** The largest guest count accepted. */
export const GUESTS_MAX = 5000;

/** The short label each answer gets in the WhatsApp message and in the emailed enquiry. */
export const SUMMARY_LABELS: Record<EnquiryField, string> = {
  name: "Name",
  phone: "WhatsApp / phone",
  eventType: "Event",
  date: "Date",
  guests: "Guests",
  venue: "Venue",
  details: "Details",
};

export const emptyValues = (): EnquiryValues =>
  Object.fromEntries(FIELD_ORDER.map((field) => [field, ""])) as EnquiryValues;

/** Trims every answer, folds runs of spaces in the one-line fields and drops control characters. */
export function cleanValues(raw: Partial<Record<string, unknown>>): EnquiryValues {
  const values = emptyValues();
  for (const field of FIELD_ORDER) {
    const value = raw[field];
    if (typeof value !== "string") continue;
    const withoutControls = value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "");
    values[field] =
      field === "details"
        ? withoutControls.replace(/\r\n?/g, "\n").trim()
        : withoutControls.replace(/\s+/g, " ").trim();
  }
  return values;
}

/**
 * Turns a phone number as people type it into digits with the country code first, the form wa.me
 * wants: "0313 7027761" and "+92 313 7027761" both become "923137027761". Returns null for anything
 * that cannot be a phone number.
 */
export function normalizePhone(raw: string): string | null {
  const text = raw.trim();
  if (!/^\+?[\d\s\-().]+$/.test(text)) return null;
  const hasPlus = text.startsWith("+");
  let digits = text.replace(/\D/g, "");
  if (!hasPlus) {
    if (digits.startsWith("00")) digits = digits.slice(2);
    // Pakistani mobiles written the local way: 03xx xxxxxxx, or 3xx xxxxxxx without the zero.
    else if (/^0\d{10}$/.test(digits)) digits = `92${digits.slice(1)}`;
    else if (/^3\d{9}$/.test(digits)) digits = `92${digits}`;
  }
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

/**
 * Checks a set of (already cleaned) answers. Only the name, a number to reach the visitor and the kind
 * of event are required: everything else helps the studio but must never stand in the way. The date
 * is free text ("December 2026", "still deciding"), so only its length is checked.
 */
export function validate(values: EnquiryValues): EnquiryErrors {
  const errors: EnquiryErrors = {};

  if (!values.name) errors.name = "required";
  else if (values.name.length > LIMITS.name) errors.name = "tooLong";

  if (!values.phone) errors.phone = "required";
  else if (!normalizePhone(values.phone)) errors.phone = "invalid";

  if (!values.eventType) errors.eventType = "required";
  else if (!(EVENT_TYPES as readonly string[]).includes(values.eventType)) errors.eventType = "invalid";

  if (values.date.length > LIMITS.date) errors.date = "tooLong";

  if (values.guests) {
    const guests = Number(values.guests);
    if (!/^\d{1,5}$/.test(values.guests) || guests < 1 || guests > GUESTS_MAX) {
      errors.guests = "invalid";
    }
  }

  if (values.venue.length > LIMITS.venue) errors.venue = "tooLong";
  if (values.details.length > LIMITS.details) errors.details = "tooLong";

  return errors;
}

/** The answers the visitor gave, one "Label: value" line each, in form order. */
export function summaryLines(values: EnquiryValues): string[] {
  return FIELD_ORDER.filter((field) => values[field]).map(
    (field) => `${SUMMARY_LABELS[field]}: ${values[field]}`,
  );
}

/** What the API delivers: the answers, a link to reply on WhatsApp and a plain-text summary. */
export function toDeliveryPayload(values: EnquiryValues, meta: { pageUrl: string; receivedAt: string }) {
  const phoneDigits = normalizePhone(values.phone);
  return {
    ...values,
    phoneDigits,
    whatsappChat: phoneDigits ? `https://wa.me/${phoneDigits}` : null,
    source: "thewedtheory-website",
    pageUrl: meta.pageUrl,
    receivedAt: meta.receivedAt,
    text: summaryLines(values).join("\n"),
  };
}

export type DeliveryPayload = ReturnType<typeof toDeliveryPayload>;

/** The request body for the email service (Resend): the enquiry as a plain-text email to the studio. */
export function buildEmail(payload: DeliveryPayload, { from, to }: { from: string; to: string[] }) {
  const lines = [
    "A new enquiry came in on the website.",
    "",
    payload.text,
    "",
    ...(payload.whatsappChat ? [`Reply on WhatsApp: ${payload.whatsappChat}`] : []),
    ...(payload.pageUrl ? [`Sent from: ${payload.pageUrl}`] : []),
    `Received: ${payload.receivedAt}`,
  ];
  return {
    from,
    to,
    // One line, whatever the visitor typed.
    subject: `New enquiry: ${payload.name} (${payload.eventType})`.replace(/\s+/g, " ").slice(0, 150),
    text: lines.join("\n"),
  };
}

/**
 * Did the destination really take the enquiry? A 2xx status alone is not proof: a web app can answer
 * 200 with an error page, or `{"ok": false}`. Both count as not delivered. JSON, plain text
 * ("Accepted") and an empty body count as taken.
 */
export function deliveryAccepted(response: {
  ok: boolean;
  contentType: string | null;
  body: string;
}): boolean {
  if (!response.ok) return false;
  const looksLikeAPage =
    (response.contentType ?? "").toLowerCase().includes("text/html") ||
    /^\s*<(!doctype html|html)/i.test(response.body);
  if (looksLikeAPage) return false;
  try {
    const parsed: unknown = JSON.parse(response.body);
    if (parsed && typeof parsed === "object") {
      const { ok, success } = parsed as { ok?: unknown; success?: unknown };
      if (ok === false || success === false) return false;
    }
  } catch {
    // Not JSON: plain text such as "Accepted" is fine.
  }
  return true;
}
