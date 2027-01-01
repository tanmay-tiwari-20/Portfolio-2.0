"use client";

import { T, useText } from "@/components/site-language";
import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  Grip,
  RotateCcw,
  Shuffle,
} from "lucide-react";
import type { Project } from "@/lib/validators/schemas";
import { getOptimizedUrl } from "@/lib/cloudinary/urls";
import { getProjectArtDirection } from "@/lib/work-content";
import { useDeskInteraction } from "@/components/work/use-desk-interaction";
import WorkHeroBadges from "@/components/work/work-hero-badges";
import styles from "./desk-hero.module.css";

export default function WorkHero({ projects }: { projects: Project[] }) {
  const root = useRef<HTMLElement>(null);
  const t = useText();
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const featured = projects.filter((project) => project.featured);
  const prints = (featured.length ? featured : projects).slice(0, 4);
  useDeskInteraction(root, prints.map((project) => project.slug).join("|"));

  const activePrint = activeSlug
    ? prints.find((project) => project.slug === activeSlug) ?? null
    : null;

  return (
    <section
      ref={root}
      data-work-desk-hero
      aria-labelledby="work-title"
      className={styles.hero}
    >
      <div className="relative z-20 mx-auto w-full max-w-220 px-4 text-center sm:px-6">
        <p
          data-work-reveal="hero"
          className="mb-3 flex items-center justify-center gap-2.5 font-mono text-[10px] font-medium tracking-[0.18em] text-[#79534a] uppercase"
        >
          <span
            className="h-1.5 w-1.5 rounded-full bg-[#b82f2b]"
            aria-hidden="true"
          />{" "}
          <T>A selection from my desk</T>
        </p>
        <h1
          id="work-title"
          className="font-display m-0 text-[clamp(2.65rem,min(5.4vw,8.2svh),5.25rem)] leading-[0.98] font-extrabold tracking-[-0.055em] text-[#361e22]"
        >
          <span data-work-reveal="hero" className="block">
            <T>Ideas, out in</T>{" "}
          </span>
          <span
            data-work-reveal="hero"
            className="block text-[#b82f2b]"
          >
            <T>the open.</T>
          </span>
        </h1>
        <p
          data-work-reveal="hero"
          className="mx-auto mt-3 mb-0 max-w-[46ch] text-[13px] leading-[1.65] text-[#6d4e47] sm:text-sm"
        >
          <T>
            Games, social platforms and web applications I’ve built. Pick one
            up, move it around, and explore the work.
          </T>
        </p>

        <WorkHeroBadges projectCount={projects.length} />

        <div
          data-work-reveal="hero"
          className="mt-4 flex flex-wrap items-center justify-center gap-3"
        >
          <a
            data-work-link
            href="#project-index"
            className="inline-flex min-h-11 items-center gap-4 rounded-full bg-[#a52e2b] px-5 py-2.5 text-xs font-medium text-[#fffaf7] shadow-[0_10px_24px_-12px_rgba(165,46,43,0.65)] transition-all hover:bg-[#812221] active:scale-95"
          >
            <T>Explore all work</T>
            <ArrowDown data-work-arrow size={14} aria-hidden="true" />
          </a>
          <Link
            data-work-link
            href="/contact"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#72554e]/25 bg-[#fffaf1]/80 px-5 py-2.5 text-xs font-medium text-[#4e2f2a] backdrop-blur-xs transition-all hover:border-[#a52e2b]/60 hover:bg-[#fffaf1] hover:text-[#a52e2b] active:scale-95"
          >
            <T>Have an idea?</T>
            <ArrowUpRight data-work-arrow size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div
        data-desk-stage
        data-desk-count={prints.length}
        className={styles.stage}
        aria-label="Interactive project desk"
      >
        <span className={styles.deskMark} aria-hidden="true">
          <span>Made with</span>
          <em>curiosity.</em>
        </span>
        {prints.map((project, index) => (
          <div
            key={project.id}
            data-desk-slot
            data-desk-index={index}
            className={styles.slot}
          >
            <article
              data-desk-print
              className={styles.print}
              aria-label={`${project.title} project print`}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setActiveSlug(project.slug);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") {
                  setActiveSlug((curr) =>
                    curr === project.slug ? null : curr,
                  );
                }
              }}
              onFocus={() => setActiveSlug(project.slug)}
              onBlur={() =>
                setActiveSlug((curr) => (curr === project.slug ? null : curr))
              }
            >
              <div data-work-reveal="hero" className={styles.paper}>
                <button
                  type="button"
                  data-desk-grab
                  className={styles.imageButton}
                  aria-label={`Open ${project.title}. Drag to move its print.`}
                  aria-describedby="desk-keyboard-help"
                >
                  <span className={styles.imageFrame}>
                    <Image
                      src={getOptimizedUrl(project.cover.url, 1000)}
                      alt={
                        project.cover.alt && project.cover.alt !== project.title
                          ? project.cover.alt
                          : `Screenshot of ${project.title}`
                      }
                      fill
                      sizes="(max-width: 639px) 45vw, (max-width: 1023px) 34vw, 340px"
                      priority={index < 2}
                      draggable={false}
                      className="pointer-events-none object-cover object-top"
                    />
                  </span>
                  {project.tags.length > 0 && (
                    <span className={styles.inspectTag} aria-hidden="true">
                      <span>{project.year}</span>
                      <span>·</span>
                      <span>{project.tags.slice(0, 2).join(" / ")}</span>
                    </span>
                  )}
                  <span
                    data-desk-grip
                    className={styles.grip}
                    title={t("Drag this grip to move the print")}
                  >
                    <Grip size={15} aria-hidden="true" />
                  </span>
                </button>
                <div className={styles.caption}>
                  <Link
                    data-desk-open
                    data-work-link
                    href={`/projects/${project.slug}`}
                    className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 text-[#361e22]"
                    aria-label={`Explore ${project.title}`}
                  >
                    <span className="min-w-0">
                      <span className={styles.projectName}>
                        {getProjectArtDirection(project).shortTitle}
                      </span>
                      <span className={styles.projectCategory}>
                        {project.category} · {project.year}
                      </span>
                    </span>
                    <ArrowUpRight
                      data-work-arrow
                      size={16}
                      className="shrink-0 text-[#a52e2b]"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            </article>
          </div>
        ))}
      </div>

      <div className={styles.footer}>
        <p className="m-0 flex min-w-0 items-center gap-2 text-[11px] text-[#6d4e47]">
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${
              activePrint ? "bg-[#a52e2b]" : "bg-[#a52e2b]/65"
            }`}
            aria-hidden="true"
          />
          {activePrint ? (
            <span className="truncate">
              <strong className="font-semibold text-[#361e22]">
                {activePrint.title}
              </strong>
              <span className="mx-1.5 text-[#a52e2b]/70">·</span>
              <span>
                {activePrint.tags.slice(0, 3).join(" / ") ||
                  activePrint.category}
              </span>
            </span>
          ) : (
            <>
              <span className="hidden sm:inline">
                Drag any print to toss it around · Click to open
              </span>
              <span className="sm:hidden">
                Drag with the grip · Tap to open
              </span>
            </>
          )}
        </p>
        {prints.length > 0 && (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              data-desk-shuffle
              className="group inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-[#72554e]/20 bg-[#fffaf1]/75 px-3.5 text-[11px] font-medium text-[#52322d] transition-all hover:border-[#a52e2b]/45 hover:bg-[#fffaf1] hover:text-[#a52e2b] active:scale-95 sm:min-h-9"
            >
              <Shuffle
                size={13}
                className="transition-transform duration-300 motion-safe:group-hover:scale-110"
                aria-hidden="true"
              />
              <span>Fan prints</span>
            </button>
            <button
              type="button"
              data-desk-reset
              className="group inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-[#72554e]/20 bg-[#fffaf1]/75 px-3.5 text-[11px] font-medium text-[#52322d] transition-all hover:border-[#a52e2b]/45 hover:bg-[#fffaf1] hover:text-[#a52e2b] active:scale-95 sm:min-h-9"
            >
              <RotateCcw
                size={13}
                className="transition-transform duration-300 motion-safe:group-hover:-rotate-90"
                aria-hidden="true"
              />
              <T>Tidy desk</T>
            </button>
          </div>
        )}
      </div>
      <p id="desk-keyboard-help" className="sr-only">
        Use arrow keys to move a focused print, or Shift and arrow keys for
        larger steps. Home or Escape returns it to its starting position. Enter
        opens the project. On a touch screen, drag the small grip to move a
        print.
      </p>
    </section>
  );
}
