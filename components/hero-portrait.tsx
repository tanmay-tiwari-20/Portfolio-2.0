"use client";

import Image from "next/image";
import localFont from "next/font/local";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cloudinaryLoader } from "@/lib/cloudinary/urls";
import {
  waitForPreloaderRelease,
  waitForPreloaderReveal,
} from "@/lib/preloader-ready";
import { observeInView } from "./animations/observe-in-view";
import { useInitialPageEntrance } from "./animations/page-entrance";
import { drawPortraitCode } from "./animations/portrait-code";
import styles from "./home-hero.module.css";
import { useText, useSiteLanguage } from "./site-language";

const handwriting = localFont({
  src: "../app/fonts/reenie-beanie-latin.woff2",
  weight: "400",
  display: "swap",
});

const accents = [
  "git push",
  "✦",
  "404",
  ".tsx",
  "=>",
  "{ }",
  "✳",
  "</>",
  "∞",
  "200 OK",
  "New Delhi",
  "HackShastra",
  "0xFF",
  "DevNDez",
  "✧",
  "↗",
];

function Glyphs({ technologies }: { technologies: string[] }) {
  const glyphs = technologies.flatMap((tech, i) => {
    const accent = accents[i];
    return accent ? [tech, accent] : [tech];
  });
  return (
    <div className={styles.field} data-hero-field aria-hidden="true">
      {[0, 1, 2].map((depth) => (
        <div key={depth}>
          {glyphs.map((glyph, i) => {
            if (i % 3 !== depth) return null;
            const angle = (i * 2.4) % (2 * Math.PI);
            const duration = 17 + (i % 5) - depth * 3;
            const vars = {
              "--x": `${Math.round(Math.cos(angle) * 58)}vw`,
              "--y": `${Math.round(Math.sin(angle) * 54)}svh`,
              "--angle": `${Math.round(Math.sin(i) * 19)}deg`,
              animationDelay: `-${duration * (((i * 37) % 100) / 100)}s`,
              animationDuration: `${duration}s`,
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

function Greeting({ name, email }: { name: string; email: string }) {
  const [step, setStep] = useState(0);
  const language = useSiteLanguage();
  const translate = useText();
  const t = (text: string) => (language === "hi-Latn" ? text : translate(text));
  const [copied, setCopied] = useState(false);
  const lines = [
    [`${t("Hi, I’m")} ${name}`, ""],
    ["Try my hat!", "My glasses do tricks too."],
    ["I write code.", "Sometimes it even runs."],
    ["I build communities.", "Co-founder at HackShastra"],
    ["Hackathon mentor", "I help teams turn ideas into working demos."],
    ["Still here?", "I like your curiosity."],
    [`${t("Let’s talk")} ↗`, "Click to copy my email"],
    [copied ? `${t("Email copied")} ✓` : "Here’s my email", email],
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
          step === lines.length - 2 ? t("Click to copy my email") : undefined
        }
      >
        <span key={step} className={step ? styles.reply : undefined}>
          {t(text)}
        </span>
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
          {hint === email ? <a href={`mailto:${email}`}>{email}</a> : t(hint)}
        </span>
      )}
    </div>
  );
}

interface HeroPortraitProps {
  technologies: string[];
  imageSrc: string;
  imageAlt: string;
  fullName: string;
  email: string;
}

export default function HeroPortrait({
  technologies,
  imageSrc,
  imageAlt,
  fullName,
  email,
}: HeroPortraitProps) {
  const face = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const trick = useRef({ hat: 0, glasses: 0 });
  const initialEntrance = useInitialPageEntrance();
  const language = useSiteLanguage();
  const t = useText();
  const burstPlayed = useRef(false);

  useEffect(() => {
    const image = face.current;
    const surface = canvas.current;
    const hero = image?.closest<HTMLElement>("[data-home-hero]");
    const field = hero?.querySelector<HTMLElement>("[data-hero-field]");
    if (!image || !surface || !hero || !field) return;
    const lifetime = new AbortController();
    const { signal } = lifetime;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");

    const stopObserving = observeInView(hero);

    // Expand the already drifting layers together, then let their individual
    // loops continue without resetting positions or replaying on navigation.
    if (initialEntrance && !burstPlayed.current) {
      void waitForPreloaderRelease(signal).then(() => {
        if (signal.aborted || motion.matches || window.scrollY > 30) return;
        burstPlayed.current = true;
        const faceBox = image.getBoundingClientRect();
        const top = field.getBoundingClientRect().top;
        const origin = `50% ${faceBox.top - top + faceBox.height * 0.42}px`;
        // GSAP reads the field transform when the scroll scene initializes.
        // Animate only its children so a fast fallback can't capture scale .01.
        for (const layer of field.children) {
          const burst = layer.animate(
            [
              { scale: "0.01", transformOrigin: origin },
              { scale: "1", transformOrigin: origin },
            ],
            { duration: 1150, easing: "cubic-bezier(.09,.76,.22,1)" },
          );
          signal.addEventListener("abort", () => burst.cancel(), {
            once: true,
          });
        }
      });
    }

    hero
      .querySelectorAll<HTMLElement>("[data-play-word]")
      .forEach((word, i) => {
        let bounce: Animation | undefined;
        const play = () => {
          if (motion.matches) return;
          bounce?.cancel();
          const tilt = i % 2 ? 4 : -4;
          bounce = word.animate(
            [
              { scale: "1", rotate: "0deg", translate: "0 0" },
              {
                scale: "1.04 .92",
                rotate: "0deg",
                translate: "0 0",
                offset: 0.14,
              },
              {
                scale: ".98 1.09",
                rotate: `${tilt}deg`,
                translate: "0 -10%",
                offset: 0.38,
              },
              {
                scale: "1.01 .98",
                rotate: `${-tilt * 0.3}deg`,
                translate: "0 1%",
                offset: 0.72,
              },
              { scale: "1", rotate: "0deg", translate: "0 0" },
            ],
            { duration: 470, easing: "ease-out" },
          );
        };
        word.addEventListener(
          "pointerenter",
          (event) => {
            if (event.pointerType === "mouse") play();
          },
          { signal },
        );
        word.addEventListener("pointerdown", play, { signal });
        signal.addEventListener("abort", () => bounce?.cancel(), {
          once: true,
        });
      });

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
    return () => {
      stopObserving?.();
      lifetime.abort();
    };
  }, [imageSrc, initialEntrance, language]);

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
      <Glyphs technologies={technologies} />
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
              aria-label={t("Play with the glasses")}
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
              aria-label={t("Tip the hat")}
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
              {t("if we’re being formal")}
            </span>
            <svg viewBox="0 0 110 42" aria-hidden="true">
              <path d="M4 3C19 35 59 41 104 31m-10-8 11 8-10 8" />
            </svg>
          </div>
          <Greeting name={fullName.split(/\s+/)[0]} email={email} />
        </div>
      </div>
    </>
  );
}
