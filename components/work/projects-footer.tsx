"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  ArrowUpRight,
  Box,
  Check,
  Clock,
  Copy,
  Layers,
  Mail,
  Radio,
  Send,
  Sparkles,
} from "lucide-react";
import { T } from "@/components/site-language";
import type { SocialLink } from "@/lib/validators/schemas";

const PROJECT_TYPES = [
  {
    id: "fullstack",
    label: "Full-Stack Product",
    icon: Layers,
    note: "End-to-end Next.js, Node & database architecture.",
  },
  {
    id: "3d",
    label: "3D / Interactive Web",
    icon: Box,
    note: "Three.js, R3F & tactile motion systems.",
  },
  {
    id: "realtime",
    label: "Real-Time System",
    icon: Radio,
    note: "WebSockets, WebRTC rooms & live multiplayer.",
  },
  {
    id: "role",
    label: "Role / Hackathon",
    icon: Sparkles,
    note: "Engineering roles, judging, or mentoring.",
  },
] as const;

const SCOPES = [
  { id: "sprint", label: "Quick Sprint" },
  { id: "launch", label: "Full Launch" },
  { id: "ongoing", label: "Ongoing / Role" },
] as const;

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "HackShastra", href: "/hackshastra" },
  { label: "Hackathons", href: "/hackathons" },
  { label: "Contact", href: "/contact" },
];

