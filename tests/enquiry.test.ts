import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildEmail,
  cleanValues,
  deliveryAccepted,
  normalizePhone,
  toDeliveryPayload,
  validate,
} from "../src/lib/enquiry.ts";

const good = cleanValues({ name: "Ayesha", phone: "0313 7027761", eventType: "Wedding" });

test("a name, a phone number and an event type are enough", () => {
  assert.deepEqual(validate(good), {});
});

test("the three required fields are reported when missing", () => {
  assert.deepEqual(validate(cleanValues({})), {
    name: "required",
    phone: "required",
    eventType: "required",
  });
});

test("phone numbers are normalised to wa.me digits", () => {
  assert.equal(normalizePhone("0313 7027761"), "923137027761");
  assert.equal(normalizePhone("+92 313 7027761"), "923137027761");
  assert.equal(normalizePhone("313-7027761"), "923137027761");
  assert.equal(normalizePhone("0044 20 7946 0958"), "442079460958");
  assert.equal(normalizePhone("call me"), null);
  assert.equal(normalizePhone("12345"), null);
});

test("unknown event types, bad guest counts and over-long answers are rejected", () => {
  const errors = validate({
    ...good,
    eventType: "Funeral",
    guests: "lots",
    date: "x".repeat(81),
    venue: "v".repeat(141),
    details: "d".repeat(1501),
  });
  assert.deepEqual(errors, {
    eventType: "invalid",
    guests: "invalid",
    date: "tooLong",
    venue: "tooLong",
    details: "tooLong",
  });
  assert.equal(validate({ ...good, guests: "0" }).guests, "invalid");
  assert.equal(validate({ ...good, guests: "5001" }).guests, "invalid");
  assert.equal(validate({ ...good, guests: "150" }).guests, undefined);
});

test("the date is free text", () => {
  assert.deepEqual(validate({ ...good, date: "December 2026, still deciding" }), {});
});

test("answers are trimmed and control characters dropped; details keep their lines", () => {
  const values = cleanValues({ name: "  Ayesha\u0007   Khan ", details: "line one\r\nline two  " });
  assert.equal(values.name, "Ayesha Khan");
  assert.equal(values.details, "line one\nline two");
});

test("the email carries the answers and a WhatsApp reply link, with a one-line subject", () => {
  const payload = toDeliveryPayload(
    { ...good, name: "Ayesha\nKhan", details: "Garden theme" },
    { pageUrl: "https://example.com/contact", receivedAt: "2026-12-05T00:00:00.000Z" },
  );
  const email = buildEmail(payload, { from: "a@b.c", to: ["studio@example.com"] });
  assert.equal(email.subject, "New enquiry: Ayesha Khan (Wedding)");
  assert.match(email.text, /WhatsApp \/ phone: 0313 7027761/);
  assert.match(email.text, /Reply on WhatsApp: https:\/\/wa\.me\/923137027761/);
  assert.match(email.text, /Details: Garden theme/);
  assert.deepEqual(email.to, ["studio@example.com"]);
});

test("only a real acceptance counts as delivered", () => {
  assert.equal(deliveryAccepted({ ok: true, contentType: "application/json", body: '{"id":"1"}' }), true);
  assert.equal(deliveryAccepted({ ok: true, contentType: "text/plain", body: "Accepted" }), true);
  assert.equal(deliveryAccepted({ ok: false, contentType: null, body: "" }), false);
  assert.equal(deliveryAccepted({ ok: true, contentType: "text/html", body: "<html>" }), false);
  assert.equal(deliveryAccepted({ ok: true, contentType: "application/json", body: '{"ok":false}' }), false);
});
