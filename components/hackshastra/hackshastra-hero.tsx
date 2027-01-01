"use client";

import { T } from "@/components/site-language";
import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  MapPin,
  Shuffle,
  UsersRound,
} from "lucide-react";
import { hackshastra } from "@/data/hackshastra";
import {
  resolveHackShastraImages,
  type ResolvedHackShastraImages,
} from "@/lib/hackshastra-images";
import BrandImage from "./brand-image";
import BrandLink from "./brand-link";
import styles from "./hackshastra-hero.module.css";

const sections = [
  ["hs-story", "The idea"],
  ["hs-practice", "In practice"],
  ["hs-events", "The gatherings"],
  ["hs-people", "Our people"],
  ["hs-connect", "Your next step"],
];

const stamps = [
  { label: "Est. Nov 2024", accent: "red" },
  { label: "7+ Gatherings", accent: "paper" },
  { label: "5 Co-founders", accent: "cream" },
  { label: "Student Chapters", accent: "paper" },
] as const;

type TickerItem = {
  label: string;
  tag: string;
  accent: "red" | "cream";
  highlight?: boolean;
};

const tickerItems: readonly TickerItem[] = [
  { label: "IIIT Delhi", tag: "Pre-Meetup", accent: "red" },
  { label: "Gurugram", tag: "HackShastra 1.0", accent: "cream" },
  { label: "IPEC Ghaziabad", tag: "Campus Chapter", accent: "red" },
  { label: "SRM University–AP", tag: "TEXPO’26", accent: "cream" },
  { label: "Subharti Meerut", tag: "AI Hackathon", accent: "red" },
  {
    label: "Build · Belong · Become",
    tag: "Est. Nov 2024",
    accent: "cream",
    highlight: true,
  },
];

const tickerHalves = [0, 1] as const;
const tickerRepeats = [0, 1, 2] as const;