function formatIndiaTime() {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

export default function ProjectsFooter({
  email,
  location,
  projectCount,
  socials,
}: {
  email: string;
  location: string;
  projectCount: number;
  socials: SocialLink[];
}) {
  const cardRef = useRef<HTMLElement>(null);
  const [selectedType, setSelectedType] =
    useState<(typeof PROJECT_TYPES)[number]["id"]>("fullstack");
  const [selectedScope, setSelectedScope] =
    useState<(typeof SCOPES)[number]["id"]>("launch");
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [istTime, setIstTime] = useState<string>("");

  useEffect(() => {
    setIstTime(formatIndiaTime());
    const id = setInterval(() => setIstTime(formatIndiaTime()), 30_000);
    return () => clearInterval(id);
  }, []);

  const activeType =
    PROJECT_TYPES.find((item) => item.id === selectedType) ?? PROJECT_TYPES[0];
  const activeScope =
    SCOPES.find((item) => item.id === selectedScope) ?? SCOPES[0];

  const mailSubject = encodeURIComponent(
    `${activeType.label} — ${activeScope.label}`,
  );
  const mailBody = encodeURIComponent(
    `Hi Tanmay,\n\nI'd love to discuss a ${activeType.label} (${activeScope.label}).\n\nHere's a quick overview:\n`,
  );
  const mailtoHref = `mailto:${email}?subject=${mailSubject}&body=${mailBody}`;

  function handlePointerMove(event: React.PointerEvent<HTMLElement>) {
    if (event.pointerType === "touch") return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--fx", `${event.clientX - rect.left}px`);
    el.style.setProperty("--fy", `${event.clientY - rect.top}px`);
    el.dataset.spot = "true";
  }

  function handlePointerLeave() {
    if (cardRef.current) cardRef.current.dataset.spot = "false";
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const featuredSocials = socials
    .filter((item) => /^https?:\/\//i.test(item.href))
    .slice(0, 4);

  return (
    <footer
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="group/footer relative mx-auto max-w-[1440px] overflow-hidden rounded-2xl border border-[#f5cf95]/25 bg-gradient-to-br from-[#8f2424] via-[#a52e2b] to-[#741b1d] text-[#fffaf7] shadow-[0_28px_60px_-28px_rgba(116,27,29,0.58)] [--work-focus:#f5cf95]"
    >
      {/* Blueprint drafting grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255, 250, 241, 0.11) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 250, 241, 0.11) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      {/* Interactive cursor spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-data-[spot=true]/footer:opacity-100"
        style={{
          background:
            "radial-gradient(520px circle at var(--fx, 50%) var(--fy, 50%), rgba(245, 207, 149, 0.22), transparent 64%)",
        }}
      />

      <div className="relative z-10 px-6 py-8 sm:px-10 sm:py-10 lg:px-12 lg:py-12">
        {/* Top studio status strip */}
        <div
          data-work-reveal
          className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-5"
        >
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="inline-flex items-center gap-2.5 font-mono text-[10px] tracking-[0.16em] text-[#fce8df] uppercase">
              <span
                className="h-2 w-2 rounded-full bg-[#f5cf95] shadow-[0_0_10px_#f5cf95]"
                aria-hidden="true"
              />
              Open for collaborations
            </span>
            <span className="hidden h-3 w-px bg-white/20 sm:inline-block" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.1em] text-[#fce8df]/80">
              <Clock size={11} className="text-[#f5cf95]" aria-hidden="true" />
              <span>{location}</span>
              {istTime && <span>· {istTime} IST</span>}
            </span>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-white/20 bg-white/8 px-4 font-mono text-[10px] tracking-[0.12em] text-[#fce8df] uppercase transition-all hover:border-[#f5cf95]/65 hover:bg-white/15 hover:text-[#fffaf7] active:scale-95 sm:min-h-9 sm:px-3.5"
          >
            Back to top
            <ArrowUp size={12} aria-hidden="true" />
          </button>
        </div>

        {/* Main 2-column interactive pitch desk */}
        <div className="mt-8 grid items-center gap-9 lg:mt-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          {/* Left: Editorial headline + direct email copy + socials */}
          <div data-work-reveal className="min-w-0">
            <h2 className="font-display m-0 text-[clamp(2.35rem,min(4.3vw,7svh),4.2rem)] leading-[1.02] font-extrabold tracking-[-0.05em] text-[#fffaf7]">
              <T>There’s room for</T>
              <br />
              <span className="text-[#f5cf95]">
                <T>your idea, too.</T>
              </span>
            </h2>
            <p className="mt-4 mb-0 max-w-[48ch] text-sm leading-[1.78] text-[#fce8df]/90 sm:text-[15px]">
              Pick what you’re building on the right to sketch a quick brief, or
              reach out directly. I reply fastest to thoughtful notes and clear
              problems.
            </p>

            {/* One-click copy email */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={copyEmail}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full border border-white/25 bg-black/15 px-4 py-2 font-mono text-xs text-[#fffaf7] backdrop-blur-xs transition-all hover:border-[#f5cf95] hover:bg-black/25"
              >
                {copiedEmail ? (
                  <Check size={14} className="text-[#f5cf95]" aria-hidden="true" />
                ) : (
                  <Copy size={13} className="text-[#f5cf95]" aria-hidden="true" />
                )}
                <span>{copiedEmail ? "Email copied to clipboard" : email}</span>
              </button>
              <Link
                data-work-link
                href="/about"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-xs font-medium text-[#fce8df] transition-colors hover:border-[#f5cf95] hover:text-[#fffaf7]"
              >
                <span>About & experience</span>
                <ArrowUpRight data-work-arrow size={14} aria-hidden="true" />
              </Link>
            </div>

            {featuredSocials.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-2">
                {featuredSocials.map((social) => (
                  <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-white/15 bg-white/6 px-3 font-mono text-[10px] tracking-[0.06em] text-[#fce8df]/90 transition-colors hover:border-[#f5cf95]/60 hover:bg-white/14 hover:text-[#fffaf7]"
                  >
                    <span>{social.label || social.handle}</span>
                    <ArrowUpRight size={11} aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Right: Tactile Ivory Interactive Brief Builder */}
          <div
            data-work-reveal
            className="rounded-2xl border border-[#fffdf8] bg-[#fffaf1] p-5 text-[#361e22] shadow-[0_24px_50px_-24px_rgba(42,10,12,0.55)] sm:p-6"
          >
            <div className="flex items-center justify-between gap-3 border-b border-dashed border-[#72554e]/25 pb-3.5">
              <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[#a52e2b] uppercase">
                Quick project brief
              </span>
              <span className="font-mono text-[10px] text-[#72554e]">
                {String(projectCount).padStart(2, "0")} shipped · next up
              </span>
            </div>

            <div className="mt-4">
              <p className="m-0 mb-2.5 text-[11px] font-medium text-[#72554e]">
                1. What are we building?
              </p>
              <div
                className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                role="group"
                aria-label="Choose project type"
              >
                {PROJECT_TYPES.map((item) => {
                  const Icon = item.icon;
                  const active = selectedType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedType(item.id)}
                      className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-all active:scale-[0.98] ${
                        active
                          ? "border-[#a52e2b] bg-[#a52e2b] text-[#fffaf7] shadow-xs"
                          : "border-[#72554e]/20 bg-[#f7eee2]/65 text-[#361e22] hover:border-[#a52e2b]/50 hover:bg-[#f7eee2]"
                      }`}
                    >
                      <Icon
                        size={14}
                        className={active ? "text-[#f5cf95]" : "text-[#a52e2b]"}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4">
              <p className="m-0 mb-2.5 text-[11px] font-medium text-[#72554e]">
                2. Expected pace
              </p>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="Choose project pace"
              >
                {SCOPES.map((scope) => {
                  const active = selectedScope === scope.id;
                  return (
                    <button
                      key={scope.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedScope(scope.id)}
                      className={`min-h-10 cursor-pointer rounded-full border px-4 text-[11px] font-medium transition-all active:scale-95 sm:min-h-8 sm:px-3.5 ${
                        active
                          ? "border-[#361e22] bg-[#361e22] text-[#fffaf7]"
                          : "border-[#72554e]/25 bg-white/80 text-[#613d38] hover:border-[#a52e2b] hover:text-[#a52e2b]"
                      }`}
                    >
                      {scope.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live summary strip */}
            <div className="mt-4 rounded-xl border border-[#72554e]/15 bg-[#f7eee2]/80 px-3.5 py-2.5">
              <p className="m-0 text-xs font-medium text-[#361e22]">
                {activeType.label}{" "}
                <span className="text-[#a52e2b]">·</span> {activeScope.label}
              </p>
              <p className="mt-0.5 mb-0 text-[11px] text-[#72554e]">
                {activeType.note}
              </p>
            </div>

            {/* Interactive actions */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <Link
                data-work-link
                href="/contact"
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2.5 rounded-full bg-[#a52e2b] px-5 py-2.5 text-xs font-semibold text-[#fffaf7] shadow-sm transition-colors hover:bg-[#82211f]"
              >
                <Mail size={14} aria-hidden="true" />
                <T>Start a conversation</T>
                <ArrowUpRight data-work-arrow size={15} aria-hidden="true" />
              </Link>
              <a
                href={mailtoHref}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#72554e]/28 bg-white px-4 py-2.5 text-xs font-medium text-[#361e22] transition-colors hover:border-[#a52e2b] hover:text-[#a52e2b]"
              >
                <Send size={13} aria-hidden="true" />
                <span>Send brief</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom navigation & colophon */}
        <div
          data-work-reveal
          className="mt-9 flex flex-col justify-between gap-4 border-t border-white/15 pt-5 sm:flex-row sm:items-center"
        >
          <nav aria-label="Footer navigation">
            <ul className="m-0 flex list-none flex-wrap items-center gap-x-6 gap-y-2 p-0 text-xs text-[#fce8df]/85">
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex min-h-8 items-center transition-colors hover:text-[#f5cf95]"
                  >
                    <T>{item.label}</T>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <p className="m-0 font-mono text-[10px] tracking-[0.12em] text-[#fce8df]/70 uppercase">
            Tanmay Tiwari · Selected Work · {new Date().getFullYear()}
          </p>
        </div>
      </div>
    </footer>
  );
}
