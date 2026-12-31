import { T } from "@/components/site-language";
import { MapPin } from "lucide-react";
import ContactMotion from "@/components/contact/contact-motion";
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
    <ContactMotion className="contact-page">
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
              </em>
            </h1>
            <p className="contact-hero-copy" data-contact-intro>
              <T>A project, a collaboration, or an idea to share.</T>
              <br />
              <T>I’d love to hear from you.</T>
            </p>
          </section>

          <ContactLetterComposer
            recipient={name}
            email={email}
            canSend={canSend}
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
          <p>{name}</p>
          {person?.location && (
            <p className="contact-location">
              <MapPin size={14} strokeWidth={1.6} aria-hidden="true" />
              {person.location}
            </p>
          )}
        </footer>
      </div>
    </ContactMotion>
  );
}