export default function HackShastraHero({
  images,
  finalSlide,
}: {
  images?: ResolvedHackShastraImages;
  finalSlide?: { url: string; alt: string };
}) {
  const resolved = images ?? resolveHackShastraImages();
  const last = finalSlide ?? resolved.boardMoments[0];
  const moments = [
    ...resolved.storyPhotos.map((photo, index) => ({
      src: photo.url,
      alt: photo.alt,
      title:
        photo.title ||
        (index === 0 ? "Strangers to teammates." : "Small starts. Big moments."),
      label:
        photo.label ||
        (index === 0 ? "The builder collective" : "Made of people"),
    })),
    ...(last
      ? [
          {
            src: last.url,
            alt: last.alt,
            title: "Good company. Great ideas.",
            label: "Better together",
          },
        ]
      : []),
  ];
  const [active, setActive] = useState(0);
  const visual = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reset = () => {
      cancelAnimationFrame(frame.current);
      visual.current?.style.removeProperty("--pointer-x");
      visual.current?.style.removeProperty("--pointer-y");
    };
    reduced.addEventListener("change", reset);
    window.addEventListener("portfolio:transition-start", reset);
    return () => {
      reset();
      reduced.removeEventListener("change", reset);
      window.removeEventListener("portfolio:transition-start", reset);
    };
  }, []);

  function move(event: PointerEvent<HTMLDivElement>) {
    if (
      event.pointerType !== "mouse" ||
      !window.matchMedia(
        "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
      ).matches
    )
      return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
    const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      visual.current?.style.setProperty("--pointer-x", `${x * 8}deg`);
      visual.current?.style.setProperty("--pointer-y", `${-y * 6}deg`);
    });
  }

  function resetPointer() {
    cancelAnimationFrame(frame.current);
    visual.current?.style.removeProperty("--pointer-x");
    visual.current?.style.removeProperty("--pointer-y");
  }

  function handleSwipeStart(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse") return;
    swipeStart.current = { x: event.clientX, y: event.clientY };
  }

  function handleSwipeEnd(event: PointerEvent<HTMLDivElement>) {
    if (!swipeStart.current || event.pointerType === "mouse") return;
    const dx = event.clientX - swipeStart.current.x;
    const dy = event.clientY - swipeStart.current.y;
    swipeStart.current = null;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      setActive((value) =>
        dx < 0
          ? (value + 1) % moments.length
          : (value - 1 + moments.length) % moments.length,
      );
    }
  }

  return (
    <section className={styles.hero} aria-labelledby="hs-title" data-hs-hero>
      <div className={styles.topline} data-hackshastra-intro>
        <div className={styles.brand}>
          <Image
            src={resolved.logo}
            alt=""
            width={38}
            height={38}
            unoptimized
            className={styles.logo}
          />
          <span>HackShastra</span>
        </div>
        <div className={styles.toplineMeta}>
          <span className={styles.chapterStamp}>
            <MapPin size={12} strokeWidth={2.2} aria-hidden="true" />
            India · Student Collective
          </span>
        </div>
      </div>

      <div className={styles.main}>
        <div className={styles.copy}>
          <div className={styles.stamps} data-hackshastra-intro>
            {stamps.map((stamp) => (
              <span
                key={stamp.label}
                className={styles.stamp}
                data-accent={stamp.accent}
              >
                {stamp.label}
              </span>
            ))}
          </div>

          <h1
            id="hs-title"
            className={styles.title}
            data-hackshastra-intro
          >
            <span>
              <T>Big ideas</T>
              <span className={styles.period}>.</span>
            </span>
            <span className={styles.titleRow}>
              <T>Built</T>{" "}
              <span className={styles.togetherPill}>
                <T>together.</T>
              </span>
            </span>
          </h1>

          <p className={styles.lede} data-hackshastra-intro>
            <T>
              HackShastra is a student-led technology community, co-founded by
              Tanmay Tiwari. A place for bold ideas, shared learning, and
              building together.
            </T>
          </p>

          <div className={styles.actions} data-hackshastra-intro>
            <BrandLink href={hackshastra.website} className={styles.primary}>
              <T>Enter HackShastra</T>
            </BrandLink>
            <a href="#hs-story" className={styles.storyLink}>
              <T>Our story</T> <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div
          className={styles.visual}
          ref={visual}
          onPointerMove={move}
          onPointerLeave={resetPointer}
        >
          <span className={styles.visualStamp} aria-hidden="true">
            <span className={styles.visualStampIcon}>
              <Shuffle size={12} strokeWidth={2.2} />
            </span>
            Tap stack to shuffle
          </span>

          <div
            className={styles.stack}
            data-hs-velocity-stack
            onPointerDown={handleSwipeStart}
            onPointerUp={handleSwipeEnd}
            onPointerCancel={() => {
              swipeStart.current = null;
            }}
          >
            {moments.map((moment, index) => {
              const position =
                (index - active + moments.length) % moments.length;
              return (
                <figure
                  key={moment.src}
                  className={styles.photo}
                  data-position={position}
                  aria-hidden={position !== 0}
                >
                  <div className={styles.image}>
                    <BrandImage
                      src={moment.src}
                      alt={moment.alt}
                      sizes="(max-width: 759px) 76vw, 40vw"
                      priority={index === 0}
                    />
                  </div>
                  <figcaption>
                    <span>{moment.title}</span>
                    <span className={styles.photoNumber}>
                      0{index + 1} / 0{moments.length}
                    </span>
                  </figcaption>
                </figure>
              );
            })}
            <button
              type="button"
              className={styles.nextPhoto}
              onClick={() => setActive((value) => (value + 1) % moments.length)}
              aria-label="Show next community photo"
            />
          </div>

          <div className={styles.sticker} aria-hidden="true">
            <span className={styles.stickerIcon}>
              <UsersRound size={20} strokeWidth={2} />
            </span>
            <span>
              You don’t have
              <br />
              to build alone.
            </span>
          </div>

          <div className={styles.photoControls}>
            <p aria-live="polite" aria-atomic="true">
              {moments[active]?.label}
            </p>
            <div className={styles.dots} aria-label="Community photos">
              {moments.map((moment, index) => (
                <button
                  key={moment.src}
                  type="button"
                  aria-label={`Show photo ${index + 1}: ${moment.title}`}
                  aria-pressed={active === index}
                  onClick={() => setActive(index)}
                >
                  <span />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className={styles.bottom}>
        <div
          className={styles.ticker}
          role="region"
          aria-label="HackShastra chapters and gatherings"
        >
          <p className={styles.srOnly}>
            HackShastra gatherings and chapters across IIIT Delhi, Gurugram,
            IPEC Ghaziabad, SRM University–AP, and Subharti Meerut. Build,
            belong, become.
          </p>
          <div className={styles.tickerViewport} aria-hidden="true">
            <div className={styles.tickerTrack}>
              {tickerHalves.map((half) => (
                <div
                  key={half}
                  className={styles.tickerHalf}
                  data-duplicate={half === 1 ? "true" : undefined}
                >
                  {tickerRepeats.map((repeat) => (
                    <div
                      key={`${half}-${repeat}`}
                      className={styles.tickerGroup}
                      data-repeat={repeat > 0 ? "true" : undefined}
                    >
                      {tickerItems.map((item) => (
                        <div
                          key={`${half}-${repeat}-${item.label}`}
                          className={styles.tickerItem}
                          data-accent={item.accent}
                          data-highlight={item.highlight ? "true" : undefined}
                        >
                          <span className={styles.tickerChip}>
                            <span className={styles.tickerTag}>{item.tag}</span>
                            <span className={styles.tickerLabel}>
                              {item.label}
                            </span>
                          </span>
                          <svg
                            className={styles.tickerSpark}
                            data-accent={item.accent}
                            viewBox="0 0 12 12"
                            width="11"
                            height="11"
                            aria-hidden="true"
                          >
                            <path
                              fill="currentColor"
                              d="M6 0L7.5 4.5L12 6L7.5 7.5L6 12L4.5 7.5L0 6L4.5 4.5Z"
                            />
                          </svg>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.bottomBar}>
          <a href="#hs-story" className={styles.scrollCue}>
            <span>
              <ArrowDown size={15} aria-hidden="true" />
            </span>
            <span>Scroll to explore</span>
          </a>
          <nav aria-label="HackShastra page sections" className={styles.index}>
            {sections.map(([id, label], index) => (
              <a key={id} href={`#${id}`}>
                <span>0{index + 1}</span>
                {label}
                {index === sections.length - 1 && (
                  <ArrowUpRight size={13} aria-hidden="true" />
                )}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </section>
  );
}
