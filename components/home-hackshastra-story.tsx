"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlarmClock,
  Annoyed,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bot,
  QrCode,
  Sheet,
  Shirt,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { observeInView } from "@/components/animations/observe-in-view";
import { T, useText } from "@/components/site-language";
import { cloudinaryLoader } from "@/lib/cloudinary/urls";
import type { HackShastraStoryPhoto } from "@/lib/validators/schemas";

type Props = {
  founderName: string;
  eventCount: number;
  logo: string;
  storyPhotos: HackShastraStoryPhoto[];
};

const organizerJokes = [
  ["“Ask the organizers.”", "Oh, right. That’s me.", Annoyed, "none"],
  [
    "Participant → Organizer",
    "Same all-nighter. More spreadsheets.",
    Sheet,
    "#80e5ac",
  ],
  [
    "I came for the free T-shirt.",
    "Now I need everyone’s size.",
    Shirt,
    "#93cfff",
  ],
  [
    "I used to ask for the Wi-Fi.",
    "Now I’m a walking QR code.",
    QrCode,
    "#ffb0d6",
  ],
  [
    "I finally set the deadline.",
    "I still need an extension.",
    AlarmClock,
    "#ff8274",
  ],
  ["“Who are your teammates?”", "Claude Code and Codex.", Bot, "#c9a4ff"],
] as const;

function OrganizerAside() {
  const t = useText();
  const [index, setIndex] = useState(0);
  const [setup, punchline, Icon, fill] = organizerJokes[index];

  return (
    <button
      type="button"
      className="hackshastra-story-aside"
      onClick={() => setIndex((i) => (i + 1) % organizerJokes.length)}
      title={t("Show another joke")}
    >
      <span aria-live="polite" aria-atomic="true">
        <span key={index}>
          <strong>{t(setup)}</strong> {t(punchline)}
        </span>
      </span>
      <Icon size={32} fill={fill} aria-hidden="true" />
      <span className="sr-only"> — {t("Show another joke")}</span>
    </button>
  );
}

function StoryGallery({ photos }: { photos: HackShastraStoryPhoto[] }) {
  const [index, setIndex] = useState(0);
  const count = photos.length;
  const active = index % count;
  const next = () => setIndex((current) => (current + 1) % count);

  return (
    <div
      ref={observeInView}
      className="hackshastra-story-gallery"
      role="region"
      aria-roledescription="carousel"
      aria-label="HackShastra event photos"
    >
      <div className="hackshastra-story-gallery-frame">
        {photos.map((photo, i) => (
          <Image
            key={photo.id}
            className="hackshastra-story-gallery-slide"
            aria-hidden={i !== active}
            src={photo.url}
            loader={cloudinaryLoader}
            alt={photo.alt || photo.label || "HackShastra community photo"}
            width={1200}
            height={750}
            sizes="(max-width: 767px) 92vw, (max-width: 1400px) 47vw, 620px"
          />
        ))}
        {/* The progress animation is the desktop clock, including hover/focus pauses. */}
        {count > 1 && (
          <span
            key={active}
            className="hackshastra-story-gallery-progress"
            aria-hidden="true"
            onAnimationEnd={next}
          />
        )}
      </div>
      <div className="hackshastra-story-gallery-controls">
        <p className="hackshastra-story-caption">
          {count > 1 && (
            <span>
              {String(active + 1).padStart(2, "0")} /{" "}
              {String(count).padStart(2, "0")}
            </span>
          )}
          {photos[active].label}
        </p>
        {count > 1 && (
          <div className="hackshastra-story-gallery-buttons">
            <button
              type="button"
              aria-label="Show previous community photo"
              onClick={() =>
                setIndex((current) => (current + count - 1) % count)
              }
            >
              <ArrowLeft size={19} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Show next community photo"
              onClick={next}
            >
              <ArrowRight size={19} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function HomeHackShastraStory({
  founderName,
  eventCount,
  logo,
  storyPhotos,
}: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const reveal = revealRef.current;
    if (!section || !reveal) return;

    const hashFrame =
      window.location.hash === `#${section.id}`
        ? requestAnimationFrame(() =>
            section.scrollIntoView({ block: "start" }),
          )
        : 0;
    let disposed = false;
    let motion: gsap.MatchMedia | undefined;

    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
      .then(([{ gsap }, { ScrollTrigger }]) => {
        if (disposed) return;
        gsap.registerPlugin(ScrollTrigger);
        motion = gsap.matchMedia();
        motion.add("(prefers-reduced-motion: no-preference)", () => {
          // Scale a rounded layer to the same diameter on both axes. Measure
          // on refresh so scrolling only changes the compositor transform.
          const diameter = () =>
            Math.hypot(reveal.clientWidth, reveal.clientHeight) + 2;
          gsap.set(reveal, { borderRadius: "50%" });
          gsap.fromTo(
            reveal,
            { scaleX: 0, scaleY: 0 },
            {
              scaleX: () => diameter() / reveal.clientWidth,
              scaleY: () => diameter() / reveal.clientHeight,
              ease: "sine.inOut",
              scrollTrigger: {
                trigger: section,
                start: "top 55%",
                end: "top top",
                scrub: 0.85,
                invalidateOnRefresh: true,
              },
            },
          );

          // The journey above can change height after its content loads.
          const observer = new ResizeObserver(() =>
            ScrollTrigger.refresh(true),
          );
          const journey = document.getElementById("journey");
          if (journey) observer.observe(journey);
          observer.observe(document.body);
          return () => observer.disconnect();
        });
      })
      .catch(() => {
        motion?.revert();
      });

    return () => {
      disposed = true;
      cancelAnimationFrame(hashFrame);
      motion?.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="hackshastra-story"
      className="hackshastra-story"
      aria-labelledby="hackshastra-story-title"
    >
      <div
        ref={revealRef}
        className="hackshastra-story-reveal"
        aria-hidden="true"
      />
      <div className="hackshastra-story-inner">
        <div className="hackshastra-story-topline">
          <div className="hackshastra-story-brand">
            <Image src={logo} alt="" width={60} height={60} unoptimized />
            <div>
              <strong>HackShastra</strong>
              {founderName} · Co-founder
            </div>
          </div>
          <OrganizerAside />
          <p className="hackshastra-story-count">
            <strong>{eventCount}</strong>{" "}
            <span>
              {eventCount === 1 ? "event" : "events"} in the portfolio archive
            </span>
          </p>
        </div>
        <div className="hackshastra-story-intro">
          <div className="hackshastra-story-thesis">
            <h2 id="hackshastra-story-title">
              <span>
                <T>Why aren’t we</T>
              </span>{" "}
              <span>
                <T>building more?</T>
              </span>
            </h2>
            <p>
              I co-founded HackShastra to help students find teammates and build
              projects together. I organized HackShastra 1.0 and mentored teams
              at the Gurugram finale.
            </p>
            <div className="hackshastra-story-actions">
              <Link
                className="hackshastra-story-link"
                href="/hackshastra#hs-events"
              >
                Explore HackShastra events
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <a
                className="hackshastra-story-link hackshastra-story-link-secondary"
                href="https://hack-shastra.vercel.app/"
                target="_blank"
                rel="noreferrer"
              >
                <T>Visit HackShastra</T>
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            </div>
          </div>
          <StoryGallery photos={storyPhotos} />
        </div>
      </div>
    </section>
  );
}
