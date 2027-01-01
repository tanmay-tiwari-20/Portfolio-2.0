import { T } from "@/components/site-language";
import Image from "next/image";
import Link from "next/link";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { hackshastra } from "@/data/hackshastra";
import BrandLink from "./brand-link";

export default function HackShastraFooter({
  logoUrl,
}: {
  logoUrl?: string;
}) {
  return (
    <footer
      id="hs-connect"
      role="contentinfo"
      aria-labelledby="hs-connect-title"
      className="hs-footer flex min-h-svh flex-col"
    >
      <div className="hs-footer-invite flex flex-1 items-center">
        <div className="hs-shell">
          <div className="hs-mono flex flex-wrap items-center justify-between gap-4 border-b border-current/25 pb-5">
            <p className="flex items-center gap-3">
              <span className="hs-footer-stamp">05</span>
              <span className="hs-footer-kicker-pill">
                The next chapter is yours
              </span>
            </p>
            <span className="hs-footer-sticker hidden sm:inline-flex">
              A little curiosity goes a long way.
            </span>
          </div>

          <div className="hs-footer-invite-grid grid items-end gap-8 lg:grid-cols-[1.55fr_1fr] lg:gap-16">
            <div className="min-w-0">
              <h2 id="hs-connect-title" className="hs-footer-title">
                <span className="block" data-hackshastra-line>
                  <T>Find your people.</T>
                </span>
                <span className="mt-1 block" data-hackshastra-line>
                  <T>Build</T>{" "}
                  <span className="hs-footer-pill">
                    <T>what’s next.</T>
                  </span>
                </span>
              </h2>
              <p className="hs-footer-lede mt-6 max-w-md text-sm leading-relaxed sm:text-base">
                Bring an idea, a question, or just your curiosity. There’s a
                place for you in the community.
              </p>
            </div>

            <div className="hs-footer-actions min-w-0">
              <a
                href={hackshastra.community}
                target="_blank"
                rel="noopener noreferrer"
                className="hs-footer-join flex min-h-28 items-center justify-between gap-6 px-6 py-6 sm:px-8"
                data-hackshastra-link
              >
                <span className="min-w-0">
                  <span className="hs-mono mb-2 block">
                    Connect on WhatsApp
                  </span>
                  <span className="block text-xl font-semibold tracking-[-0.035em] sm:text-2xl">
                    Join the community
                  </span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </span>
                <span className="hs-footer-join-badge" aria-hidden="true">
                  <ArrowUpRight
                    size={26}
                    strokeWidth={2}
                    className="shrink-0"
                    data-hackshastra-arrow
                  />
                </span>
              </a>
              <BrandLink
                href={hackshastra.chapters}
                className="hs-footer-chapter mt-4 flex min-h-13 w-full items-center justify-between px-5 text-sm font-semibold"
              >
                Start a campus chapter
              </BrandLink>
            </div>
          </div>
        </div>
      </div>

      <div className="hs-footer-base">
        <div className="hs-shell">
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-[1.15fr_1.1fr_0.85fr]">
            <div className="hs-footer-card min-w-0 md:col-span-2 lg:col-span-1">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <a
                  href={hackshastra.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hs-footer-brand inline-flex min-h-12 items-center gap-3"
                >
                  <Image
                    src={logoUrl || hackshastra.logo}
                    alt=""
                    width={42}
                    height={42}
                    unoptimized
                    className="shrink-0 object-contain"
                  />
                  <span className="hs-brand-name">HackShastra</span>
                  <span className="sr-only">
                    {" "}
                    — official website (opens in a new tab)
                  </span>
                </a>
                <span className="hs-footer-mini-stamp">Est. Nov 2024</span>
              </div>
              <p className="mt-4 max-w-64 text-sm leading-relaxed text-[var(--hs-dim)]">
                Independent minds.
                <br />
                Something bigger, together.
              </p>
            </div>

            <div className="hs-footer-card min-w-0">
              <h3 className="hs-mono mb-3 text-[var(--hs-cream)]">
                <T>Have something in mind?</T>
              </h3>
              <BrandLink
                href={`mailto:${hackshastra.email}`}
                className="hs-footer-pill-link hs-footer-email w-full text-sm sm:text-base"
              >
                {hackshastra.email}
              </BrandLink>
              <p className="mt-3 text-xs leading-relaxed text-[var(--hs-dim)]">
                Ideas, collaborations, and a simple hello.
              </p>
            </div>

            <nav
              aria-label="HackShastra social links"
              className="hs-footer-card min-w-0"
            >
              <h3 className="hs-mono mb-3 text-[var(--hs-cream)]">
                <T>Follow along</T>
              </h3>
              <div className="flex flex-col gap-2.5">
                <BrandLink
                  href={hackshastra.instagram}
                  className="hs-footer-pill-link w-full text-sm"
                >
                  Instagram
                </BrandLink>
                <BrandLink
                  href={hackshastra.linkedin}
                  className="hs-footer-pill-link w-full text-sm"
                >
                  LinkedIn
                </BrandLink>
              </div>
            </nav>
          </div>

          <div className="hs-footer-colophon mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4 lg:flex-row lg:items-center">
            <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs leading-relaxed text-[var(--hs-dim)]">
              <span>From the portfolio of</span>
              <Link
                href="/about"
                className="hs-footer-author font-semibold text-[var(--hs-paper)]"
              >
                Tanmay Tiwari
              </Link>
              <span className="hs-footer-role-pill">
                Co-founder, HackShastra
              </span>
            </p>
            <nav
              aria-label="Continue exploring"
              className="flex flex-wrap items-center gap-2.5 text-xs"
            >
              <Link
                href="/projects/hackshastra-website"
                className="hs-footer-nav-pill inline-flex min-h-11 items-center gap-2"
                data-hackshastra-link
              >
                Website case study{" "}
                <ArrowUpRight
                  size={14}
                  aria-hidden="true"
                  data-hackshastra-arrow
                />
              </Link>
              <Link
                href="/projects"
                className="hs-footer-nav-pill inline-flex min-h-11 items-center gap-2"
                data-hackshastra-link
              >
                Selected work{" "}
                <ArrowUpRight
                  size={14}
                  aria-hidden="true"
                  data-hackshastra-arrow
                />
              </Link>
              <a
                href="#top"
                className="hs-footer-top inline-flex min-h-11 items-center gap-2"
              >
                <T>Back to top</T> <ArrowUp size={14} aria-hidden="true" />
              </a>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
}
