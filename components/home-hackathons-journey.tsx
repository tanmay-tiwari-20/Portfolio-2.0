"use client";

import Image, { getImageProps, type ImageLoaderProps } from "next/image";
import Link from "next/link";
import localFont from "next/font/local";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Mail } from "lucide-react";
import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { preload } from "react-dom";
import { T, useSiteLanguage, useText } from "@/components/site-language";
import { cloudinaryLoader, getOptimizedUrl } from "@/lib/cloudinary/urls";
import type { ResolvedHackathonMoment } from "@/lib/hackathon-moments";
import { translate } from "@/lib/site-copy";
import type { Hackathon } from "@/lib/validators/schemas";
import type { createPaperRenderer } from "./home-paper-renderer";
import styles from "./home-hackathons-journey.module.css";

const handwriting = localFont({
  src: "../app/fonts/reenie-beanie-latin.woff2",
  weight: "400",
  display: "swap",
});

type StoryEvent = Pick<Hackathon, "id" | "name" | "role" | "date" | "link"> & {
  icon?: string;
};
type Role = "Mentor" | "Judge";

const filters = ["All", "Mentor", "Judge"] as const;
const EVENTS_PER_PAGE = 5;

// Keep JPEG prints cheap to decode a second time for WebGL on mobile. Other
// assets (including transparent images) retain automatic format negotiation.
function printLoader(props: ImageLoaderProps) {
  return cloudinaryLoader({
    ...props,
    format: /\.jpe?g(?:\?|$)/i.test(props.src) ? "jpg" : "auto",
  });
}

// Match both constraints on .print. A portrait only uses part of the stage.
function printSizes({ width, height }: ResolvedHackathonMoment) {
  const ratio = width / height;
  const mobile = Math.ceil(Math.min(86, ratio * 53));
  const desktop = Math.ceil(Math.min(48, ratio * 27.4));
  const largest = Math.ceil(Math.min(684, ratio * 392));
  return `(max-width: 899px) ${mobile}vw, (max-width: 1440px) ${desktop}vw, ${largest}px`;
}

const number = (value: number) => String(value).padStart(2, "0");
const hasRole = (role: string, filter: Role) =>
  role
    .toLowerCase()
    .split(/[^a-z]+/)
    .includes(filter.toLowerCase());

