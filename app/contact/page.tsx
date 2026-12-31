import { T } from "@/components/site-language";
import { ArrowLeft, MapPin } from "lucide-react";
import Link from "next/link";
import localFont from "next/font/local";
import ContactTime from "@/components/contact/contact-time";
import ContactChannels from "@/components/contact/contact-channels";
import ContactLetterComposer from "@/components/contact/contact-letter-composer";
import { published, publicSettings, publicSocials, repos } from "@/lib/db";
import { resolveContactLinks } from "@/lib/contact-links";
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
  const email = isContactEmail(profileEmail)
    ? profileEmail
    : DEFAULT_CONTACT_EMAIL;

  return (
    <div className={`contact-page ${handwriting.variable}`}>
      <SeoJsonLd data={pageGraph("contact")} />
      <div className="contact-container">
        <Link
          href="/"
          prefetch={false}
          className="contact-back"
          data-contact-intro
        >
          <span>
            <ArrowLeft size={17} aria-hidden="true" />
          </span>
          <T>Back to home</T>
        </Link>
        <div className="contact-layout">
          <section className="contact-hero" aria-labelledby="contact-title">
            <p className="contact-eyebrow" data-contact-intro>
              <span aria-hidden="true" /> <T>Contact</T>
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
              </em>
            </h1>
            <p className="contact-intro" data-contact-intro>
              <T>Write a note here, or find me online below.</T>
            </p>
            <div className="contact-meta">
              {person?.location && (
                <span className="contact-location">
                  <MapPin size={15} aria-hidden="true" />
                  {person.location}
                </span>
              )}
              <ContactTime />
            </div>
          </section>

          <ContactLetterComposer
            recipient={name}
            email={email}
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
            <h2 id="contact-channels-title" className="contact-channels-title">
              <T>Find me online</T>
            </h2>
            <ContactChannels
              email={email}
              socials={resolveContactLinks(socials)}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}
