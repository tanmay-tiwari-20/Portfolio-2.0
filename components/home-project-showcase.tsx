"use client";

import Image from "next/image";
import unoverse from "@/public/exhibition/unoverse-poster.webp";
import spools from "@/public/exhibition/spools-poster.webp";
import hackshastra from "@/public/exhibition/hackshastra-website-poster.webp";
import baithak from "@/public/exhibition/baithak-poster.webp";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  BookOpen,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  Globe,
  LayoutGrid,
  Maximize,
  Minimize,
  Pointer,
  Plus,
  Code2,
  Heart,
  Check,
  MessageCircle,
  Mic,
  MicOff,
  Video,
  Layers,
  Play,
  X,
} from "lucide-react";
import type { exhibitionItem } from "@/lib/exhibition";
import { isCloudinaryImageUrl } from "@/lib/cloudinary/image-url";
import { cloudinaryLoader } from "@/lib/cloudinary/urls";
import { formatVideoDuration } from "@/lib/video-duration";
import { T, useText } from "./site-language";
import s from "./home-project-showcase.module.css";
import section from "./home-section-title.module.css";

type Item = ReturnType<typeof exhibitionItem>;
const number = (n: number) => String(n).padStart(2, "0");

// Local monochrome marks from Simple Icons. Unknown tags keep their text label.
const marks = new Set([
  "nextdotjs",
  "react",
  "threedotjs",
  "socketdotio",
  "nodedotjs",
  "express",
  "mongodb",
  "redis",
  "cloudinary",
  "clerk",
  "typescript",
  "vite",
  "docker",
  "framer",
  "gsap",
  "tailwindcss",
  "webrtc",
]);
function Mark({ tag }: { tag: string }) {
  const icon = tag
    .toLowerCase()
    .replaceAll(".", "dot")
    .replaceAll(" ", "")
    .replace("framermotion", "framer");
  return marks.has(icon) ? (
    <i
      aria-hidden
      style={{ maskImage: `url(/exhibition/icons/${icon}.svg)` }}
    />
  ) : (
    <Code2 size={16} />
  );
}

