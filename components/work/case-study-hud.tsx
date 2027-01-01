"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, GitBranch, Images, Maximize2 } from "lucide-react";
import { ProjectScreenshotTrigger } from "./project-screenshot-viewer";

export type CaseStudySectionLink = {
  id: string;
  label: string;
};

export function CaseStudyHud({
  title,
  sections,
  screenshotCount,
  coverUrl,
  liveUrl,
  githubUrl,
}: {
  title: string;
  sections: CaseStudySectionLink[];
  screenshotCount: number;
  coverUrl: string;
  liveUrl?: string;
  githubUrl?: string;
}) {
  const [activeId, setActiveId] = useState(sections[0]?.id ?? "");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const elements = sections
      .map((section) => document.getElementById(section.id))
      .filter((el): el is HTMLElement => Boolean(el));

    const observer =
      elements.length > 0 && "IntersectionObserver" in window
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries
                .filter((entry) => entry.isIntersecting)
                .sort(
                  (a, b) =>
                    a.boundingClientRect.top - b.boundingClientRect.top,
                );
              if (visible[0]?.target.id) {
                setActiveId(visible[0].target.id);
              }
            },
            { rootMargin: "-20% 0px -65% 0px", threshold: 0 },
          )
        : null;

    elements.forEach((el) => observer?.observe(el));

    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const max =
          document.documentElement.scrollHeight - window.innerHeight;
        setProgress(
          max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0,
        );
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [sections]);

  return (
    <div className="project-case-hud sticky top-3 z-30 mx-auto mb-4 w-full max-w-[1440px] px-4 sm:mb-7 sm:px-8 lg:px-14">
      <div className="project-section-index relative overflow-hidden rounded-2xl border border-[#72554e]/25 bg-[#fffaf1]/94 px-3.5 py-2 shadow-[0_14px_32px_-20px_#361e2270] backdrop-blur-md sm:rounded-full sm:px-6 sm:py-1.5">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left bg-[#a52e2b]/80 transition-transform duration-100"
          style={{ transform: `scaleX(${progress})` }}
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-x-6">
          <nav
            aria-label="On this project"
            className="work-scroll-row -mx-1 flex items-center gap-x-5 overflow-x-auto px-1 text-xs font-medium whitespace-nowrap"
          >
            {sections.map((section) => {
              const active = activeId === section.id;
              return (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  aria-current={active ? "location" : undefined}
                  className={
                    active
                      ? "shrink-0 font-semibold !text-[#a52e2b]"
                      : "shrink-0"
                  }
                >
                  {section.label}
                </a>
              );
            })}
          </nav>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <ProjectScreenshotTrigger
              imageUrl={coverUrl}
              className="project-browse-button inline-flex min-h-10 items-center gap-2 rounded-full border border-[#72554e]/20 bg-[#f6ecdf] px-3.5 text-[11px] font-medium text-[#361e22] transition-transform active:scale-95 sm:min-h-9"
              ariaLabel={`Browse screenshots of ${title}`}
            >
              <Images size={13} aria-hidden="true" />
              <span>
                {screenshotCount}{" "}
                {screenshotCount === 1 ? "screenshot" : "screenshots"}
              </span>
              <Maximize2 size={11} aria-hidden="true" />
            </ProjectScreenshotTrigger>
            {githubUrl && (
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`View ${title} source code (opens in a new tab)`}
                className="hidden min-h-10 items-center gap-1.5 rounded-full border border-[#72554e]/25 px-3 text-[11px] font-medium text-[#361e22] transition-all hover:border-[#a52e2b] hover:text-[#a52e2b] active:scale-95 md:inline-flex md:min-h-9"
              >
                <GitBranch size={13} aria-hidden="true" />
                <span>Source</span>
              </a>
            )}
            {liveUrl && (
              <a
                href={liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit ${title} live (opens in a new tab)`}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#9e302f] px-4 text-[11px] font-medium text-[#fffaf7] transition-all hover:bg-[#7d2220] active:scale-95 sm:min-h-9 sm:px-3.5"
              >
                <span>Live</span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