function EventIndex({ events }: { events: StoryEvent[] }) {
  const t = useText();
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [page, setPage] = useState(0);
  const entries = events.filter(
    ({ role }) => hasRole(role, "Mentor") || hasRole(role, "Judge"),
  );
  const filtered =
    filter === "All"
      ? entries
      : entries.filter(({ role }) => hasRole(role, filter));
  const start = page * EVENTS_PER_PAGE;
  const visible = filtered.slice(start, start + EVENTS_PER_PAGE);

  return (
    <aside className={styles.events} aria-labelledby="hackathon-index-title">
      <div className={styles.indexHeader}>
        <h3 id="hackathon-index-title">
          <T>Mentoring & Judging</T>
        </h3>
        <div
          className={styles.filters}
          role="group"
          aria-label={t("Filter events by role")}
        >
          {filters.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={filter === option}
              aria-controls="hackathon-index-list"
              onClick={() => {
                setFilter(option);
                setPage(0);
              }}
            >
              <T>{option}</T>
              <span aria-hidden="true">
                {option === "All"
                  ? entries.length
                  : entries.filter(({ role }) => hasRole(role, option)).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      <ul id="hackathon-index-list" className={styles.eventList}>
        {visible.map((event, index) => {
          const content = (
            <>
              <span className={styles.eventIcon} aria-hidden="true">
                {event.icon ? (
                  <Image
                    src={getOptimizedUrl(event.icon, 88)}
                    width={42}
                    height={42}
                    alt=""
                    unoptimized
                  />
                ) : (
                  number(start + index + 1)
                )}
              </span>
              <span className={styles.eventInfo}>
                <strong>{event.name}</strong>
                {event.date && <span>{event.date}</span>}
              </span>
              <span
                className={styles.role}
                data-judge={hasRole(event.role, "Judge")}
              >
                <T>{event.role}</T>
              </span>
              {event.link && <ArrowUpRight size={16} aria-hidden="true" />}
            </>
          );
          return (
            <li key={event.id} className={styles.eventRow}>
              {event.link ? (
                <a href={event.link} target="_blank" rel="noreferrer">
                  {content}
                  <span className="sr-only"> ({t("opens in a new tab")})</span>
                </a>
              ) : (
                <div>{content}</div>
              )}
            </li>
          );
        })}
        {!visible.length && (
          <li className={styles.empty}>
            <T>No events in this view.</T>
          </li>
        )}
      </ul>

      <div className={styles.indexFooter}>
        <Link className={styles.archive} href="/hackathons" prefetch={false}>
          <T>Full archive</T> <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
        <p className={styles.count} aria-live="polite" aria-atomic="true">
          {visible.length
            ? `${number(start + 1)}–${number(start + visible.length)}`
            : "00"}{" "}
          / {number(filtered.length)}{" "}
          <span className="sr-only">
            {filter === "All" ? t("events") : t(filter)}
          </span>
        </p>
        <div className={styles.arrows}>
          <button
            type="button"
            aria-label={t("Previous events")}
            disabled={!page}
            onClick={() => setPage(page - 1)}
          >
            <ArrowLeft size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={t("Next events")}
            disabled={start + EVENTS_PER_PAGE >= filtered.length}
            onClick={() => setPage(page + 1)}
          >
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}

// Keep responsive thumbnail URL generation out of the photo's loading cycle.
const Thumbnail = memo(function Thumbnail({
  item,
}: {
  item: ResolvedHackathonMoment;
}) {
  return (
    <Image
      src={item.src}
      alt=""
      width={item.width}
      height={item.height}
      sizes="(max-width: 639px) 44px, 60px"
      loader={cloudinaryLoader}
      draggable={false}
    />
  );
});

// The scrapbook's shuffle and email controls stay in English in Hinglish mode.
function useScrapbookText() {
  const language = useSiteLanguage();
  return (text: string) =>
    translate(text, language === "hi-Latn" ? "en" : language);
}

function ScrapbookTitle({
  moment,
  changed,
  onShuffle,
}: {
  moment: ResolvedHackathonMoment;
  changed: boolean;
  onShuffle?: () => void;
}) {
  const t = useScrapbookText();
  const lead = t("My Hackathon");
  const label = t("Scrapbook");
  const contents = (
    <>
      <span className={styles.sticker}>{label}</span>
      <span className={styles.camera} aria-hidden="true">
        {/* The little print shares the filmstrip's responsive image. */}
        <span key={moment.id} className={styles.snapshot} data-new={changed}>
          <Thumbnail item={moment} />
        </span>
        <svg
          viewBox="0 0 104 84"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <path d="M18 18V9q0-3 3-3h11q3 0 3 3v9" fill="#ff5349" />
          <path d="M69 18V8h16v10" fill="white" />
          <rect
            x="5"
            y="18"
            width="94"
            height="62"
            rx="11"
            fill="currentColor"
          />
          <rect x="5" y="13" width="94" height="62" rx="11" fill="#ffda86" />
          <path d="M5 34h94v25H5z" fill="#f9ae46" />
          <path d="M16 24h10" strokeWidth="5" />
          <rect x="76" y="20" width="13" height="7" rx="2" fill="white" />
          <circle cx="17" cy="45" r="4" fill="#ff5349" />
          <circle cx="53" cy="46" r="22" fill="currentColor" />
          <circle cx="53" cy="43" r="22" fill="#fffaf7" />
          <g className={styles.lens}>
            <circle cx="53" cy="43" r="15" fill="#403636" />
            <circle cx="53" cy="43" r="8" fill="currentColor" />
            <path d="M43 42q1-7 8-9" stroke="white" />
            <circle cx="59" cy="48" r="2" fill="white" stroke="none" />
          </g>
          <path d="M78 67h10" />
        </svg>
        <svg className={styles.rays} viewBox="0 0 40 36" fill="none">
          <path
            d="M4 17 9 3m5 20L30 9m-9 22 16-2"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
      </span>
    </>
  );

  return (
    <h2
      id="hackathon-journey-title"
      className={styles.title}
      aria-label={`${lead} ${label}`}
    >
      <span className={styles.lead}>{lead}</span>{" "}
      <span className={styles.badgeGroup}>
        {onShuffle ? (
          <button
            type="button"
            className={styles.titleAction}
            aria-label={`${label}: ${t("Shuffle photos")}`}
            aria-controls="hackathon-photo-collection"
            onClick={onShuffle}
          >
            {contents}
          </button>
        ) : (
          <a className={styles.titleAction} href="#hackathon-photo-collection">
            {contents}
          </a>
        )}
        {onShuffle && (
          <span
            className={`${styles.shuffleNote} ${handwriting.className}`}
            aria-hidden="true"
          >
            {t("Shuffle photos")}
            <svg viewBox="0 0 68 44" fill="none">
              <path d="M3 33C24 47 52 40 43 29 34 18 22 43 47 34 55 31 60 23 63 6M65 22 63 5 49 14" />
            </svg>
          </span>
        )}
      </span>
    </h2>
  );
}

function PhotoStory({ moments }: { moments: ResolvedHackathonMoment[] }) {
  const t = useText();
  const [selection, setSelection] = useState<number | null>(null);
  const index = selection ?? 0;
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [loaded, setLoaded] = useState<{ id: string; url: string } | null>(
    null,
  );
  const [nearby, setNearby] = useState(false);
  const [prepared, setPrepared] = useState<typeof loaded>(null);
  const [staticOnly, setStaticOnly] = useState(false);
  const [contextRevision, setContextRevision] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof createPaperRenderer> | null>(null);
  const press = useRef<{
    id: number;
    x: number;
    y: number;
    gripX: number;
    gripY: number;
    paper: boolean;
    samples: { x: number; time: number }[];
  } | null>(null);
  const holdTimer = useRef<number | undefined>(undefined);
  const heldKey = useRef<string | null>(null);
  const dragged = useRef(false);
  const moment = moments[index];
  const photoLoaded = loaded?.id === moment.id;
  const ready =
    motionAllowed && !staticOnly && photoLoaded && prepared === loaded;

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const print = printRef.current;
    if (!stage || !canvas || !print) return;
    const media = window.matchMedia("(prefers-reduced-motion: no-preference)");

    function reset() {
      window.clearTimeout(holdTimer.current);
      press.current = null;
      heldKey.current = null;
      if (print) print.dataset.phase = "flat";
      renderer.current?.reset();
    }
    function dispose() {
      reset();
      renderer.current?.dispose();
      renderer.current = null;
      setPrepared(null);
    }
    function updateMotion() {
      setMotionAllowed(media.matches);
      if (!media.matches) dispose();
    }
    function lose(event: Event) {
      event.preventDefault();
      dispose();
    }
    function restore() {
      setContextRevision((revision) => revision + 1);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setNearby(entry.isIntersecting);
        if (!entry.isIntersecting) reset();
      },
      { rootMargin: "420px 0px" },
    );
    observer.observe(stage);
    updateMotion();
    media.addEventListener("change", updateMotion);
    canvas.addEventListener("webglcontextlost", lose);
    canvas.addEventListener("webglcontextrestored", restore);
    window.addEventListener("blur", reset);
    return () => {
      window.clearTimeout(holdTimer.current);
      observer.disconnect();
      media.removeEventListener("change", updateMotion);
      window.removeEventListener("blur", reset);
      renderer.current?.dispose();
      renderer.current = null;
      canvas.removeEventListener("webglcontextlost", lose);
      canvas.removeEventListener("webglcontextrestored", restore);
    };
  }, []);

  useEffect(() => {
    const image = imageRef.current;
    const canvas = canvasRef.current;
    if (
      !nearby ||
      !motionAllowed ||
      staticOnly ||
      loaded?.id !== moment.id ||
      !image ||
      !canvas ||
      prepared === loaded
    )
      return;
    const controller = new AbortController();
    const { signal } = controller;
    void import("./home-paper-renderer")
      .then(async ({ loadPaperMesh, createPaperRenderer, watchScroll }) => {
        if (signal.aborted) return;
        const whenStill = watchScroll(signal, !renderer.current);
        const mesh = await loadPaperMesh(moment.height / moment.width, signal);
        await whenStill();
        if (signal.aborted || image.currentSrc !== loaded.url) return;
        const paper = (renderer.current ??= createPaperRenderer(canvas));
        await paper.prepare(image, mesh, signal, whenStill);
        if (
          !signal.aborted &&
          paper === renderer.current &&
          image.currentSrc === loaded.url
        )
          setPrepared(loaded);
      })
      .catch(() => {
        if (signal.aborted) return;
        renderer.current?.dispose();
        renderer.current = null;
        setPrepared(null);
      })
      .finally(() => controller.abort());
    return () => controller.abort();
  }, [
    contextRevision,
    loaded,
    moment.height,
    moment.id,
    moment.width,
    motionAllowed,
    nearby,
    staticOnly,
    prepared,
  ]);

  useLayoutEffect(() => {
    // Clear the outgoing canvas in the same paint as the new print. Resetting
    // inside the last flight frame can briefly uncover the previous photo.
    renderer.current?.reset();
    if (printRef.current) printRef.current.dataset.phase = "flat";
    const strip = stripRef.current;
    const selected = strip?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!strip || !selected || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollLeft =
      selected.offsetLeft - (strip.clientWidth - selected.offsetWidth) / 2;
  }, [index]);

  function cancelPress() {
    window.clearTimeout(holdTimer.current);
    press.current = null;
    heldKey.current = null;
  }

  function flatten() {
    cancelPress();
    renderer.current?.release();
    if (printRef.current) printRef.current.dataset.phase = "flat";
  }

  function show(next: number) {
    if (index === next) return;
    cancelPress();
    setLoaded(null);
    setStaticOnly(false);
    setSelection(next);
  }

  function step(offset: number) {
    show((index + offset + moments.length) % moments.length);
  }

  function shuffle() {
    // Always pick another photo, even before the paper renderer is ready.
    const offset = 1 + Math.floor(Math.random() * (moments.length - 1));
    const next = (index + offset) % moments.length;
    if (ready && printRef.current?.dataset.phase === "flat") flick(-1, next);
    else show(next);
  }

  function flick(
    side: number,
    next = (index - side + moments.length) % moments.length,
  ) {
    const paper = renderer.current;
    const print = printRef.current;
    if (
      !ready ||
      !paper ||
      !print ||
      moments.length < 2 ||
      print.dataset.phase === "throwing"
    )
      return;
    cancelPress();
    print.dataset.phase = "throwing";
    paper.flick(side, () => show(next));
    // Use the flight time to fetch just the chosen photo, at its display size.
    const { src, width, height } = moments[next];
    const { props } = getImageProps({
      src,
      width,
      height,
      alt: "",
      sizes: printSizes(moments[next]),
      loader: printLoader,
    });
    preload(props.src, {
      as: "image",
      crossOrigin: "anonymous",
      imageSizes: props.sizes,
      imageSrcSet: props.srcSet,
    });
  }

  function crumple(dx = 0, dy = 0) {
    const print = printRef.current;
    if (!print || !renderer.current) return;
    window.clearTimeout(holdTimer.current);
    if (print.dataset.phase !== "holding") print.dataset.phase = "holding";
    renderer.current.drag(dx, dy, press.current?.gripX, press.current?.gripY);
  }

  function hold(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary) {
      flatten();
      return;
    }
    dragged.current = false;
    if (
      event.button !== 0 ||
      (!ready && (moments.length < 2 || event.pointerType === "mouse")) ||
      heldKey.current !== null ||
      printRef.current?.dataset.phase === "throwing"
    )
      return;
    const rect = event.currentTarget.getBoundingClientRect();
    press.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      gripX: (event.clientX - rect.left) / rect.width - 0.5,
      gripY: (event.clientY - rect.top) / rect.height - 0.5,
      paper: ready,
      samples: [{ x: event.clientX, time: event.timeStamp }],
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (!ready) return;
    // Leave ordinary vertical swipes entirely to the browser.
    if (event.pointerType === "touch") {
      holdTimer.current = window.setTimeout(() => crumple(), 130);
    } else crumple();
  }

  function track(event: PointerEvent<HTMLButtonElement>) {
    const active = press.current;
    if (active?.id !== event.pointerId) return;
    const dx = event.clientX - active.x;
    const dy = event.clientY - active.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) >= 7) dragged.current = true;
    if (printRef.current?.dataset.phase !== "holding") {
      if (!dragged.current) return;
      if (Math.abs(dy) >= Math.abs(dx)) return cancelPress();
    }
    if (!active.paper || !ready) return;
    const { samples } = active;
    while (samples.length > 1 && event.timeStamp - samples[1].time > 95)
      samples.shift();
    samples.push({ x: event.clientX, time: event.timeStamp });
    crumple(dx, dy);
  }

  function release(event: PointerEvent<HTMLButtonElement>) {
    const active = press.current;
    if (active?.id !== event.pointerId) return;
    cancelPress();
    const dx = event.clientX - active.x;
    const dy = event.clientY - active.y;
    const horizontalSwipe =
      event.type === "pointerup" &&
      event.pointerType !== "mouse" &&
      moments.length > 1 &&
      Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.6);
    if (horizontalSwipe) {
      dragged.current = true;
      if (active.paper && ready) flick(Math.sign(dx));
      else step(dx < 0 ? 1 : -1);
      return;
    }
    if (printRef.current?.dataset.phase !== "holding") return;
    const latest = active.samples.at(-1)!;
    const recent =
      active.samples.find(({ time }) => event.timeStamp - time <= 110) ??
      latest;
    const movement = event.clientX - recent.x;
    const speed =
      Math.abs(movement) / Math.max(12, event.timeStamp - recent.time);
    if (
      event.type === "pointerup" &&
      moments.length > 1 &&
      Math.abs(dx) > 30 &&
      Math.abs(dx) > Math.abs(dy) &&
      Math.sign(dx) === Math.sign(movement) &&
      Math.abs(movement) > 17 &&
      speed > 0.42
    ) {
      flick(Math.sign(dx));
    } else {
      flatten();
    }
  }

  return (
    <>
      <ScrapbookTitle
        moment={moment}
        changed={selection !== null}
        onShuffle={moments.length > 1 ? shuffle : undefined}
      />
      <section
        id="hackathon-photo-collection"
        className={styles.story}
        aria-label={t("Hackathon photo collection")}
        onKeyDown={(event) => {
          if (event.key === "Escape") flatten();
        }}
      >
        <div className={styles.photoHeader}>
          {ready && (
            <p
              className={`${styles.instructions} ${handwriting.className}`}
              aria-hidden="true"
            >
              <svg viewBox="0 0 59 40" fill="none" aria-hidden="true">
                <path d="M56 4C34 2 23 16 30 19C42 24 43 3 23 9C12 12 7 21 5 35M2 23L5 36L16 28" />
              </svg>
              <T>
                {moments.length > 1
                  ? "Hold to crumple. Flick to switch!"
                  : "Hold to crumple!"}
              </T>
            </p>
          )}
          <span className={styles.frameCounter} aria-hidden="true">
            {number(index + 1)} <i>/</i> {number(moments.length)}
          </span>
        </div>
        <div
          ref={stageRef}
          className={styles.stage}
          data-hackathon-photo-stage
          data-paper-ready={ready}
        >
          <div
            ref={printRef}
            className={styles.print}
            data-phase="flat"
            style={
              {
                "--ratio": moment.width / moment.height,
              } as CSSProperties
            }
            data-hackathon-print
          >
            <canvas
              ref={canvasRef}
              className={styles.paperCanvas}
              aria-hidden="true"
            />
            <div className={styles.frame} aria-hidden="true" />
            <Image
              key={`${moment.id}:${staticOnly}`}
              ref={imageRef}
              src={moment.src}
              alt={moment.alt}
              width={moment.width}
              height={moment.height}
              loader={printLoader}
              sizes={printSizes(moment)}
              loading={selection === null ? "lazy" : "eager"}
              data-loaded={photoLoaded}
              data-entering={selection !== null && photoLoaded}
              className={styles.image}
              crossOrigin={staticOnly ? undefined : "anonymous"}
              draggable={false}
              onError={() => {
                if (!staticOnly) {
                  flatten();
                  setLoaded(null);
                  setStaticOnly(true);
                }
              }}
              onLoad={(event) => {
                const image = event.currentTarget;
                if (image.naturalWidth > 0) {
                  const url = image.currentSrc;
                  setLoaded((current) =>
                    current?.id === moment.id && current.url === url
                      ? current
                      : { id: moment.id, url },
                  );
                }
              }}
            />
            {(ready || moments.length > 1) && (
              <button
                type="button"
                className={styles.photoHit}
                aria-label={t(
                  ready ? "Interactive hackathon photo" : "Next moment",
                )}
                aria-describedby={ready ? "hackathon-photo-keys" : undefined}
                onPointerDown={hold}
                onPointerMove={track}
                onPointerUp={release}
                onPointerCancel={release}
                onLostPointerCapture={release}
                onKeyDown={(event) => {
                  const key = event.key;
                  if (
                    event.altKey ||
                    event.ctrlKey ||
                    event.metaKey ||
                    ![" ", "Enter", "ArrowLeft", "ArrowRight"].includes(key)
                  )
                    return;
                  if (!ready && (key === " " || key === "Enter")) return;
                  event.preventDefault();
                  if (
                    event.repeat ||
                    press.current ||
                    printRef.current?.dataset.phase === "throwing"
                  )
                    return;
                  if (key === "ArrowLeft" || key === "ArrowRight") {
                    // Arrows match the direction of the Previous and Next buttons.
                    const offset = key === "ArrowLeft" ? -1 : 1;
                    if (ready) flick(-offset);
                    else step(offset);
                  } else if (!heldKey.current) {
                    heldKey.current = key;
                    crumple();
                  }
                }}
                onKeyUp={(event) => {
                  if (event.key !== heldKey.current) return;
                  event.preventDefault();
                  flatten();
                }}
                onBlur={() => {
                  if (heldKey.current) flatten();
                }}
                onClick={(event) => {
                  if (event.detail === 0 || (!ready && !dragged.current))
                    step(1);
                }}
              />
            )}
          </div>
        </div>

        {ready && (
          <p id="hackathon-photo-keys" className="sr-only">
            <T>
              {moments.length > 1
                ? "Hold Space or Enter to crumple. Use the arrow keys to change photos."
                : "Hold Space or Enter to crumple."}
            </T>
          </p>
        )}

        {moments.length > 1 && (
          <div className={styles.photoNav}>
            <button
              type="button"
              aria-label={t("Show previous hackathon photo")}
              onClick={() => step(-1)}
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
            <div
              ref={stripRef}
              className={styles.filmstrip}
              data-lenis-prevent-horizontal
              role="group"
              aria-label={t("Choose a hackathon photo")}
            >
              {moments.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  aria-current={i === index ? "true" : undefined}
                  aria-label={`${t("Frame")} ${i + 1}: ${t(item.title)}`}
                  onClick={() => show(i)}
                >
                  <Thumbnail item={item} />
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-label={t("Show next hackathon photo")}
              onClick={() => step(1)}
            >
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Share a grid cell so changing captions never resizes the page. */}
        <div className={styles.captions} aria-live="polite" aria-atomic="true">
          {moments.map((item, i) => (
            <div key={item.id} aria-hidden={i !== index}>
              <span className="sr-only">
                {t("Frame")} {i + 1} / {moments.length}.
              </span>
              <h3>{t(item.title)}</h3>
              <p>{t(item.caption)}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function Invite({ email }: { email: string }) {
  const t = useScrapbookText();
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  async function copyEmail() {
    if (timer.current !== null) window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(email);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
    timer.current = window.setTimeout(() => setStatus("idle"), 2400);
  }

  return (
    <div className={styles.invite}>
      <h3>{t("Need a judge or mentor?")}</h3>
      <div className={styles.inviteActions}>
        {status === "error" ? (
          <a className={styles.copy} href={`mailto:${email}`}>
            <Mail size={16} aria-hidden="true" /> {t("Email me")}
          </a>
        ) : (
          <button
            type="button"
            className={styles.copy}
            onClick={copyEmail}
            title={email}
          >
            {status === "copied" ? (
              <Check size={16} aria-hidden="true" />
            ) : (
              <Mail size={16} aria-hidden="true" />
            )}
            {t(status === "copied" ? "Email copied" : "Copy email")}
          </button>
        )}
        <Link className={styles.contact} href="/contact" prefetch={false}>
          {t("Get in touch")} <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </div>
      <span className="sr-only" role="status">
        {status === "copied"
          ? t("Email copied")
          : status === "error"
            ? t("Could not copy")
            : ""}
      </span>
    </div>
  );
}

export default function HomeHackathonsJourney({
  events,
  email,
  moments,
}: {
  events: StoryEvent[];
  email: string;
  moments: ResolvedHackathonMoment[];
}) {
  return (
    <section
      id="hackathon-journey"
      className={styles.journey}
      aria-labelledby="hackathon-journey-title"
    >
      <div className={styles.inner}>
        <div className={styles.layout}>
          {moments.length > 0 ? (
            <PhotoStory moments={moments} />
          ) : (
            <h2 id="hackathon-journey-title" className={styles.title}>
              <T>Hackathons</T>
            </h2>
          )}
          <EventIndex events={events} />
        </div>
        <Invite email={email} />
      </div>
    </section>
  );
}
