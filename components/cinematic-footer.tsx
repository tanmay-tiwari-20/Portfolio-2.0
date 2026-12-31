"use client";

import { createFooterBands } from "@/components/animations/footer-bands";
import { observeInView } from "@/components/animations/observe-in-view";
import { T, useText } from "@/components/site-language";
import Image, { type ImageLoaderProps } from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUp, ArrowUpRight, Pause, Play } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cloudinaryLoader, getOptimizedUrl } from "@/lib/cloudinary/urls";
import {
  isLightHexColor,
  resolveHomeFooterBackground,
} from "@/lib/home-footer";
import { getSocialDisplayLabel } from "@/lib/social-label";
import type { HomeFooterImage, SocialLink } from "@/lib/validators/schemas";
import styles from "./cinematic-footer.module.css";

const defaultRows = [
  ["LET’S WORK", "TOGETHER"],
  ["SHARE WHAT", "YOU KNOW"],
  ["MAKE AN", "IMPACT"],
  ["LEARN BY", "BUILDING"],
];
const reducedMotion = "(prefers-reduced-motion: reduce)";

function trackPortrait(frame: HTMLSpanElement, card: HTMLSpanElement) {
  const motion = matchMedia(reducedMotion);
  let pointer: { x: number; y: number } | null = null;
  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;
  let lastTime = 0;
  let raf = 0;

  function update(now: number) {
    raf = 0;
    if (pointer) {
      // Measure the stationary frame, once per rendered frame when input changes.
      const { left, top, width, height } = frame.getBoundingClientRect();
      const normalize = (value: number) =>
        Math.max(-0.5, Math.min(0.5, value - 0.5));
      targetX = -normalize((pointer.y - top) / height) * 14;
      targetY = normalize((pointer.x - left) / width) * 18;
      frame.toggleAttribute("data-tilting", true);
      pointer = null;
    }
    const dt = lastTime ? Math.min(now - lastTime, 50) : 16;
    const blend = 1 - Math.exp(-dt / 85);
    x += (targetX - x) * blend;
    y += (targetY - y) * blend;
    const settled = Math.abs(targetX - x) + Math.abs(targetY - y) < 0.035;
    if (settled) {
      x = targetX;
      y = targetY;
    }
    if (x || y)
      card.style.transform = `perspective(900px) rotateX(${x}deg) rotateY(${y}deg)`;
    else card.style.removeProperty("transform");
    lastTime = settled ? 0 : now;
    if (!settled) schedule();
  }

  function schedule() {
    if (!raf && !motion.matches) raf = requestAnimationFrame(update);
  }

  function move(event: PointerEvent) {
    if (event.pointerType === "touch" || motion.matches) return;
    pointer = { x: event.clientX, y: event.clientY };
    schedule();
  }

  function leave() {
    frame.removeAttribute("data-tilting");
    pointer = null;
    targetX = targetY = 0;
    if (raf || x || y) schedule();
  }

  function reset() {
    cancelAnimationFrame(raf);
    frame.removeAttribute("data-tilting");
    pointer = null;
    raf = lastTime = targetX = targetY = x = y = 0;
    card.style.removeProperty("transform");
  }

  frame.addEventListener("pointermove", move, { passive: true });
  frame.addEventListener("pointerleave", leave);
  frame.addEventListener("pointercancel", leave);
  motion.addEventListener("change", reset);
  return () => {
    frame.removeEventListener("pointermove", move);
    frame.removeEventListener("pointerleave", leave);
    frame.removeEventListener("pointercancel", leave);
    motion.removeEventListener("change", reset);
    reset();
  };
}

function portraitLoader({ src, width }: ImageLoaderProps) {
  return getOptimizedUrl(src, width, Math.round(width * 1.25));
}

