import assert from "node:assert/strict";
import Module, { createRequire } from "node:module";
import test from "node:test";
import {
  emptyLetter,
  letterLimits,
  letterMailto,
  normalizeLetter,
  validateLetter,
} from "../lib/contact-letter";

const testRequire = createRequire(import.meta.url);
const markerPath = testRequire.resolve("next/dist/compiled/server-only");
const marker = new Module(markerPath);
marker.exports = {};
marker.loaded = true;
testRequire.cache[markerPath] = marker;

const letter = {
  name: "  Sam Jones ",
  email: "sam+work@example.com",
  subject: " Let’s collaborate ",
  message: "Hello!\r\n\r\nI have a project in mind.",
};
const origin = "https://portfolio.example.com";
const id = "25d508df-01d1-4709-a86c-c69dd64a5b01";
const payload = { ...letter, id, website: "" };

test("letter validation accepts paragraphs and rejects missing, long or unsafe fields", () => {
  assert.deepEqual(validateLetter(letter), {});
  assert.equal(
    normalizeLetter(letter).message,
    "Hello!\n\nI have a project in mind.",
  );
  assert.deepEqual(Object.keys(validateLetter(emptyLetter)), [
    "name",
    "email",
    "subject",
    "message",
  ]);
  assert.ok(
    validateLetter({ ...letter, message: "📝".repeat(letterLimits.message) })
      .message,
  );
  assert.ok(
    validateLetter({ ...letter, email: "sam@example.com,other@example.com" })
      .email,
  );
  assert.ok(
    validateLetter({ ...letter, subject: "hi\r\nBcc: sam@example.com" })
      .subject,
  );
});

test("email app fallback encodes the subject and paragraphs and offers copy for long drafts", () => {
  const recipient = "desk+note@example.com";
  const { href, needsCopy } = letterMailto(recipient, {
    ...letter,
    subject: "Plans & questions?",
  });
  assert.equal(needsCopy, false);
  const draftUrl = new URL(href);
  assert.equal(draftUrl.pathname, "desk%2Bnote@example.com");
  assert.equal(draftUrl.searchParams.get("subject"), "Plans & questions?");
  assert.equal(
    draftUrl.searchParams.get("body"),
    "Hello!\r\n\r\nI have a project in mind.\r\n\r\nSam Jones · sam+work@example.com",
  );
  assert.deepEqual(
    letterMailto(recipient, { ...letter, message: "📝".repeat(1000) }),
    {
      href: "mailto:desk%2Bnote@example.com",
      needsCopy: true,
    },
  );
});

test("contact endpoint validates and throttles requests before sending to the published inbox", async (t) => {
  const keys = [
    "MONGODB_URI",
    "CONTACT_ORIGIN",
    "RESEND_API_KEY",
    "CONTACT_FROM_EMAIL",
    "VERCEL",
  ] as const;
  const old = keys.map((key) => process.env[key]);
  t.after(() => {
    keys.forEach((key, index) => {
      const value = old[index];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    });
  });
  for (const key of keys) delete process.env[key];
  process.env.CONTACT_ORIGIN = origin;

  const { POST } = await import("../app/api/contact/route");
  const { repos } = await import("../lib/db");
  t.mock.method(repos.profile, "getAll", async () => [
    { email: "published@example.com" },
  ]);

  const post = (body: object | string, headers: Record<string, string> = {}) =>
    POST(
      new Request("http://internal/api/contact", {
        method: "POST",
        headers: {
          Origin: origin,
          "Content-Type": "application/json",
          "X-Forwarded-For": "192.0.2.1",
          ...headers,
        },
        body: typeof body === "string" ? body : JSON.stringify(body),
      }),
    );

  assert.equal(
    (await post(payload, { Origin: "https://elsewhere.example" })).status,
    403,
  );
  assert.equal(
    (await post(payload, { "Sec-Fetch-Site": "cross-site" })).status,
    403,
  );
  assert.equal(
    (await post(payload, { "Content-Type": "text/plain" })).status,
    415,
  );
  assert.equal((await post("x".repeat(40_000))).status, 400);
  assert.equal((await post({ ...payload, website: "spam" })).status, 400);
  assert.equal((await post({ ...payload, id: "wrong" })).status, 400);
  const invalid = await post({ ...payload, email: "invalid" });
  assert.equal(invalid.status, 422);
  assert.equal(
    (await invalid.json()).errors.email,
    "Enter a valid email address.",
  );
  assert.equal((await post(payload)).status, 503);

  process.env.RESEND_API_KEY = "test-key";
  process.env.CONTACT_FROM_EMAIL = "letters@example.com";
  process.env.VERCEL = "1";
  const noSharedStorage = await post(payload);
  assert.equal(noSharedStorage.status, 503);
  assert.deepEqual(await noSharedStorage.json(), { code: "unavailable" });
  delete process.env.VERCEL;
  t.mock.method(Date, "now", () => Date.UTC(2026, 11, 31, 12));
  let calls = 0;
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      assert.equal(url, "https://api.resend.com/emails");
      assert.equal(
        new Headers(options.headers).get("Idempotency-Key"),
        `portfolio-contact/${id}`,
      );
      const email = JSON.parse(String(options.body));
      assert.deepEqual(email, {
        from: "Portfolio Contact <letters@example.com>",
        to: ["published@example.com"],
        reply_to: "sam+work@example.com",
        subject: "Let’s collaborate",
        text: "From: Sam Jones <sam+work@example.com>\n\nHello!\n\nI have a project in mind.",
      });
      return ++calls === 1
        ? new Response("rejected", { status: 500 })
        : Response.json({ id: "delivered" });
    },
  );

  assert.equal((await post(payload)).status, 502);
  for (let i = 0; i < 2; i++) {
    const sent = await post({ ...payload, to: "thirdparty@example.com" });
    assert.equal(sent.status, 200);
    assert.deepEqual(await sent.json(), { ok: true });
  }
  const throttled = await post(payload);
  assert.equal(throttled.status, 429);
  assert.equal(throttled.headers.get("Retry-After"), "900");
  assert.equal(calls, 3);

  for (let i = 2; i <= 8; i++) {
    assert.equal(
      (await post(payload, { "X-Forwarded-For": `192.0.2.${i}` })).status,
      200,
    );
  }
  assert.equal(
    (await post(payload, { "X-Forwarded-For": "192.0.2.90" })).status,
    429,
  );
  assert.equal(calls, 10);
});
