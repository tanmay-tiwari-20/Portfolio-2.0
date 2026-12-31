"use client";

import { useText } from "@/components/site-language";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, Mail } from "lucide-react";
import {
  FaGithub,
  FaInstagram,
  FaLinkedinIn,
  FaXTwitter,
  FaYoutube,
  FaFacebookF,
  FaThreads,
  FaDiscord,
  FaTelegram,
  FaTiktok,
  FaDribbble,
  FaBehance,
  FaMedium,
  FaStackOverflow,
  FaLink,
} from "react-icons/fa6";
import type { ContactLink, ContactPlatform } from "@/lib/contact-links";
import { contactMailto } from "@/lib/contact-letter";

const icons = {
  github: FaGithub,
  linkedin: FaLinkedinIn,
  instagram: FaInstagram,
  x: FaXTwitter,
  youtube: FaYoutube,
  facebook: FaFacebookF,
  threads: FaThreads,
  discord: FaDiscord,
  telegram: FaTelegram,
  tiktok: FaTiktok,
  dribbble: FaDribbble,
  behance: FaBehance,
  medium: FaMedium,
  stackoverflow: FaStackOverflow,
  website: FaLink,
} satisfies Record<ContactPlatform, typeof FaGithub>;

export default function ContactChannels({
  email,
  socials,
}: {
  email?: string;
  socials: ContactLink[];
}) {
  const t = useText();
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (resetTimer.current) clearTimeout(resetTimer.current);
    };
  }, []);

  async function copyEmail() {
    if (!email) return;
    if (resetTimer.current) clearTimeout(resetTimer.current);
    try {
      await navigator.clipboard.writeText(email);
      if (mounted.current) setCopyState("copied");
    } catch {
      if (mounted.current) setCopyState("failed");
    }
    if (mounted.current)
      resetTimer.current = setTimeout(() => setCopyState("idle"), 4000);
  }

  return (
    <>
      {email && (
        <div className="contact-email-block">
          <div className="contact-email-actions">
            <a
              className="contact-email-address"
              href={contactMailto(email)}
              data-contact-action
            >
              <span className="contact-channel-icon">
                <Mail size={17} aria-hidden="true" />
              </span>
              <span className="contact-email-text">
                <small>{t("Email")}</small>
                {email.split("@")[0]}
                <wbr />@{email.split("@").slice(1).join("@")}
              </span>
            </a>
            <button
              type="button"
              className="contact-copy"
              onClick={copyEmail}
              aria-label={t(
                copyState === "copied" ? "Email copied" : "Copy email address",
              )}
              title={t(
                copyState === "copied" ? "Email copied" : "Copy email address",
              )}
            >
              {copyState === "copied" ? (
                <Check size={18} aria-hidden="true" />
              ) : (
                <Copy size={18} aria-hidden="true" />
              )}
            </button>
          </div>
          <p className="contact-copy-status" role="status">
            {copyState === "copied"
              ? t("Ready to paste.")
              : copyState === "failed"
                ? t("Couldn’t copy. Select the address above.")
                : ""}
          </p>
        </div>
      )}
      {socials.length > 0 && (
        <nav className="contact-socials" aria-label={t("Elsewhere")}>
          <ul className="contact-social-list">
            {socials.map(({ platform, label, href }) => {
              const Icon = icons[platform];
              const url = new URL(href);
              const slug = url.pathname.split("/").filter(Boolean).at(-1);
              const handle =
                platform !== "website" &&
                slug &&
                /^[\w.@-]+$/.test(slug) &&
                (platform !== "youtube" || slug.startsWith("@"))
                  ? `@${slug.replace(/^@/, "")}`
                  : url.hostname.replace(/^www\./, "");
              return (
                <li key={href}>
                  <a
                    className={`contact-social contact-social-${platform}`}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-contact-action
                    aria-label={`${label} — ${handle} — ${t("opens in a new tab")}`}
                  >
                    <span className="contact-channel-icon">
                      <Icon size={16} aria-hidden="true" />
                    </span>
                    <ArrowUpRight
                      className="contact-social-arrow"
                      size={16}
                      data-contact-arrow
                      aria-hidden="true"
                    />
                    <span className="contact-social-name">
                      {label}
                      <small>{handle}</small>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
      {!email && socials.length === 0 && (
        <p className="contact-empty">
          Contact details are being updated. Please check back soon.
        </p>
      )}
    </>
  );
}
