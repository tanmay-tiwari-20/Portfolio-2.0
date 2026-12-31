import { T } from "@/components/site-language";
import { MapPin, Undo2 } from "lucide-react";
import Link from "next/link";
import localFont from "next/font/local";
import ContactTime from "@/components/contact/contact-time";
import ContactChannels from "@/components/contact/contact-channels";
import ContactLetterComposer from "@/components/contact/contact-letter-composer";
import { published, publicSettings, publicSocials, repos } from "@/lib/db";
import { resolveContactLinks } from "@/lib/contact-links";
import { contactDeliveryConfig } from "@/lib/contact-delivery";
import { DEFAULT_CONTACT_EMAIL, isContactEmail } from "@/lib/contact-letter";
import "./contact.css";
import { pageMetadata, pageGraph } from "@/lib/seo";
import SeoJsonLd from "@/components/seo-json-ld";

export const dynamic = "force-dynamic";
const handwriting = localFont({
  src: "../fonts/reenie-beanie-latin.woff2",
  variable: "--contact-script",
  display: "swap",
});
export async function generateMetadata() {
  return pageMetadata(
    "contact",
    (await publicSettings())?.contactImages?.share,
  );
}

export default async function Contact() {
  const [socials, profiles] = await Promise.all([
    publicSocials(),
    published(repos.profile),
  ]);
  const person = profiles[0];
  const name = person?.name?.trim() || "Tanmay Tiwari";
  const profileEmail = person?.email?.trim() || DEFAULT_CONTACT_EMAIL;
  const canSend =
    isContactEmail(profileEmail) && Boolean(contactDeliveryConfig());
  const email = isContactEmail(profileEmail)
    ? profileEmail
    : DEFAULT_CONTACT_EMAIL;

  return (
    <div className={`contact-page ${handwriting.variable}`}>
      <SeoJsonLd data={pageGraph("contact")} />
      <div className="contact-container">
        <div className="contact-layout">
          <section className="contact-hero" aria-labelledby="contact-title">
            <p className="contact-eyebrow" data-contact-intro>
              <span aria-hidden="true" /> <T>Contact</T>{" "}
              <i aria-hidden="true" /> {name}
            </p>
            <h1 id="contact-title" className="contact-title">
              <span data-contact-line>
                <T>Good things</T>
              </span>{" "}
              <span data-contact-line>
                <T>start with</T>
              </span>{" "}
              <em data-contact-line>
                <T>hello.</T>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 224 19"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M3 14Q80 -2 221 6Q125 4 53 17"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </em>
            </h1>
            <div className="contact-meta">
              {person?.location && (
                <span className="contact-location">
                  <MapPin size={15} aria-hidden="true" />
                  {person.location}
                </span>
              )}
              <ContactTime />
              {person?.availableForWork && (
                <span className="contact-available">
                  <T>Available for work</T>
                </span>
              )}
            </div>
          </section>

          <ContactLetterComposer
            recipient={name}
            email={email}
            canSend={canSend}
            date={new Intl.DateTimeFormat("en-GB", {
              timeZone: "Asia/Kolkata",
              day: "numeric",
              month: "short",
              year: "numeric",
            }).format(new Date())}
          />

          <aside
            className="contact-panel"
            aria-labelledby="contact-channels-title"
          >
            <h2 id="contact-channels-title" className="contact-small-label">
              <T>Other ways to reach me</T>
            </h2>
            <ContactChannels
              email={email}
              socials={resolveContactLinks(socials)}
            />
          </aside>
        </div>

        <footer className="contact-colophon">
          <p>
            <T>That’s all, folks.</T>
          </p>
          <Link href="/" prefetch={false} data-contact-action>
            <Undo2 size={17} aria-hidden="true" /> <T>Back to home</T>
          </Link>
        </footer>
      </div>
    </div>
  );
}
