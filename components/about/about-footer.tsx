"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  Mail,
} from "lucide-react";
import { T } from "@/components/site-language";
import type { AboutPageContent, SocialLink } from "@/lib/validators/schemas";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Projects", href: "/projects" },
  { label: "HackShastra", href: "/hackshastra" },
  { label: "Hackathons", href: "/hackathons" },
  { label: "Contact", href: "/contact" },
] as const;

function formatIndiaTime() {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

export default function AboutFooter({
  content,
  location,
  email,
  socials = [],
}: {
  content: AboutPageContent["contact"];
  location: string;
  email?: string;
  socials?: SocialLink[];
}) {
  const stageRef = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  const [istTime, setIstTime] = useState("");

  useEffect(() => {
    const update = () => setIstTime(formatIndiaTime());
    const init = window.setTimeout(update, 0);
    const id = window.setInterval(update, 30_000);
    return () => {
      window.clearTimeout(init);
      window.clearInterval(id);
    };
  }, []);

  const displayEmail = email || "tanmaytiwari.work@gmail.com";
  const featuredSocials = socials
    .filter((social) => social.href && !social.href.startsWith("mailto:"))
    .slice(0, 6);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(displayEmail);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = `mailto:${displayEmail}`;
    }
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handlePointerMove(event: React.PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse") return;
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--fx", `${event.clientX - rect.left}px`);
    el.style.setProperty("--fy", `${event.clientY - rect.top}px`);
    el.dataset.spot = "true";
  }

  function handlePointerLeave() {
    if (stageRef.current) stageRef.current.dataset.spot = "false";
  }

  return (
    <footer
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-labelledby="about-contact-title"
      className="relative isolate overflow-hidden border-t border-white/10 bg-[#0b0809] text-[#fffaf7]"
    >
      {/* Ambient editorial crimson & brass lighting + subtle cursor spotlight */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse at 82% 28%, rgba(185,44,43,0.16), rgba(237,189,131,0.07) 42%, transparent 72%), radial-gradient(ellipse at 12% 85%, rgba(237,189,131,0.07), transparent 55%)",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-500 [[data-spot=true]_&]:opacity-100"
        style={{
          background:
            "radial-gradient(520px circle at var(--fx, 50%) var(--fy, 50%), rgba(237,189,131,0.09), transparent 65%)",
        }}
        aria-hidden="true"
      />

      <div className="mx-auto w-[min(100%-48px,1320px)] py-16 sm:w-[min(100%-112px,1320px)] sm:py-24">
        {/* Top utility strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div className="flex flex-wrap items-center gap-3 text-[11px] tracking-[0.12em] text-[#fffaf7]/70 uppercase">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#edbd83]/30 bg-[#edbd83]/8 px-3.5 py-1.5 font-medium text-[#f6d9b1]">
              <span
                className="size-2 rounded-full bg-[#edbd83] shadow-[0_0_10px_#edbd83]"
                aria-hidden="true"
              />
              Open for collaborations
            </span>
            <span
              className="hidden h-3 w-px bg-white/15 sm:inline-block"
              aria-hidden="true"
            />
            <span className="inline-flex items-center gap-1.5 text-[#fffaf7]/60">
              <Clock size={12} className="text-[#edbd83]" aria-hidden="true" />
              <span>{location}</span>
              {istTime && <span>· {istTime} IST</span>}
            </span>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 text-[11px] font-medium tracking-[0.12em] text-[#fffaf7]/80 uppercase transition-all hover:border-[#edbd83]/50 hover:bg-[#edbd83]/10 hover:text-[#fffaf7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#edbd83]"
          >
            Back to top
            <ArrowUp size={13} aria-hidden="true" />
          </button>
        </div>

        {/* Main 2-column closing editorial stage */}
        <div className="mt-12 grid items-end gap-12 lg:mt-16 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          {/* Left: Monumental headline + direct actions */}
          <div className="min-w-0">
            <h2
              id="about-contact-title"
              data-about-heading
              className="font-display m-0 text-[clamp(3rem,7.2vw,6.75rem)] leading-[0.98] font-medium tracking-[-0.06em] text-[#fffaf7]"
            >
              {content.title}
              <br />
              <em className="font-[Georgia,serif] font-normal text-[#edbd83] italic">
                {content.accent}
              </em>
            </h2>

            <p
              data-about-reveal
              className="mt-6 mb-0 max-w-[44ch] whitespace-pre-line text-[16px] leading-[1.78] text-[#fffaf7]/72 sm:text-[17px]"
            >
              {content.body}
            </p>

            <div
              data-about-reveal
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <Link
                href="/contact"
                className="group inline-flex min-h-12 items-center gap-3 rounded-full bg-[#edbd83] px-6 py-3 text-[13px] font-semibold tracking-[0.02em] text-[#140d0e] transition-all duration-200 hover:bg-[#f5cfa0] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#edbd83]"
              >
                <span>
                  <T>Let’s talk</T>
                </span>
                <ArrowUpRight
                  size={16}
                  className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>

              <button
                type="button"
                onClick={copyEmail}
                className="inline-flex min-h-12 cursor-pointer items-center gap-2.5 rounded-full border border-white/18 bg-white/[0.04] px-5 py-3 text-[13px] font-medium text-[#fffaf7]/90 transition-all hover:border-[#edbd83]/50 hover:bg-[#edbd83]/10 hover:text-[#fffaf7] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#edbd83]"
              >
                {copied ? (
                  <Check size={14} className="text-[#edbd83]" aria-hidden="true" />
                ) : (
                  <Copy size={14} className="text-[#edbd83]" aria-hidden="true" />
                )}
                <span>{copied ? "Email copied" : displayEmail}</span>
              </button>
            </div>
          </div>

          {/* Right: Editorial navigation & social directory card */}
          <div
            data-about-reveal
            className="rounded-3xl border border-[#edbd83]/18 bg-[linear-gradient(155deg,rgba(255,250,247,0.06),rgba(18,13,14,0.9))] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.48)] sm:p-8"
          >
            <div className="grid gap-8 sm:grid-cols-2">
              <div>
                <p className="m-0 text-[11px] font-semibold tracking-[0.14em] text-[#edbd83] uppercase">
                  Explore
                </p>
                <nav
                  aria-label="Footer navigation"
                  className="mt-4 flex flex-col gap-1"
                >
                  {NAV_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group inline-flex min-h-10 items-center justify-between border-b border-white/8 py-2 text-[14px] text-[#fffaf7]/80 transition-colors hover:border-[#edbd83]/35 hover:text-[#edbd83]"
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight
                        size={14}
                        className="text-white/35 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#edbd83]"
                        aria-hidden="true"
                      />
                    </Link>
                  ))}
                </nav>
              </div>

              <div className="flex flex-col justify-between gap-6">
                <div>
                  <p className="m-0 text-[11px] font-semibold tracking-[0.14em] text-[#edbd83] uppercase">
                    Elsewhere
                  </p>
                  {featuredSocials.length > 0 ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {featuredSocials.map((social) => (
                        <a
                          key={social.id}
                          href={social.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.03] px-3.5 text-[12px] font-medium text-[#fffaf7]/80 transition-colors hover:border-[#edbd83]/50 hover:bg-[#edbd83]/10 hover:text-[#fffaf7]"
                        >
                          <span>{social.label || social.handle}</span>
                          <ArrowUpRight size={12} aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  ) : (
                    <a
                      href={`mailto:${displayEmail}`}
                      className="mt-4 inline-flex items-center gap-2 text-[13px] text-[#fffaf7]/80 hover:text-[#edbd83]"
                    >
                      <Mail size={14} className="text-[#edbd83]" aria-hidden="true" />
                      <span>{displayEmail}</span>
                    </a>
                  )}
                </div>

                <div className="border-t border-white/10 pt-4">
                  <p className="m-0 text-[12px] leading-[1.65] text-[#fffaf7]/55">
                    Building web products, organizing hackathons, and helping
                    student teams ship what matters.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom sign-off bar */}
        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-[11px] tracking-[0.12em] text-[#fffaf7]/45 uppercase">
          <span>{location}</span>
          <span>Code. Community. And what comes next.</span>
        </div>
      </div>
    </footer>
  );
}
