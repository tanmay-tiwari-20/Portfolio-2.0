"use client";

import { T } from "@/components/site-language";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Code2,
  Globe,
  Grid2X2,
  ImageOff,
  PanelTop,
} from "lucide-react";
import { isCloudinaryImageUrl } from "@/lib/cloudinary/image-url";
import { cloudinaryLoader } from "@/lib/cloudinary/urls";
import type { ProjectTone } from "@/lib/work-content";
import styles from "./home-project-showcase.module.css";

export type ProjectShowcaseItem = {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  year: string;
  tone: ProjectTone;
  cover: {
    url: string;
    alt?: string;
    fit?: "contain" | "cover";
    position?: string;
  };
  tags: string[];
  featured: boolean;
  liveUrl?: string;
  githubUrl?: string;
};

type Props = {
  projects: ProjectShowcaseItem[];
  totalProjectCount: number;
};

type Direction = "previous" | "next";
type CoverStatus = "ready" | "error";
type Swipe = { id: number; x: number; y: number; captured: boolean };
type Selection = {
  active: number;
  previous: number | null;
  requested: number;
  direction: Direction;
  requestedDirection: Direction;
  covers: Partial<Record<number, CoverStatus>>;
};

const theaterSizes =
  "(max-width: 640px) calc(100vw - 58px), (max-width: 959px) calc(100vw - 100px), (max-width: 1344px) calc(56vw - 44px), 710px";
const gridSizes =
  "(max-width: 620px) calc(100vw - 34px), (max-width: 1344px) calc(50vw - 44px), 626px";

function projectNumber(index: number) {
  return String(index + 1).padStart(2, "0");
}

function getExternalUrl(value?: string) {
  if (!value) return undefined;

  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url;
  } catch {
    return undefined;
  }
}

function ProjectCover({
  project,
  sizes,
  loading = "lazy",
  priority,
  status,
  onSettled,
}: {
  project: ProjectShowcaseItem;
  sizes: string;
  loading?: "lazy" | "eager";
  priority?: "high" | "low";
  status: CoverStatus | undefined;
  onSettled: (status: CoverStatus) => void;
}) {
  const { url, alt, fit, position } = project.cover;
  const coverFit = fit ?? (/screenshot/i.test(url) ? "contain" : "cover");
  const description =
    alt && alt !== project.title ? alt : `Screenshot of ${project.title}`;

  return (
    <>
      <Image
        src={url}
        loader={isCloudinaryImageUrl(url) ? cloudinaryLoader : undefined}
        alt={description}
        fill
        sizes={sizes}
        loading={loading}
        fetchPriority={priority}
        className={styles.cover}
        style={{
          objectFit: coverFit,
          objectPosition: position || "center",
          visibility: status === "error" ? "hidden" : undefined,
        }}
        onLoad={(event) =>
          onSettled(event.currentTarget.naturalWidth ? "ready" : "error")
        }
        onError={() => onSettled("error")}
      />
      {status === "error" && (
        <span className={styles.coverFallback}>
          <ImageOff size={22} aria-hidden="true" />
          Preview unavailable
        </span>
      )}
    </>
  );
}

function ProjectBrowserFrame({
  project,
  children,
}: {
  project: ProjectShowcaseItem;
  children: ReactNode;
}) {
  const liveUrl = getExternalUrl(project.liveUrl);
  const address = liveUrl
    ? liveUrl.host +
      (liveUrl.pathname === "/" ? "" : liveUrl.pathname) +
      liveUrl.search +
      liveUrl.hash
    : undefined;

  return (
    <div className={styles.capture}>
      <div className={styles.browserBar}>
        <span className={styles.browserDots} aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        {liveUrl ? (
          <a
            className={styles.browserAddress}
            href={liveUrl.href}
            target="_blank"
            rel="noopener noreferrer"
            title={liveUrl.href}
            aria-label={`Open live site for ${project.title} at ${address}`}
            draggable={false}
          >
            <Globe size={14} aria-hidden="true" />
            <span className={styles.addressLabel}>{address}</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        ) : (
          <span className={styles.browserAddress}>
            <span className={styles.addressLabel}>Project preview</span>
          </span>
        )}
      </div>
      <Link
        href={`/projects/${project.slug}`}
        className={styles.previewLink}
        aria-label={`View ${project.title} project`}
        draggable={false}
      >
        <span className={styles.screenshot}>{children}</span>
      </Link>
    </div>
  );
}

