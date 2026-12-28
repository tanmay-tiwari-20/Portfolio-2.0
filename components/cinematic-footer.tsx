"use client";

import { T, useText } from "@/components/site-language";
import Image, { type ImageLoaderProps } from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUp, ArrowUpRight, Pause, Play } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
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
const facesPerPhrase = 16;
const faceCount = facesPerPhrase * 3;
const sliceWidth = 80;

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
  const panel = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLSpanElement>(null);
  const colorReveal = useRef<HTMLDivElement>(null);
  const lettering = useRef<HTMLDivElement>(null);
  const textTransition = useRef<Animation | null>(null);
  const hasGallery = images.length > 1;
  const portrait = images[active] ?? images[0];
  const defaults = defaultRows[active % defaultRows.length];
  const rows = [
    portrait?.topText || defaults[0],
    portrait?.bottomText || defaults[1],
  ];
  const hasDistinctText =
    active > 0 || Boolean(portrait?.topText || portrait?.bottomText);
  const slideBackgrounds = images.map((image, index) =>
    resolveHomeFooterBackground(image.backgroundColor, index),
  );
  const activeBackground =
    slideBackgrounds[active] ?? resolveHomeFooterBackground(undefined, active);
  const previousBackground =
    previous >= 0
      ? (slideBackgrounds[previous] ??
        resolveHomeFooterBackground(undefined, previous))
      : activeBackground;

  useEffect(() => {
    const element = stage.current;
    if (!element) return;

    // The first face sits straight back; its projected width must shrink.
    const face = element.querySelector<HTMLElement>("[data-footer-ring] > div");
    if (
      face?.offsetWidth &&
      face.getBoundingClientRect().width < face.offsetWidth * 0.9
    ) {
      element.setAttribute("data-3d-bands", "");
    }

    const observer = new IntersectionObserver(([entry]) => {
      element.toggleAttribute("data-in-view", entry.isIntersecting);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      textTransition.current?.cancel();
    };
  }, []);

  function nextImage() {
    if (
      textTransition.current?.playState === "running" ||
      colorReveal.current
        ?.getAnimations()
        .some(({ playState }) => playState === "running")
    ) {
      return;
    }

    const advance = () => {
      setSlide(({ active }) => ({
        active: (active + 1) % images.length,
        previous: active,
      }));
    };
    const element = lettering.current;
    if (!element || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      advance();
      return;
    }

    const surface = panel.current;
    const portraitFrame = frame.current;
    if (surface && portraitFrame) {
      const bounds = surface.getBoundingClientRect();
      const photo = portraitFrame.getBoundingClientRect();
      const x = (photo.left + photo.width / 2 - bounds.left) / bounds.width;
      const y = (photo.top + photo.height / 2 - bounds.top) / bounds.height;
      surface.style.setProperty("--reveal-origin", `${x * 100}% ${y * 100}%`);
    }

    const fadeOut = element.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 105,
      easing: "ease-in",
      fill: "forwards",
    });
    textTransition.current = fadeOut;
    void fadeOut.finished.then(
      () => {
        advance();
        textTransition.current = element.animate(
          [{ opacity: 0 }, { opacity: 1 }],
          {
            duration: 485,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          },
        );
        fadeOut.cancel();
      },
      () => undefined,
    );
  }

  function tiltPortrait(event: PointerEvent<HTMLSpanElement>) {
    if (
      event.pointerType === "touch" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const target = event.currentTarget;
    const { left, top, width, height } = target.getBoundingClientRect();
    const x = (event.clientX - left) / width - 0.5;
    const y = (event.clientY - top) / height - 0.5;
    target.style.setProperty("--tilt-x", `${-y * 20}deg`);
    target.style.setProperty("--tilt-y", `${x * 24}deg`);
    target.setAttribute("data-tilting", "");
  }

  function resetTilt(event: PointerEvent<HTMLSpanElement>) {
    const target = event.currentTarget;
    target.style.removeProperty("--tilt-x");
    target.style.removeProperty("--tilt-y");
    target.removeAttribute("data-tilting");
  }

  const photos = (
    <span
      className={styles.portraitFrame}
      data-footer-portrait
      ref={frame}
      onPointerMove={tiltPortrait}
      onPointerLeave={resetTilt}
      onPointerCancel={resetTilt}
    >
      <span className={styles.photos} data-footer-card>
        {images.map((image, index) => (
          <Image
            key={index}
            loader={
              image.fit === "contain" || image.position
                ? cloudinaryLoader
                : portraitLoader
            }
            src={image.url}
            alt={index === active && !hasGallery ? image.alt : ""}
            fill
            sizes="(max-width: 640px) 46vw, (max-width: 1600px) 22vw, 352px"
            className={styles.photo}
            style={{ objectFit: image.fit, objectPosition: image.position }}
            data-current={index === active}
            data-previous={index === previous}
            data-wipe={index === active && previous >= 0}
          />
        ))}
      </span>
    </span>
  );

  return (
    <footer
      aria-labelledby="home-footer-title"
      className={styles.footer}
      data-cinematic-footer
    >
      <div
        className={styles.panel}
        data-light-bg={isLightHexColor(activeBackground) ? "true" : undefined}
        style={
          {
            "--footer-background":
              previous < 0 ? activeBackground : previousBackground,
          } as CSSProperties
        }
        data-footer-plane
        ref={panel}
      >
        {previous >= 0 && (
          <div
            aria-hidden="true"
            className={styles.colorReveal}
            data-footer-background
            key={active}
            ref={colorReveal}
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
            <svg className={styles.definitions} width="0" height="0">
              <defs>
                {rows.map((phrase, row) => (
                  <text
                    key={row}
                    id={`home-footer-phrase-${row}`}
                    data-footer-text
                    fill="currentColor"
                    x="12"
                    y="96"
                    fontSize="130"
                    textLength={sliceWidth * facesPerPhrase - 48}
                    lengthAdjust="spacingAndGlyphs"
                  >
                    {`${phrase.toUpperCase()} •`}
                  </text>
                ))}
              </defs>
            </svg>
            {rows.map((_, row) => (
              <div className={styles.ring} data-footer-ring key={row}>
                {Array.from({ length: faceCount }, (_, face) => (
                  <div
                    className={styles.face}
                    key={face}
                    style={
                      {
                        "--angle": `${(face * -360) / faceCount}deg`,
                      } as CSSProperties
                    }
                  >
                    <svg
                      viewBox={`${(face % facesPerPhrase) * sliceWidth} 0 ${sliceWidth} 100`}
                      preserveAspectRatio="none"
                    >
                      <use href={`#home-footer-phrase-${row}`} />
                    </svg>
                  </div>
                ))}
              </div>
            ))}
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
              aria-label={paused ? "Play text rotation" : "Pause text rotation"}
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
              <span className={styles.topLabel}><T>Back to top</T></span>
              <ArrowUp size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
