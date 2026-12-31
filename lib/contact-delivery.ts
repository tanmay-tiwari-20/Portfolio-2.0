import "next/dist/compiled/server-only";
import { isContactEmail, type Letter } from "@/lib/contact-letter";

export function contactDeliveryConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.CONTACT_FROM_EMAIL?.trim();
  return apiKey && from && isContactEmail(from) ? { apiKey, from } : null;
}

export async function deliverLetter(
  config: NonNullable<ReturnType<typeof contactDeliveryConfig>>,
  recipient: string,
  letter: Letter,
  id: string,
) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `portfolio-contact/${id}`,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      from: `Portfolio Contact <${config.from}>`,
      to: [recipient],
      reply_to: letter.email,
      subject: letter.subject,
      text: `From: ${letter.name} <${letter.email}>\n\n${letter.message}`,
    }),
  });

  if (!response.ok) {
    // Provider bodies may contain the submitted personal information.
    void response.body?.cancel().catch(() => {});
    console.warn(`[Contact] Email service returned HTTP ${response.status}.`);
    return false;
  }
  const body: { id?: unknown } = await response.json();
  return typeof body.id === "string" && body.id.length > 0;
}
