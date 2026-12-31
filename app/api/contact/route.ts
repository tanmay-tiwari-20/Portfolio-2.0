import { contactDeliveryConfig, deliverLetter } from "@/lib/contact-delivery";
import {
  DEFAULT_CONTACT_EMAIL,
  isContactEmail,
  isLetterId,
  normalizeLetter,
  parseLetter,
  validateLetter,
} from "@/lib/contact-letter";
import { limitLetter } from "@/lib/contact-rate-limit";
import { published, repos } from "@/lib/db";

export const runtime = "nodejs";
const maxBytes = 36 * 1024;

function reply(body: object, status = 200, headers?: HeadersInit) {
  const outputHeaders = new Headers(headers);
  outputHeaders.set("Cache-Control", "no-store");
  return Response.json(body, { status, headers: outputHeaders });
}

function sameOrigin(req: Request) {
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") return false;
  try {
    const expected = new URL(process.env.CONTACT_ORIGIN?.trim() || req.url);
    return req.headers.get("origin") === expected.origin;
  } catch {
    return false;
  }
}

async function readBody(req: Request): Promise<unknown> {
  if (!req.body || Number(req.headers.get("content-length")) > maxBytes)
    return null;
  const reader = req.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) return JSON.parse(text + decoder.decode());
      bytes += chunk.value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return reply({ code: "failed" }, 403);
  if (
    req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    return reply({ code: "failed" }, 415);

  const body = (await readBody(req)) as {
    id?: unknown;
    website?: unknown;
  } | null;
  const letter = parseLetter(body);
  if (!letter || !isLetterId(body?.id) || body?.website !== "")
    return reply({ code: "failed" }, 400);

  const errors = validateLetter(letter);
  if (Object.keys(errors).length)
    return reply({ code: "invalid", errors }, 422);

  const config = contactDeliveryConfig();
  if (!config) return reply({ code: "unavailable" }, 503);

  let retryAfter: number;
  try {
    retryAfter = await limitLetter(req);
  } catch {
    console.warn("[Contact] Rate-limit storage is unavailable.");
    return reply({ code: "unavailable" }, 503);
  }
  if (retryAfter)
    return reply({ code: "limited" }, 429, {
      "Retry-After": String(retryAfter),
    });

  try {
    const [person] = await published(repos.profile);
    const profileEmail = person?.email?.trim() ?? "";
    const recipient = isContactEmail(profileEmail)
      ? profileEmail
      : DEFAULT_CONTACT_EMAIL;
    const delivered = await deliverLetter(
      config,
      recipient,
      normalizeLetter(letter),
      body.id,
    );
    return delivered ? reply({ ok: true }) : reply({ code: "failed" }, 502);
  } catch {
    console.warn(
      "[Contact] Could not send a letter. Check mail and storage availability.",
    );
    return reply({ code: "failed" }, 502);
  }
}