export default function CinematicFooter({
  images,
  name,
  socials,
  year,
}: {
  images: HomeFooterImage[];
  name: string;
  socials: SocialLink[];
  year: number;
}) {
  const [{ active, previous }, setSlide] = useState({
    active: 0,
    previous: -1,
  });
  const [paused, setPaused] = useState(false);
  const t = useText();
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLSpanElement>(null);
  const card = useRef<HTMLSpanElement>(null);
  const lettering = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bands = useRef<ReturnType<typeof createFooterBands>>(undefined);
  const textTransition = useRef<Animation | null>(null);
  const pendingSlide = useRef<symbol | null>(null);
  const hasGallery = images.length > 1;
  const portrait = images[active] ?? images[0];
  const defaults = defaultRows[active % defaultRows.length];
  const topText = portrait?.topText || defaults[0];
  const bottomText = portrait?.bottomText || defaults[1];
  const rows = [topText, bottomText];
  const hasDistinctText =
    active > 0 || Boolean(portrait?.topText || portrait?.bottomText);
  const activeBackground = resolveHomeFooterBackground(
    portrait?.backgroundColor,
    active,
  );
  const previousBackground =
    previous >= 0
      ? resolveHomeFooterBackground(images[previous]?.backgroundColor, previous)
      : activeBackground;

  // Changing the mask or pausing the rings doesn't change any image URLs.
  const slides = useMemo(
    () =>
      images.map((image, index) => (
        <Image
          key={index}
          loader={
            image.fit === "contain" || image.position
              ? cloudinaryLoader
              : portraitLoader
          }
          src={image.url}
          alt={images.length === 1 ? image.alt : ""}
          fill
          sizes="(max-width: 640px) 46vw, (max-width: 1600px) 22vw, 352px"
          style={{ objectFit: image.fit, objectPosition: image.position }}
          data-footer-photo={index}
        />
      )),
    [images],
  );

  useLayoutEffect(() => {
    const element = stage.current;
    if (!element || !canvas.current) return;
    const motion = matchMedia(reducedMotion);
    const renderer = createFooterBands(canvas.current, element, motion);
    bands.current = renderer;
    const stopObserving = observeInView(element, renderer?.sync);
    function stopMotion() {
      if (!motion.matches) return;
      textTransition.current?.cancel();
      setSlide(({ active }) => ({ active, previous: -1 }));
    }
    motion.addEventListener("change", stopMotion);
    return () => {
      stopObserving?.();
      renderer?.dispose();
      bands.current = undefined;
      motion.removeEventListener("change", stopMotion);
      textTransition.current?.cancel();
      pendingSlide.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    bands.current?.setText(topText, bottomText);
  }, [topText, bottomText, activeBackground]);

  useLayoutEffect(() => {
    bands.current?.sync();
  }, [paused]);

  useEffect(() => {
    if (frame.current && card.current)
      return trackPortrait(frame.current, card.current);
  }, [hasGallery]);

  useLayoutEffect(() => {
    pendingSlide.current = null;
    textTransition.current?.cancel();
    textTransition.current = null;

    // The new words are in the DOM now, and the ring keeps the same rotation.
    if (previous >= 0 && lettering.current) {
      textTransition.current = lettering.current.animate(
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: 460, delay: 65, easing: "ease-out", fill: "backwards" },
      );
    }
  }, [active, previous]);

  async function nextImage() {
    if (!hasGallery || !card.current || pendingSlide.current || previous >= 0)
      return;
    const request = Symbol();
    pendingSlide.current = request;
    const photos = card.current.querySelectorAll<HTMLImageElement>(
      "[data-footer-photo]",
    );
    let next = active;
    // Keep the current slide in place until a usable photo is ready.
    for (let step = 1; step < photos.length; step++) {
      const index = (active + step) % photos.length;
      const photo = photos[index];
      photo.loading = "eager";
      try {
        await photo.decode();
        next = index;
        break;
      } catch {
        if (pendingSlide.current !== request) return;
      }
    }
    if (pendingSlide.current !== request) return;
    if (next === active) {
      pendingSlide.current = null;
      return;
    }

    const motion = matchMedia(reducedMotion);
    if (lettering.current && !motion.matches) {
      const fadeOut = lettering.current.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        {
          duration: 165,
          easing: "ease-in-out",
          fill: "forwards",
        },
      );
      textTransition.current = fadeOut;
      await fadeOut.finished.catch(() => {});
    }
    if (pendingSlide.current === request) {
      setSlide({ active: next, previous: motion.matches ? -1 : active });
    }
  }

  const photos = (
    <span className={styles.portraitFrame} data-footer-portrait ref={frame}>
      <span className={styles.photos} data-footer-card ref={card}>
        {slides.map((image, index) => (
          <span
            key={index}
            className={styles.photo}
            data-current={index === active}
            data-previous={index === previous}
            data-entering={index === active && previous >= 0}
          >
            {image}
          </span>
        ))}
      </span>
    </span>
  );

  return (
    <footer
      aria-labelledby="home-footer-title"
      className={styles.footer}
      style={{ backgroundColor: previousBackground }}
      data-cinematic-footer
    >
      <div
        className={styles.panel}
        data-light-bg={isLightHexColor(activeBackground) ? "true" : undefined}
        data-footer-plane
      >
        {previous >= 0 && (
          <div
            aria-hidden="true"
            className={styles.colorReveal}
            data-footer-background
            key={active}
            onAnimationEnd={() => setSlide({ active, previous: -1 })}
            style={{ backgroundColor: activeBackground }}
          />
        )}
        <h2 id="home-footer-title" className="sr-only">
          <T>Let’s work together</T>
        </h2>
        <div
          className={styles.stage}
          data-footer-stage
          data-paused={paused}
          ref={stage}
        >
          <div
            className={styles.bands}
            data-footer-bands
            aria-hidden="true"
            ref={lettering}
          >
            <canvas className={styles.curvedBands} ref={canvas} />
            <div className={styles.flatBands}>
              {rows.map((phrase, row) => (
                <div className={styles.flatTrack} key={row}>
                  {Array.from({ length: 8 }, (_, repeat) => (
                    <span key={repeat}>{phrase} •</span>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <figure className={styles.gallery}>
            {hasGallery ? (
              <button
                type="button"
                className={styles.galleryButton}
                onClick={nextImage}
                aria-label="Show next footer image"
              >
                {photos}
                <span className={styles.caption} aria-hidden="true">
                  <span>
                    {String(active + 1).padStart(2, "0")} /{" "}
                    {String(images.length).padStart(2, "0")}
                  </span>
                  <span>
                    Next image <ArrowRight size={12} />
                  </span>
                </span>
              </button>
            ) : (
              photos
            )}
            {(hasGallery || hasDistinctText) && (
              <figcaption
                className="sr-only"
                aria-live={hasGallery ? "polite" : undefined}
              >
                {hasGallery &&
                  `Image ${active + 1} of ${images.length}${portrait.alt ? `. ${portrait.alt}` : ""}. `}
                {hasDistinctText && rows.join(" ")}
              </figcaption>
            )}
          </figure>
        </div>

        <div className={styles.bar}>
          <Link
            className={styles.contact}
            href="/contact"
            data-cinematic-footer-link
          >
            <T>Let’s talk</T> <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
          <nav className={styles.socials} aria-label="Social links">
            {socials.map((social) => (
              <a
                key={social.id}
                href={social.href}
                target="_blank"
                rel="noreferrer"
              >
                {getSocialDisplayLabel(social.label, social.href)}
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            ))}
          </nav>
          <div className={styles.tools}>
            <span className={styles.credit}>
              © {year} {name}
            </span>
            <button
              type="button"
              className={styles.motion}
              aria-label={t(
                paused ? "Play text rotation" : "Pause text rotation",
              )}
              title={t(paused ? "Play text rotation" : "Pause text rotation")}
              onClick={() => setPaused(!paused)}
            >
              {paused ? (
                <Play size={15} aria-hidden="true" />
              ) : (
                <Pause size={15} aria-hidden="true" />
              )}
            </button>
            <a
              href="#top"
              className={styles.top}
              aria-label={t("Back to top")}
              title={t("Back to top")}
            >
              <span className={styles.topLabel}>
                <T>Back to top</T>
              </span>
              <ArrowUp size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
