"use client";

import { T } from "@/components/site-language";
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Film,
  LayoutGrid,
  List,
  Search,
  X,
} from "lucide-react";
import type { Project } from "@/lib/validators/schemas";
import {
  getProjectArtDirection,
  WORK_DISCIPLINES,
  type ProjectDiscipline,
} from "@/lib/work-content";
import { exhibitionItem } from "@/lib/exhibition";
import { formatVideoDuration } from "@/lib/video-duration";
import { getOptimizedUrl } from "@/lib/cloudinary/urls";
import { ProjectLinks } from "@/components/work/project-primitives";
import { TechMark } from "@/components/work/project-artifacts";
import WorkMotion from "@/components/work/work-motion";

function HoverMediaPrint({
  project,
  viewport,
  sizes,
}: {
  project: Project;
  viewport: "wide" | "split";
  sizes: string;
}) {
  const exhibit = useMemo(() => exhibitionItem(project), [project]);
  const [hovering, setHovering] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hasVideo = Boolean(exhibit.video);

  function activate() {
    if (!hasVideo) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setHovering(true);
    requestAnimationFrame(() => {
      void videoRef.current?.play().catch(() => {});
    });
  }

  function deactivate() {
    setHovering(false);
    setVideoReady(false);
    const el = videoRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
  }

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-[#361e22]/12 bg-[#fffaf1] p-2 shadow-[0_2px_4px_rgba(54,30,34,0.04),0_18px_40px_-20px_rgba(54,30,34,0.28)] transition-[border-color,box-shadow] duration-300 group-hover:border-[#a52e2b]/35 group-hover:shadow-[0_4px_10px_rgba(54,30,34,0.06),0_28px_54px_-22px_rgba(54,30,34,0.36)] sm:p-2.5"
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") activate();
      }}
      onPointerLeave={deactivate}
      onFocus={() => {
        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
          activate();
        }
      }}
      onBlur={deactivate}
    >
      <div
        data-work-image=""
        data-work-viewport={viewport}
        className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#221417] ring-1 ring-[#361e22]/10"
      >
        <div
          data-work-image-inner
          className="relative h-full w-full transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.03]"
        >
          <Image
            src={getOptimizedUrl(project.cover.url, 1600)}
            alt={
              project.cover.alt && project.cover.alt !== project.title
                ? project.cover.alt
                : `Screenshot of ${project.title}`
            }
            fill
            sizes={sizes}
            className="object-cover object-top"
          />
        </div>
        {hasVideo && (
          <>
            <span
              className="pointer-events-none absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#fffaf7]/20 bg-[#221316]/82 px-3 py-1 font-mono text-[10px] tracking-wider text-[#fffaf7] shadow-sm backdrop-blur-md"
              aria-hidden="true"
            >
              <Film size={11} className="text-[#edbd83]" />
              <span>
                {hovering ? "Playing preview" : exhibit.label || "Motion preview"}
              </span>
              {exhibit.duration !== undefined && (
                <span className="text-[#f0d0c4]">
                  · {formatVideoDuration(exhibit.duration)}
                </span>
              )}
            </span>
            {hovering && (
              <div
                className="pointer-events-none absolute inset-0 z-[5] overflow-hidden bg-[#1a1214] transition-opacity duration-300"
                style={{ opacity: videoReady ? 1 : 0 }}
                aria-hidden="true"
              >
                <video
                  ref={videoRef}
                  src={exhibit.video}
                  muted
                  loop
                  playsInline
                  autoPlay
                  onCanPlay={() => setVideoReady(true)}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
          </>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 px-2.5 pt-2.5 pb-1">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="h-2 w-2 shrink-0 rounded-full bg-[#a52e2b]/80 transition-transform duration-300 group-hover:scale-125"
            aria-hidden="true"
          />
          <span className="truncate text-xs font-semibold tracking-[-0.01em] text-[#361e22]">
            {project.cover.alt || project.title}
          </span>
          <span
            className="hidden text-[#72554e]/45 sm:inline"
            aria-hidden="true"
          >
            /
          </span>
          <span className="hidden truncate text-[11px] text-[#72554e] sm:inline">
            {project.category}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <span className="font-mono text-[10px] tracking-wider text-[#72554e]">
            {project.year}
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#72554e]/20 bg-[#f7eee2] text-[#a52e2b] transition-all duration-300 group-hover:border-[#a52e2b] group-hover:bg-[#a52e2b] group-hover:text-[#fffaf7]">
            <ArrowUpRight data-work-arrow size={15} aria-hidden="true" />
          </span>
        </div>
      </div>
    </div>
  );
}

function ProjectEntry({ project, index }: { project: Project; index: number }) {
  const art = getProjectArtDirection(project);
  const largePrint = art.layout === "cinema";
  const printFirst = index % 2 === 0;
  const href = `/projects/${project.slug}`;
  return (
    <article
      id={`work-${project.slug}`}
      aria-labelledby={`title-${project.slug}`}
      className="relative grid scroll-mt-8 items-center gap-8 border-b border-dashed border-[#72554e40] py-12 last:border-b-0 lg:grid-cols-12 lg:gap-12 lg:py-[clamp(44px,7svh,84px)]"
    >
      <div
        data-work-reveal
        className={`min-w-0 ${largePrint ? "lg:col-span-4" : "lg:col-span-5"} ${printFirst ? "lg:order-2" : ""}`}
      >
        <p className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] font-medium tracking-[0.12em] text-[#72554e] uppercase">
          <span className="border border-[#a52e2b]/35 px-2 py-1 font-mono text-[#a52e2b]">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span>{project.category}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-[#613d38]">{project.year}</span>
        </p>
        <h3
          id={`title-${project.slug}`}
          aria-label={project.title}
          className="font-display m-0 text-[clamp(2.2rem,min(3.9vw,6.8svh),3.8rem)] leading-[1.04] font-bold tracking-[-0.05em] text-[#361e22]"
        >
          <Link
            data-work-link
            href={href}
            className="inline-flex max-w-full items-start gap-3 transition-colors hover:text-[#a52e2b]"
          >
            <span className="min-w-0 break-words">{art.shortTitle}</span>
            <ArrowUpRight
              data-work-arrow
              className="mt-[0.2em] h-[0.55em] w-[0.55em] shrink-0 text-[#a52e2b]"
              aria-hidden="true"
            />
          </Link>
        </h3>
        <div
          className={
            art.layout === "studio"
              ? "work-note mt-6 px-5 py-4"
              : "mt-5 border-l-2 border-[#b82f2b]/35 pl-4"
          }
        >
          <p className="m-0 font-[Georgia,serif] text-[clamp(1.3rem,2vw,1.75rem)] leading-[1.3] italic text-[#a52e2b]">
            {art.statement}
          </p>
        </div>
        <p className="mt-5 mb-0 max-w-[43ch] text-[14px] leading-[1.8] text-[#72554e]">
          {art.summary}
        </p>
        <div className="mt-5 flex flex-wrap gap-1.5 border-t border-[#72554e30] pt-4">
          {project.tags.slice(0, 5).map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#72554e]/20 bg-[#fffaf1]/80 px-2.5 py-1 text-[11px] font-medium text-[#613d38]"
            >
              <TechMark tag={tag} className="text-[#a52e2b]" />
              <span>{tag}</span>
            </span>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1">
          <Link
            data-work-link
            href={href}
            className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-[#a52e2b] underline decoration-[#a52e2b]/30 underline-offset-4 transition-colors hover:text-[#682722]"
          >
            Explore {art.shortTitle}
            <ArrowUpRight data-work-arrow size={14} aria-hidden="true" />
          </Link>
          <ProjectLinks project={project} compact />
        </div>
      </div>
      <div
        className={`min-w-0 py-2 ${largePrint ? "lg:col-span-8" : "lg:col-span-7"} ${printFirst ? "lg:order-1" : ""}`}
      >
        <Link
          data-work-link
          href={href}
          aria-label={`Explore the ${project.title} project`}
          className="group relative block transition-transform duration-300 ease-out motion-safe:hover:-translate-y-1"
        >
          <HoverMediaPrint
            project={project}
            viewport={largePrint ? "wide" : "split"}
            sizes="(max-width: 1023px) 92vw, (max-width: 1600px) 58vw, 880px"
          />
        </Link>
      </div>
    </article>
  );
}

function ProjectLedgerView({
  projects,
  allProjects,
}: {
  projects: Project[];
  allProjects: Project[];
}) {
  const [hovered, setHovered] = useState<Project | null>(null);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const activePreview = hovered;
  const activeExhibit = useMemo(
    () => (activePreview ? exhibitionItem(activePreview) : null),
    [activePreview],
  );

  return (
    <div
      ref={containerRef}
      className="relative mt-6"
      onPointerMove={(event) => {
        if (event.pointerType === "touch") return;
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        setCursor({
          x: Math.min(rect.width - 330, Math.max(16, event.clientX - rect.left + 28)),
          y: Math.max(8, event.clientY - rect.top - 110),
        });
      }}
      onPointerLeave={() => setHovered(null)}
    >
      <div className="work-sheet overflow-hidden rounded-sm">
        <div className="hidden grid-cols-[4rem_1.4fr_1fr_1.2fr_4.5rem_2.5rem] items-center gap-4 border-b border-[#72554e]/25 bg-[#f7eee2]/75 px-6 py-3 font-mono text-[10px] tracking-[0.14em] text-[#72554e] uppercase md:grid">
          <span>No.</span>
          <span>Project</span>
          <span>Discipline</span>
          <span>Primary stack</span>
          <span className="text-right">Year</span>
          <span className="sr-only">Open</span>
        </div>
        <ul className="m-0 list-none divide-y divide-dashed divide-[#72554e]/25 p-0">
          {projects.map((project) => {
            const index = allProjects.indexOf(project);
            const art = getProjectArtDirection(project);
            const exhibit = exhibitionItem(project);
            const isHovered = hovered?.id === project.id;
            return (
              <li key={project.id}>
                <Link
                  href={`/projects/${project.slug}`}
                  onPointerEnter={(event) => {
                    if (event.pointerType !== "touch") setHovered(project);
                  }}
                  onFocus={() => setHovered(project)}
                  onBlur={() => setHovered(null)}
                  className={`group grid grid-cols-[2.75rem_1fr_auto] items-center gap-3 px-4 py-4 transition-colors sm:px-6 md:grid-cols-[4rem_1.4fr_1fr_1.2fr_4.5rem_2.5rem] md:gap-4 md:py-5 ${
                    isHovered ? "bg-[#f6eadc]" : "hover:bg-[#f6eadc]/70"
                  }`}
                >
                  <span className="font-mono text-xs text-[#a52e2b]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <span className="font-display block truncate text-lg font-semibold tracking-[-0.04em] text-[#361e22] transition-colors group-hover:text-[#a52e2b] sm:text-xl">
                      {art.shortTitle}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-[#72554e] md:hidden">
                      {project.category} · {project.year}
                    </span>
                  </div>
                  <span className="hidden truncate text-xs text-[#72554e] md:block">
                    {project.category}
                  </span>
                  <div className="hidden flex-wrap items-center gap-1.5 md:flex">
                    {project.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full border border-[#72554e]/20 bg-[#fffaf1] px-2 py-0.5 text-[10px] font-medium text-[#613d38]"
                      >
                        <TechMark tag={tag} className="h-3 w-3 text-[#a52e2b]" />
                        <span>{tag}</span>
                      </span>
                    ))}
                    {exhibit.video && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#361e22] px-2 py-0.5 font-mono text-[9px] text-[#edbd83]">
                        <Film size={9} aria-hidden="true" /> Demo
                      </span>
                    )}
                  </div>
                  <span className="hidden text-right font-[Georgia,serif] text-sm italic text-[#79534a] md:block">
                    {project.year}
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center justify-self-end rounded-full border border-[#72554e]/20 bg-[#fffaf1] text-[#a52e2b] transition-all group-hover:border-[#a52e2b] group-hover:bg-[#a52e2b] group-hover:text-[#fffaf7]">
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {activePreview && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-30 hidden w-[320px] transition-transform duration-150 ease-out lg:block"
          style={{
            transform: `translate3d(${cursor.x}px, ${cursor.y}px, 0)`,
            top: 0,
            left: 0,
          }}
        >
          <div className="work-print overflow-hidden shadow-[0_24px_52px_-20px_#361e2299]">
            <div className="relative aspect-video w-full overflow-hidden rounded-[10px] bg-[#1f1719]">
              {activeExhibit?.video ? (
                <video
                  key={activeExhibit.video}
                  src={activeExhibit.video}
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="h-full w-full object-cover"
                />
              ) : (
                <Image
                  src={getOptimizedUrl(activePreview.cover.url, 800)}
                  alt=""
                  fill
                  sizes="320px"
                  className="object-cover object-top"
                />
              )}
            </div>
            <div className="flex items-center justify-between gap-2 px-1.5 pt-2 pb-1 text-[10px] text-[#72554e]">
              <span className="truncate font-semibold text-[#361e22]">
                {activePreview.title}
              </span>
              <span className="shrink-0 font-mono text-[9px] text-[#a52e2b]">
                {activePreview.year}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProjectGallery({ projects }: { projects: Project[] }) {
  const [viewMode, setViewMode] = useState<"showcase" | "ledger">("showcase");
  const [selectedDiscipline, setSelectedDiscipline] =
    useState<ProjectDiscipline>("all");
  const [selectedTag, setSelectedTag] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const disciplineCounts = useMemo(() => {
    const counts: Record<ProjectDiscipline, number> = {
      all: projects.length,
      "3d": 0,
      realtime: 0,
      fullstack: 0,
      community: 0,
    };
    for (const project of projects) {
      const discipline = getProjectArtDirection(project).discipline;
      counts[discipline] += 1;
    }
    return counts;
  }, [projects]);

  const tags = useMemo(
    () =>
      Array.from(new Set(projects.flatMap((project) => project.tags))).sort(
        (a, b) => a.localeCompare(b),
      ),
    [projects],
  );

  const visible = useMemo(
    () =>
      projects.filter((project) => {
        const discipline = getProjectArtDirection(project).discipline;
        const matchesDiscipline =
          selectedDiscipline === "all" || discipline === selectedDiscipline;
        const matchesTag = !selectedTag || project.tags.includes(selectedTag);
        const matchesQuery = [
          project.title,
          project.description,
          project.category,
          ...project.tags,
        ]
          .join(" ")
          .toLowerCase()
          .includes(searchQuery.trim().toLowerCase());
        return matchesDiscipline && matchesTag && matchesQuery;
      }),
    [projects, searchQuery, selectedDiscipline, selectedTag],
  );

  const filtered = Boolean(
    selectedDiscipline !== "all" || selectedTag || searchQuery,
  );

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      window.dispatchEvent(new Event("portfolio:layout-change"));
    });
    return () => cancelAnimationFrame(frame);
  }, [viewMode, selectedDiscipline, selectedTag, searchQuery]);

  return (
    <section
      id="project-index"
      aria-label="Explore projects"
      className="work-desk-surface scroll-mt-4 px-5 pt-7 pb-8 sm:px-9 lg:px-14"
    >
      <div className="mx-auto max-w-[1440px]">
        <span className="work-folio-tab ml-4">Project index</span>
        <div className="work-sheet flex flex-col gap-5 px-5 py-5 sm:px-7">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div>
              <h2 className="font-display m-0 text-[clamp(1.6rem,2.5vw,2.15rem)] font-extrabold tracking-[-0.045em] text-[#361e22]">
                <T>Explore the</T>{" "}
                <span className="text-[#a52e2b]">
                  <T>projects.</T>
                </span>
              </h2>
              <p
                className="mt-1 mb-0 text-[11px] text-[#72554e]"
                aria-live="polite"
                aria-atomic="true"
              >
                {visible.length} {visible.length === 1 ? "project" : "projects"}{" "}
                to explore
              </p>
            </div>
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <div
                className="inline-flex rounded-full border border-[#72554e]/25 bg-[#f3e9dd]/80 p-1"
                role="group"
                aria-label="Project layout view"
              >
                <button
                  type="button"
                  aria-pressed={viewMode === "showcase"}
                  onClick={() => setViewMode("showcase")}
                  className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-medium transition-all active:scale-95 sm:min-h-9 sm:px-3.5 ${
                    viewMode === "showcase"
                      ? "bg-[#361e22] text-[#fffaf7]"
                      : "text-[#613d38] hover:text-[#a52e2b]"
                  }`}
                >
                  <LayoutGrid size={13} aria-hidden="true" />
                  <span>Prints</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === "ledger"}
                  onClick={() => setViewMode("ledger")}
                  className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-medium transition-all active:scale-95 sm:min-h-9 sm:px-3.5 ${
                    viewMode === "ledger"
                      ? "bg-[#361e22] text-[#fffaf7]"
                      : "text-[#613d38] hover:text-[#a52e2b]"
                  }`}
                >
                  <List size={13} aria-hidden="true" />
                  <span>Ledger</span>
                </button>
              </div>
              <div className="relative min-w-0 sm:w-56">
                <Search
                  size={15}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#886960]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  aria-label="Search projects"
                  placeholder="Find a project or tool"
                  className="min-h-11 w-full rounded-sm border border-[#72554e]/25 bg-[#f3e9dd]/60 py-2 pr-8 pl-9 text-xs text-[#361e22] placeholder:text-[#72554e] focus:border-[#a52e2b]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute top-0 right-0 flex h-11 w-9 cursor-pointer items-center justify-center text-[#72554e]"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              <select
                aria-label="Filter by technology or topic"
                value={selectedTag}
                onChange={(event) => setSelectedTag(event.target.value)}
                className="min-h-11 min-w-0 rounded-sm border border-[#72554e]/25 bg-[#fffaf1] px-3 text-xs text-[#613d38] sm:max-w-48"
              >
                <option value="">All technologies</option>
                {tags.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            className="work-scroll-row -mx-1 flex items-center gap-2 overflow-x-auto border-t border-dashed border-[#72554e]/25 px-1 pt-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
            role="group"
            aria-label="Filter by discipline"
          >
            {WORK_DISCIPLINES.map((discipline) => {
              const count = disciplineCounts[discipline.id];
              if (discipline.id !== "all" && count === 0) return null;
              const active = selectedDiscipline === discipline.id;
              return (
                <button
                  key={discipline.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedDiscipline(discipline.id)}
                  className={`inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-xs font-medium transition-all active:scale-95 sm:min-h-9 sm:px-3.5 ${
                    active
                      ? "border-[#a52e2b] bg-[#a52e2b] text-[#fffaf7]"
                      : "border-[#72554e]/25 bg-[#f7eee2]/70 text-[#613d38] hover:border-[#a52e2b]/50 hover:text-[#a52e2b]"
                  }`}
                >
                  <span>{discipline.label}</span>
                  <span
                    className={`font-mono text-[10px] ${
                      active ? "text-[#f0d0c4]" : "text-[#72554e]"
                    }`}
                  >
                    {String(count).padStart(2, "0")}
                  </span>
                </button>
              );
            })}
            {filtered && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDiscipline("all");
                  setSelectedTag("");
                  setSearchQuery("");
                }}
                className="ml-auto inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#a52e2b] hover:bg-[#a52e2b]/10"
              >
                <X size={13} aria-hidden="true" /> Reset filters
              </button>
            )}
          </div>
        </div>

        {visible.length ? (
          viewMode === "ledger" ? (
            <ProjectLedgerView projects={visible} allProjects={projects} />
          ) : (
            <WorkMotion
              key={`${selectedDiscipline}:${selectedTag}:${searchQuery.trim()}`}
              className="min-w-0"
            >
              {visible.map((project) => (
                <ProjectEntry
                  key={project.id}
                  project={project}
                  index={projects.indexOf(project)}
                />
              ))}
            </WorkMotion>
          )
        ) : (
          <div className="py-14 sm:py-24">
            <h3 className="font-display text-3xl tracking-[-0.04em]">
              {projects.length
                ? "Nothing in this drawer."
                : "New work is on its way."}
            </h3>
            <p className="mt-4 text-sm text-[#72554e]">
              {projects.length
                ? "Try another search or reset the filters to see the collection."
                : "Come back soon to explore the next project."}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
