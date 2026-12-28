"use client";

import Image from "next/image";
import localFont from "next/font/local";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cloudinaryLoader } from "@/lib/cloudinary/urls";
import { waitForPreloaderReveal } from "@/lib/preloader-ready";
import { useInitialPageEntrance } from "./animations/page-entrance";
import { drawPortraitCode } from "./animations/portrait-code";
import styles from "./home-hero.module.css";

const handwriting = localFont({
  src: "../app/fonts/reenie-beanie-latin.woff2",
  weight: "400",
  display: "swap",
});

const glyphs = [
  "git push",
  "✦",
  "404",
  "useState",
  "⌘ K",
  ".tsx",
  "01",
  "npm run dev",
  "=>",
  "px",
  "{ }",
  "⌘ Z",
  "merge",
  "✳",
  "localhost",
  "</>",
  "∞",
  "200 OK",
  "New Delhi",
  "npm i",
  "HackShastra",
  "Δ",
  "0xFF",
  "⌁",
  "return",
  "git init",
  "DevNDez",
  "async",
  "✧",
  "hackathon",
  "npm test",
  "React",
  "↗",
  "pull request",
  "git add .",
  "Next.js",
  "[]",
  "projects",
  "await",
  "GSAP",
];

function Glyphs() {
  return (
    <div className={styles.field} data-hero-field aria-hidden="true">
      {[0, 1, 2].map((depth) => (
        <div key={depth}>
          {glyphs.map((glyph, i) => {
            if (i % 3 !== depth) return null;
            const angle = (i * 2.4) % (2 * Math.PI);
            const vars = {
              "--x": `${Math.round(Math.cos(angle) * 58)}vw`,
              "--y": `${Math.round(Math.sin(angle) * 54)}svh`,
              "--angle": `${Math.round(Math.sin(i) * 19)}deg`,
              animationDelay: `-${(i * 5731) % 16000}ms`,
              animationDuration: `${17 + (i % 5) - depth * 3}s`,
              fontSize: `${13 + depth * 3 + (i % 2)}px`,
            } as CSSProperties;
            return (
              <span key={glyph} style={vars}>
                {glyph}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Greeting({
  name,
  email,
  tagline,
}: {
  name: string;
  email: string;
  tagline: string;
}) {
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);
  const lines = [
    [`Hi, I’m ${name}`, ""],
    ["Try my hat!", "My glasses do tricks too."],
    ["I write code.", "Sometimes it even runs."],
    ["I build communities.", "Co-founder of HackShastra"],
    ["Why the motion?", tagline],
    ["Still here?", "I like your curiosity."],
    ["Let’s talk ↗", "Click to copy my email"],
    [copied ? "Email copied ✓" : "Here’s my email", email],
  ];
  const [text, hint] = lines[step];

  async function next() {
    if (step === lines.length - 2) {
      try {
        await navigator.clipboard.writeText(email);
        setCopied(true);
      } catch {
        setCopied(false);
      }
    }
    setStep((step + 1) % lines.length);
  }

  return (
    <div className={styles.greeting} data-hero-aside data-hero-greeting>
      <button
        type="button"
        onClick={next}
        data-copied={(step === lines.length - 1 && copied) || undefined}
        aria-live="polite"
        aria-label={
          step === lines.length - 2 ? "Let’s talk. Copy my email" : undefined
        }
      >
        <span key={step}>{text}</span>
        <Image
          className={styles.wave}
          alt=""
          src="/hero/wave.webp"
          width={184}
          height={244}
          unoptimized
          loading="eager"
        />
      </button>
      {hint && (
        <span
          className={styles.hint}
          data-persistent={step >= lines.length - 2 || undefined}
          key={hint}
        >
          {hint === email ? <a href={`mailto:${email}`}>{email}</a> : hint}
        </span>
      )}
    </div>
  );
}

interface HeroPortraitProps {
  imageSrc: string;
  imageAlt: string;
  fullName: string;
  email: string;
  tagline: string;
}

export default function HeroPortrait({
  imageSrc,
  imageAlt,
  fullName,
  email,
  tagline,
}: HeroPortraitProps) {
  const face = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const trick = useRef({ hat: 0, glasses: 0 });
  const initialEntrance = useInitialPageEntrance();

  useEffect(() => {
    const image = face.current;
    const surface = canvas.current;
    const hero = image?.closest<HTMLElement>("[data-home-hero]");
    const field = hero?.querySelector<HTMLElement>("[data-hero-field]");
    if (!image || !surface || !hero || !field) return;
    const lifetime = new AbortController();
    const { signal } = lifetime;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");

    const drift = (event: PointerEvent) => {
      if (
        event.pointerType !== "mouse" ||
        motion.matches ||
        window.scrollY > window.innerHeight * 0.15
      )
        return;
      const dx = 1 - (2 * event.clientX) / window.innerWidth;
      const dy = 1 - (2 * event.clientY) / window.innerHeight;
      field.style.setProperty("--dx", `${dx * 15}px`);
      field.style.setProperty("--dy", `${dy * 10}px`);
    };
    hero.addEventListener("pointermove", drift, { signal });

    const enhance = async () => {
      await waitForPreloaderReveal(signal);
      if (signal.aborted) return;
      try {
        await image.decode();
        if (!signal.aborted)
          drawPortraitCode(image, surface, signal, initialEntrance);
      } catch {
        // A blocked image or canvas still leaves the server-rendered portrait in place.
      }
    };
    void enhance();
    return () => lifetime.abort();
  }, [imageSrc, initialEntrance]);

  function playTrick(button: HTMLButtonElement, accessory: "hat" | "glasses") {
    const target = button.firstElementChild;
    if (!target) return;
    const activeTrick = () =>
      target.getAnimations().find((effect) => effect instanceof CSSAnimation);
    if (activeTrick()) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      target.classList.toggle(styles.tipped);
      return;
    }
    target.classList.remove(styles.tipped);
    const moves =
      accessory === "hat"
        ? [styles.tip, styles.spin, styles.flip]
        : [styles.peek, styles.wiggle, styles.tumble];
    const move = moves[trick.current[accessory]++ % moves.length];
    target.classList.add(move);
    const reset = () => target.classList.remove(move);
    const animation = activeTrick();
    if (animation) void animation.finished.then(reset, reset);
    else reset();
  }

  return (
    <>
      <Glyphs />
      <div className={styles.stage}>
        <div className={styles.portrait} data-hero-stage>
          <div className={styles.face} data-hero-face>
            <Image
              ref={face}
              alt={imageAlt}
              src={imageSrc}
              fill
              preload
              sizes="(max-width: 820px) 52vw, 35vh"
              loader={imageSrc.startsWith("/") ? undefined : cloudinaryLoader}
              crossOrigin="anonymous"
              draggable={false}
            />
            <div className={styles.code} data-hero-code aria-hidden="true">
              <canvas ref={canvas} />
            </div>
          </div>
          <div className={styles.glasses} data-hero-glasses>
            <button
              type="button"
              aria-label="Play with the glasses"
              onClick={(event) => playTrick(event.currentTarget, "glasses")}
            >
              <span>
                <Image
                  alt=""
                  src="/hero/glasses.webp"
                  width={1200}
                  height={372}
                  loading="eager"
                  unoptimized
                  draggable={false}
                />
              </span>
            </button>
          </div>
          <div className={styles.hat} data-hero-hat>
            <button
              type="button"
              aria-label="Tip the hat"
              onClick={(event) => playTrick(event.currentTarget, "hat")}
            >
              <Image
                alt=""
                src="/hero/beanie.webp"
                width={864}
                height={555}
                loading="eager"
                unoptimized
                draggable={false}
              />
            </button>
          </div>
          <div
            className={`${styles.note} ${handwriting.className}`}
            data-hero-aside
            data-hero-note
          >
            {fullName}
            <span>
              ,<br />
              if we’re being formal
            </span>
            <svg viewBox="0 0 110 42" aria-hidden="true">
              <path d="M4 3C19 35 59 41 104 31m-10-8 11 8-10 8" />
            </svg>
          </div>
          <Greeting
            name={fullName.split(/\s+/)[0]}
            email={email}
            tagline={tagline}
          />
        </div>
      </div>
    </>
  );
}