function Stack({ item }: { item: Item }) {
  const dialog = useRef<HTMLDialogElement>(null);
  if (!item.tags.length) return null;
  return (
    <>
      <button
        type="button"
        className={s.stack}
        aria-label={`Explore ${item.title} tech stack`}
        onClick={() => dialog.current?.showModal()}
      >
        <strong>
          Tech stack <small>({item.tags.length})</small> <Plus size={16} />
        </strong>
        {item.tags.slice(0, 4).map((tag) => (
          <span data-label={tag} key={tag}>
            <Mark tag={tag} />
          </span>
        ))}
      </button>
      <dialog
        className={s.stackDialog}
        ref={dialog}
        aria-label={`${item.title} tech stack`}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <div>
          <button
            className={s.close}
            type="button"
            aria-label="Close tech stack"
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </button>
          <h4>
            <Layers size={20} /> {item.title} / Tech stack
          </h4>
          {item.stack.map((group) => (
            <div key={group.label}>
              <h5>{group.label}</h5>
              <ul>
                {group.items.map((tag) => (
                  <li key={tag}>
                    <Mark tag={tag} />
                    {tag}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </dialog>
    </>
  );
}

const hints = new Map([
  ["unoverse", "Shuffle me"],
  ["spools", "Leave a heart"],
  ["baithak", "Try the mic"],
]);

function RegistrationTicket() {
  const [torn, setTorn] = useState(false);

  return (
    <div className={`${s.sample} ${s.ticketSample}`}>
      <button
        type="button"
        className={s.ticket}
        data-torn={torn}
        aria-label={
          torn
            ? "HackShastra ticket collected. Reset ticket"
            : "Tear off the HackShastra registration ticket stub"
        }
        onClick={() => setTorn((value) => !value)}
      >
        <span className={s.ticketPaper} aria-hidden="true">
          <strong>HackShastra</strong>
          <small>Registration ticket</small>
          <span className={s.ticketStamp}>
            {torn ? (
              <>
                <Check size={11} strokeWidth={3} /> Ticket collected
              </>
            ) : (
              "Admit one"
            )}
          </span>
        </span>
        <span className={s.ticketStub} aria-hidden="true">
          <small>01</small>
          <i className={s.barcode} />
        </span>
      </button>
      <em aria-hidden="true">
        <Pointer size={14} /> {torn ? "Reset ticket" : "Tear the stub"}
      </em>
      <span className={s.sr} role="status">
        {torn ? "Ticket collected." : ""}
      </span>
    </div>
  );
}

function Souvenir({ slug }: { slug: string }) {
  const [turn, setTurn] = useState(0);
  const on = turn % 2 === 1;
  const toggle = () => setTurn((n) => n + 1);
  switch (slug) {
    case "unoverse":
      return (
        <button
          type="button"
          className={`${s.toy} ${s.deck}`}
          onClick={toggle}
          aria-label="Shuffle the cards"
        >
          {[0, 1, 2].map((i) => (
            <span key={i} data-suit={(i + turn) % 4}>
              {[7, "+2", 3, 9][(i + turn) % 4]}
            </span>
          ))}
        </button>
      );
    case "spools":
      return (
        <button
          type="button"
          className={`${s.toy} ${s.thread}`}
          onClick={toggle}
          aria-label="React to sample thread"
          aria-pressed={on}
        >
          <MessageCircle size={18} /> <span>{on ? "♥" : "···"}</span>
          <Heart size={18} fill={on ? "currentColor" : "none"} />
        </button>
      );
    case "baithak":
      return (
        <button
          type="button"
          className={`${s.toy} ${s.call}`}
          onClick={toggle}
          aria-label="Toggle demo microphone animation"
          aria-pressed={on}
        >
          <Video size={17} />
          <span>{on ? <Mic size={17} /> : <MicOff size={17} />}</span>
          <i />
          <i />
          <i />
          <i />
        </button>
      );
    default:
      return null;
  }
}

// Static imports keep the WebPs versioned and cacheable.
const posters = new Map([
  ["/exhibition/unoverse-poster.webp", unoverse],
  ["/exhibition/spools-poster.webp", spools],
  ["/exhibition/hackshastra-website-poster.webp", hackshastra],
  ["/exhibition/baithak-poster.webp", baithak],
]);

function Poster({ item, active }: { item: Item; active: boolean }) {
  const { cover } = item;
  const local = posters.get(cover.url);
  const [missing, setMissing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  return (
    <div className={s.poster} aria-hidden={!active}>
      {(!loaded || missing) && <span aria-hidden>{item.title}</span>}
      {!missing && (
        <Image
          fill
          sizes="(max-width: 960px) 92vw, (max-width: 1920px) 60vw, 1160px"
          src={local ?? cover.url}
          unoptimized={!!local}
          onLoad={() => setLoaded(true)}
          alt={cover.alt || item.title}
          loader={
            isCloudinaryImageUrl(cover.url) ? cloudinaryLoader : undefined
          }
          style={{
            objectFit: cover.fit || "contain",
            objectPosition: cover.position,
          }}
          onError={() => setMissing(true)}
        />
      )}
    </div>
  );
}

function Player({ item }: { item: Item }) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    element.focus({ preventScroll: true });
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) element.pause();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [playing]);

  function close() {
    setPlaying(false);
    setReady(false);
    requestAnimationFrame(() =>
      trigger.current?.focus({ preventScroll: true }),
    );
  }

  const { video: src } = item;
  return (
    <div
      onKeyDown={(e) => {
        if (playing && e.key === "Escape") close();
      }}
    >
      {src &&
        (playing ? (
          <>
            <video
              ref={video}
              src={src}
              autoPlay
              muted
              playsInline
              controls
              style={{ opacity: ready ? 1 : 0 }}
              onLoadedData={() => setReady(true)}
              onPlaying={() => setReady(true)}
              aria-label={`${item.title}: ${item.label}`}
              onError={() => {
                setFailed(true);
                close();
              }}
            />
            {!ready && (
              <span className={s.loading} role="status">
                Loading demo…
              </span>
            )}
            <button
              type="button"
              className={s.close}
              onClick={close}
              aria-label="Close preview"
            >
              <X size={18} />
            </button>
          </>
        ) : (
          <div className={s.play}>
            <button
              type="button"
              ref={trigger}
              aria-label={`Play ${item.title} demo: ${item.label}`}
              onClick={() => {
                setFailed(false);
                setPlaying(true);
              }}
            >
              <Play size={15} fill="currentColor" />
              {failed ? "Retry demo" : item.label}
              {item.duration !== undefined && (
                <time dateTime={`PT${item.duration}S`}>
                  {formatVideoDuration(item.duration)}
                </time>
              )}
            </button>
          </div>
        ))}
      {failed && (
        <span role="status" className={s.error}>
          Video unavailable
        </span>
      )}
    </div>
  );
}

const punchlines = new Map([
  [
    "unoverse",
    [
      "I built the bots. They still beat me.",
      "Draw four? I wrote your code.",
      "Multiplayer. Single friendship remaining.",
    ],
  ],
  [
    "spools",
    [
      "I needed less screen time. So I built a feed.",
      "My first follower? My test account.",
      "Real-time chat. Replies in 3–5 business days.",
    ],
  ],
  [
    "hackshastra-website",
    [
      "I went to one hackathon. Now I run them.",
      "I came to code. I left in charge of pizza.",
      "A 24-hour hackathon. Six months of planning.",
    ],
  ],
  [
    "baithak",
    [
      "This meeting could’ve been a commit.",
      "I built the mute button. You’re welcome.",
      "HD video. Still waving goodbye for ten seconds.",
    ],
  ],
]);

function WorkHeading({ slug }: { slug?: string }) {
  const t = useText();
  const [line, setLine] = useState(0);
  const jokes = punchlines.get(slug ?? "");
  return (
    <div className={s.heading}>
      <h2 id="selected-work-title" className={section.title}>
        Selected{" "}
        <span>
          work
          <svg aria-hidden viewBox="0 0 120 14" fill="none">
            <path pathLength="1" d="M3 10Q49 -1 117 5Q76 6 44 12" />
          </svg>
        </span>
      </h2>
      {jokes && (
        <button
          type="button"
          className={s.quip}
          data-line={line}
          onClick={() => setLine((n) => (n + 1) % jokes.length)}
          title={t("Show another joke")}
        >
          <svg className={s.face} viewBox="-4 -4 40 40" aria-hidden>
            <path
              d="M16 -2Q20 -4 22 2Q30 -1 30 7Q38 10 33 16Q38 23 30 25Q30 34 22 30Q16 38 11 31Q2 35 3 25Q-6 23 -1 16Q-6 9 2 7Q1 -1 10 2Q12 -4 16 -2Z"
              fill="currentColor"
            />
            <g
              stroke="#150e18"
              fill="none"
              strokeWidth="2.4"
              strokeLinecap="round"
            >
              <path
                d={
                  [
                    "M8 11l5 1m6 0l5 -2",
                    "M9 12v3m10 -1q2 -4 5 0",
                    "M8 12h5m6 0h5",
                  ][line]
                }
              />
              <path
                d={["M10 21q8 3 13 -3", "M9 19q7 10 14 0", "M11 21h10"][line]}
              />
            </g>
          </svg>
          <span aria-live="polite" aria-atomic="true">
            {t(jokes[line])}
          </span>
          <RefreshCw size={14} aria-hidden />
          <span className={s.sr}> — {t("Show another joke")}</span>
        </button>
      )}
    </div>
  );
}

function subscribeFullscreen(notify: () => void) {
  document.addEventListener("fullscreenchange", notify);
  return () => document.removeEventListener("fullscreenchange", notify);
}

export default function HomeProjectShowcase({
  projects,
  totalProjectCount,
}: {
  projects: Item[];
  totalProjectCount: number;
}) {
  const [index, select] = useState(0);
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const screen = useRef<HTMLDivElement>(null);
  const [blocked, setBlocked] = useState(false);
  const fullscreen = useSyncExternalStore(
    subscribeFullscreen,
    () =>
      document.fullscreenEnabled ? (document.fullscreenElement ?? true) : false,
    () => false,
  );
  const expanded = !!fullscreen && fullscreen !== true;
  const active = projects[index] ?? projects[0];
  const hint = hints.get(active?.slug ?? "");
  const count = projects.length;
  function step(delta: number) {
    select((i) => (i + delta + count) % count);
  }
  return (
    <section
      id="selected-work"
      className={s.exhibit}
      data-tone={active?.tone}
      aria-labelledby="selected-work-title"
    >
      <div className={s.inner}>
        <header className={s.header}>
          <WorkHeading key={active?.id} slug={active?.slug} />
          <Link href="/projects">
            All projects <span>{number(totalProjectCount)}</span>{" "}
            <LayoutGrid size={16} />
          </Link>
        </header>
        {active && (
          <article className={s.stage}>
            <div className={s.title}>
              <span>
                {number(index + 1)} / {number(count)} <b /> {active.year}
              </span>
              <h3
                style={{
                  fontSize: `clamp(1.5rem, ${Math.min(25, 182 / active.title.length)}cqw, 4.6rem)`,
                }}
              >
                {active.title}
              </h3>
              <p>{active.summary}</p>
              <Link className={s.caseStudy} href={`/projects/${active.slug}`}>
                <T>Case study</T>
                <BookOpen size={17} />
              </Link>
            </div>
            <div className={s.visual}>
              <div
                className={s.screen}
                ref={screen}
                onPointerDown={(e) => {
                  start.current = null;
                  if (
                    count < 2 ||
                    expanded ||
                    !e.isPrimary ||
                    e.button !== 0 ||
                    e.pointerType === "mouse" ||
                    (e.target instanceof Element &&
                      e.target.closest("button, video"))
                  )
                    return;
                  start.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
                }}
                onPointerCancel={() => {
                  start.current = null;
                }}
                onPointerUp={(e) => {
                  const origin = start.current;
                  start.current = null;
                  if (origin?.id !== e.pointerId) return;
                  const dx = e.clientX - origin.x;
                  const dy = e.clientY - origin.y;
                  if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.6)) {
                    step(dx < 0 ? 1 : -1);
                  }
                }}
              >
                {projects.map((item) => (
                  <Poster
                    key={item.id + item.cover.url}
                    item={item}
                    active={item === active}
                  />
                ))}
                <Player key={active.id} item={active} />
                {fullscreen && !blocked && (
                  <button
                    type="button"
                    className={s.expand}
                    aria-label={
                      expanded ? "Exit full screen" : "View full screen"
                    }
                    onClick={() => {
                      const change = expanded
                        ? document.exitFullscreen()
                        : screen.current?.requestFullscreen();
                      change?.catch(() => setBlocked(true));
                    }}
                  >
                    {expanded ? <Minimize size={17} /> : <Maximize size={17} />}
                  </button>
                )}
              </div>
            </div>
            <div className={s.details}>
              {active.slug === "hackshastra-website" ? (
                <RegistrationTicket key={active.id} />
              ) : hint ? (
                <div className={s.sample}>
                  <Souvenir key={active.id} slug={active.slug} />
                  <em aria-hidden>
                    <Pointer size={14} /> {hint}
                  </em>
                </div>
              ) : null}
              <Stack item={active} />
              <div className={s.actions}>
                {active.links.live && (
                  <a
                    href={active.links.live}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <T>Live site</T>
                    <Globe size={16} />
                  </a>
                )}
                {active.links.github && (
                  <a
                    href={active.links.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Source code"
                    title="Source code"
                  >
                    Source code <Code2 size={17} />
                  </a>
                )}
              </div>
            </div>
          </article>
        )}
        <span className={s.sr} aria-live="polite">
          {active?.title}
        </span>
        {count > 1 && (
          <div className={s.controls}>
            <div
              className={s.index}
              role="group"
              aria-label="Select a project"
              onKeyDown={(e) => {
                if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
                 const buttons = Array.from(
                   e.currentTarget.querySelectorAll("button"),
                 );
                const current = buttons.indexOf(e.target as HTMLButtonElement);
                if (current === -1) return;
                 const next = {
                   Home: 0,
                   End: count - 1,
                   ArrowLeft: (current - 1 + count) % count,
                   ArrowRight: (current + 1) % count,
                 }[e.key];
                 if (next === undefined) return;
                e.preventDefault();
                select(next);
                buttons[next]?.focus({ preventScroll: true });
              }}
            >
              {projects.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={i === index}
                  onClick={() => select(i)}
                >
                  <div className={s.thumb} aria-hidden>
                    <Poster item={item} active />
                  </div>
                  <span>{number(i + 1)}</span>
                  <strong>{item.title}</strong>
                </button>
              ))}
            </div>
            <div className={s.arrows}>
              <button
                type="button"
                aria-label="Previous project"
                onClick={() => step(-1)}
              >
                <ArrowLeft size={20} />
              </button>
              <button
                type="button"
                aria-label="Next project"
                onClick={() => step(1)}
              >
                <ArrowRight size={20} />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