function ProjectLinks({ project }: { project: ProjectShowcaseItem }) {
  const liveUrl = getExternalUrl(project.liveUrl)?.href;
  const githubUrl = getExternalUrl(project.githubUrl)?.href;

  return (
    <div className={styles.projectLinks}>
      <Link
        href={`/projects/${project.slug}`}
        className={styles.caseLink}
        aria-label={`Case study for ${project.title}`}
      >
        <T>Case study</T> <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
      {liveUrl && (
        <a
          className={styles.textLink}
          href={liveUrl}
          aria-label={`Live site for ${project.title}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <T>Live site</T> <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      )}
      {githubUrl && (
        <a
          className={styles.textLink}
          href={githubUrl}
          aria-label={`Source code for ${project.title}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Code2 size={15} aria-hidden="true" /> <T>Source code</T>
        </a>
      )}
    </div>
  );
}

function ProjectTags({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;

  return (
    <ul className={styles.tags} aria-label="Technology stack">
      {tags.map((tag, index) => (
        <li key={index}>{tag}</li>
      ))}
    </ul>
  );
}

function ProjectTheater({ projects }: { projects: ProjectShowcaseItem[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const previousButton = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const swipe = useRef<Swipe | null>(null);
  const [warmCovers, setWarmCovers] = useState(false);
  const [selection, setSelection] = useState<Selection>({
    active: 0,
    previous: null,
    requested: 0,
    direction: "next",
    requestedDirection: "next",
    covers: {},
  });
  const { active, previous, requested, direction, covers } = selection;
  const pending = requested !== active;
  const project = projects[active];

  useEffect(() => {
    const root = rootRef.current;
    if (typeof IntersectionObserver === "undefined" || !root) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setWarmCovers(true);
        observer.disconnect();
      },
      { rootMargin: "650px 0px" },
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  const requestProject = useCallback(
    (target: number | Direction) => {
      setWarmCovers(true);
      setSelection((current) => {
        const index =
          typeof target === "number"
            ? target
            : (current.requested +
                (target === "next" ? 1 : -1) +
                projects.length) %
              projects.length;
        if (index === current.requested) return current;

        const requestedDirection =
          typeof target === "number"
            ? index > current.active
              ? "next"
              : "previous"
            : target;
        const request = { ...current, requested: index, requestedDirection };
        if (index === current.active || !current.covers[index]) return request;

        return {
          ...request,
          active: index,
          previous: current.active,
          direction: requestedDirection,
        };
      });
    },
    [projects.length],
  );

  useEffect(() => {
    if (projects.length < 2) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;

      const root = rootRef.current;
      if (
        !root ||
        root.closest("[inert]") ||
        document.documentElement.matches(
          ".portfolio-loading, .portfolio-transitioning",
        )
      )
        return;

      const { top, bottom } = root.getBoundingClientRect();
      const visibleHeight =
        Math.min(bottom, window.innerHeight) - Math.max(top, 0);
      if (
        visibleHeight <= 0 ||
        document.querySelector(".staggered-menu-overlay.active, dialog[open]")
      )
        return;

      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest("input, textarea, select"))
      )
        return;

      event.preventDefault();
      const backwards = event.key === "ArrowLeft";
      // Keep focus on a control that stays present when the current slide becomes inert.
      if (
        target instanceof Element &&
        target.closest(`.${styles.detailsSlide}, .${styles.mediaSlide}`)
      ) {
        (backwards ? previousButton : nextButton).current?.focus({
          preventScroll: true,
        });
      }
      requestProject(backwards ? "previous" : "next");
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [projects.length, requestProject]);

  function settleCover(index: number, status: CoverStatus) {
    setSelection((current) => {
      if (current.covers[index] === status) return current;
      const next = {
        ...current,
        covers: { ...current.covers, [index]: status },
      };
      if (index !== current.requested || index === current.active) return next;

      // Release the incoming cover and all of its content in the same render.
      return {
        ...next,
        active: index,
        previous: current.active,
        direction: current.requestedDirection,
      };
    });
  }

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (
      projects.length < 2 ||
      event.pointerType !== "touch" ||
      !event.isPrimary
    )
      return;
    swipe.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      captured: false,
    };
  }

  function moveSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = swipe.current;
    if (!start || start.id !== event.pointerId || start.captured) return;
    const x = Math.abs(event.clientX - start.x);
    const y = Math.abs(event.clientY - start.y);
    if (x < 12 || x < y * 1.35) return;

    // A horizontal drag ends on the wrapper, so it cannot click the preview link.
    event.currentTarget.setPointerCapture(event.pointerId);
    start.captured = true;
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = swipe.current;
    if (!start || start.id !== event.pointerId) return;
    swipe.current = null;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (
      start.captured &&
      Math.abs(x) >= 42 &&
      Math.abs(x) >= Math.abs(y) * 1.35
    ) {
      requestProject(x < 0 ? "next" : "previous");
    }
  }

  return (
    <div
      ref={rootRef}
      className={styles.theater}
      data-direction={direction}
      data-animated={previous !== null || undefined}
    >
      {projects.length > 1 && (
        <div
          className={styles.navigation}
          role="group"
          aria-label="Choose a featured project"
        >
          <div className={styles.projectIndex}>
            {projects.map((item, index) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Show ${item.title}`}
                aria-pressed={index === active}
                data-pending={(pending && index === requested) || undefined}
                data-tone={item.tone}
                className={styles.projectTab}
                onClick={() => requestProject(index)}
              >
                <span className={styles.tabCover} aria-hidden="true">
                  {warmCovers && covers[index] !== "error" && (
                    <Image
                      src={item.cover.url}
                      loader={
                        isCloudinaryImageUrl(item.cover.url)
                          ? cloudinaryLoader
                          : undefined
                      }
                      alt=""
                      sizes="60px"
                      fill
                      loading="lazy"
                    />
                  )}
                </span>
                <span className={styles.tabLabel}>
                  <span className={styles.tabNumber}>
                    {projectNumber(index)}
                  </span>
                  <span className={styles.tabTitle}>{item.title}</span>
                </span>
              </button>
            ))}
          </div>
          <div className={styles.arrows}>
            <button
              ref={previousButton}
              type="button"
              aria-label="Previous project"
              aria-keyshortcuts="ArrowLeft"
              onClick={() => requestProject("previous")}
            >
              <ArrowLeft size={19} aria-hidden="true" />
            </button>
            <button
              ref={nextButton}
              type="button"
              aria-label="Next project"
              aria-keyshortcuts="ArrowRight"
              onClick={() => requestProject("next")}
            >
              <ArrowRight size={19} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className={styles.stage} data-tone={project.tone}>
        <div
          className={styles.preview}
          onPointerDown={startSwipe}
          onPointerMove={moveSwipe}
          onPointerUp={finishSwipe}
          onPointerCancel={() => {
            swipe.current = null;
          }}
        >
          <div className={styles.media}>
            {projects.map((item, index) => (
              <div
                key={item.id}
                className={styles.mediaSlide}
                data-tone={item.tone}
                data-state={
                  index === active
                    ? "active"
                    : index === previous
                      ? "previous"
                      : "inactive"
                }
                inert={index !== active}
                aria-hidden={index !== active || undefined}
              >
                <ProjectBrowserFrame project={item}>
                  {(index === 0 || warmCovers) && (
                    <ProjectCover
                      project={item}
                      sizes={theaterSizes}
                      loading={warmCovers ? "eager" : "lazy"}
                      priority={
                        index === requested && pending
                          ? "high"
                          : index === active
                            ? undefined
                            : "low"
                      }
                      status={covers[index]}
                      onSettled={(status) => settleCover(index, status)}
                    />
                  )}
                </ProjectBrowserFrame>
              </div>
            ))}
            <span className={styles.previewCaption} aria-hidden="true">
              <span>
                <strong>{projectNumber(active)}</strong> /{" "}
                {projectNumber(projects.length - 1)}
              </span>
              {projects.length > 1 && (
                <span className={styles.swipeHint}>Swipe to browse</span>
              )}
              <span className={styles.previewArrow}>
                <ArrowUpRight size={22} />
              </span>
            </span>
          </div>
        </div>

        <div className={styles.details}>
          {projects.map((item, index) => (
            <article
              key={item.id}
              className={styles.detailsSlide}
              data-active={index === active || undefined}
              data-previous={index === previous || undefined}
              data-tone={item.tone}
              inert={index !== active}
              aria-hidden={index !== active || undefined}
            >
              <p className={styles.projectMeta}>
                <span>{item.category}</span>
                <span>{item.year}</span>
              </p>
              <h3>{item.title}</h3>
              <p className={styles.description}>{item.description}</p>
              <ProjectTags tags={item.tags} />
              <ProjectLinks project={item} />
            </article>
          ))}
        </div>
      </div>

      <p className={styles.visuallyHidden} role="status" aria-atomic="true">
        {pending
          ? `Loading ${projects[requested].title}`
          : `${project.title}, project ${active + 1} of ${projects.length}`}
      </p>
    </div>
  );
}

function ProjectGridCard({ project }: { project: ProjectShowcaseItem }) {
  const [status, setStatus] = useState<CoverStatus>();

  return (
    <article className={styles.gridCard} data-tone={project.tone}>
      <div className={styles.gridMedia}>
        <ProjectBrowserFrame project={project}>
          <ProjectCover
            project={project}
            sizes={gridSizes}
            status={status}
            onSettled={setStatus}
          />
        </ProjectBrowserFrame>
        <span className={styles.previewArrow} aria-hidden="true">
          <ArrowUpRight size={22} />
        </span>
      </div>
      <div className={styles.gridBody}>
        <p className={styles.projectMeta}>
          <span>{project.category}</span>
          <span>{project.year}</span>
        </p>
        <h3>{project.title}</h3>
        <p className={styles.description}>{project.description}</p>
        <ProjectTags tags={project.tags.slice(0, 4)} />
        <ProjectLinks project={project} />
      </div>
    </article>
  );
}

export default function HomeProjectShowcase({
  projects,
  totalProjectCount,
}: Props) {
  const [view, setView] = useState<"theater" | "grid">("theater");

  return (
    <section
      id="selected-work"
      className={`section-shell ${styles.section}`}
      aria-labelledby="selected-work-title"
    >
      <div className={styles.sectionLabel}>
        <span aria-hidden="true" />
        Selected work
      </div>
      <div className={styles.heading}>
        <h2 id="selected-work-title" className="display">
          <T>Built to</T> <em><T>matter.</T></em>
        </h2>
        <div className={styles.headingAside}>
          <p>
            Real-time multiplayer, interactive platforms, and modular web
            architecture.
          </p>
          <div className={styles.headingActions}>
            {projects.length > 0 && (
              <div
                className={styles.viewSwitcher}
                role="group"
                aria-label="Project display mode"
              >
                <button
                  type="button"
                  aria-pressed={view === "theater"}
                  onClick={() => setView("theater")}
                >
                  <PanelTop size={15} aria-hidden="true" /> Theater
                </button>
                <button
                  type="button"
                  aria-pressed={view === "grid"}
                  onClick={() => setView("grid")}
                >
                  <Grid2X2 size={14} aria-hidden="true" /> Grid
                </button>
              </div>
            )}
            <Link href="/projects" className={styles.allProjects}>
              All projects <span>({totalProjectCount})</span>{" "}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {projects.length > 0 && (
        <div hidden={view !== "theater"}>
          <ProjectTheater
            key={projects
              .map(({ id, cover }) => `${id}:${cover.url}`)
              .join("|")}
            projects={projects}
          />
        </div>
      )}

      {view === "grid" && (
        <div className={styles.projectGrid}>
          {projects.map((project) => (
            <ProjectGridCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </section>
  );
}
