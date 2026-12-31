"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { waitForPreloaderReady } from "@/lib/preloader-ready";
import { hackshastra } from "@/data/hackshastra";
import type { PreloaderExitDetail } from "./page-transition";
import styles from "./site-preloader.module.css";

type IntroDetails = {
  name: string;
  role: string;
  location: string;
  communityIcon?: string;
};

function HangingCharacter() {
  return (
    <div className={styles.mark} data-transition-ignore>
      <div className={styles.thread} />
      <div className={styles.actor} data-hanging-character>
        <Image
          src="/preloader/hanging.webp"
          alt=""
          width={750}
          height={900}
          fetchPriority="high"
          loading="eager"
          unoptimized
        />
        <Image
          className={styles.dropFrames}
          src="/preloader/drop.webp"
          alt=""
          width={3750}
          height={450}
          loading="eager"
          unoptimized
        />
        <svg
          viewBox="0 0 300 360"
          fill="none"
          stroke="white"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M150 59v68l4 51m-2 11-3 4" strokeWidth="2" />
          <path d="M150 67q-3 49 3 97m-3-83q4 36 1 59l4 36" opacity=".8" />
          <path
            d="M150 74q-2 17-16 22m16-23q1 10 12 13m-28 10 25-8m-23 10 26-9"
            strokeWidth="1.3"
          />
        </svg>
      </div>
    </div>
  );
}

/** One introduction per document; the existing Spider scene owns its handoff. */
export default function SitePreloader(details: IntroDetails) {
  const pathname = usePathname();
  const [active, setActive] = useState(true);
  const [handingOff, setHandingOff] = useState(false);
  const layer = useRef<HTMLDivElement>(null);
  const finish = useRef<() => void>(() => {});
  const excluded = pathname?.startsWith("/secret-admin");
  const [initiallyExcluded] = useState(excluded);
  const initialPath = useRef(pathname);

  useEffect(() => {
    if (pathname !== initialPath.current) finish.current();
  }, [pathname]);

  useEffect(() => {
    const html = document.documentElement;
    if (
      initiallyExcluded ||
      html.dataset.preloaderComplete === "true" ||
      !html.classList.contains("portfolio-loading")
    ) {
      const frame = requestAnimationFrame(() => setActive(false));
      return () => cancelAnimationFrame(frame);
    }

    const controller = new AbortController();
    const { signal } = controller;
    const page = document.querySelector<HTMLElement>("[data-preloader-page]");
    if (!page || !layer.current) return;
    const wasInert = page.inert;
    page.inert = true;
    page.setAttribute("aria-busy", "true");
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let exitTimer = 0;
    let controllerTimer = 0;
    let paintTimer = 0;
    let paintFrame = 0;
    let done = false;
    let handoffStarted = false;

    const warm = () => {
      if (!signal.aborted)
        window.dispatchEvent(new Event("portfolio:preloader-prepare"));
    };
    const warmTimer = window.setTimeout(warm, 80);
    window.addEventListener("portfolio:preloader-controller-ready", warm, {
      signal,
    });
    const release = (event?: Event) => {
      if (done || signal.aborted) return;
      done = true;
      clearTimeout(exitTimer);
      clearTimeout(controllerTimer);
      clearTimeout(paintTimer);
      clearTimeout(warmTimer);
      cancelAnimationFrame(paintFrame);
      html.classList.remove("portfolio-loading");
      html.dataset.preloaderState = "complete";
      html.dataset.preloaderComplete = "true";
      page.inert = wasInert;
      page.removeAttribute("aria-busy");
      setActive(false);
      controller.abort();
      if (event?.type !== "portfolio:preloader-complete")
        window.dispatchEvent(new Event("portfolio:preloader-complete"));
    };
    finish.current = release;

    const covered = () => {
      if (done || signal.aborted) return;
      html.dataset.preloaderState = "revealing";
      if (layer.current) layer.current.style.visibility = "hidden";
      window.dispatchEvent(new Event("portfolio:preloader-reveal"));
    };
    const requestHandoff = () => {
      if (signal.aborted || done || !layer.current) return true;
      const request = new CustomEvent<PreloaderExitDetail>(
        "portfolio:preloader-exit",
        {
          cancelable: true,
          detail: {
            surface: layer.current,
            playFall,
            onCovered: covered,
            onComplete: release,
          },
        },
      );
      const accepted = !window.dispatchEvent(request);
      if (accepted) {
        clearTimeout(controllerTimer);
        window.removeEventListener(
          "portfolio:preloader-controller-ready",
          retryHandoff,
        );
        if (!done) {
          window.dispatchEvent(new Event("portfolio:preloader-handoff"));
          exitTimer = window.setTimeout(release, 10000);
        }
      }
      return accepted;
    };
    const retryHandoff = () => {
      requestHandoff();
    };
    const handoff = () => {
      if (handoffStarted || done || signal.aborted) return;
      handoffStarted = true;
      clearTimeout(paintTimer);
      cancelAnimationFrame(paintFrame);
      if (requestHandoff()) return;
      // A fast cached page may finish before the route controller hydrates.
      // Wait for its explicit handshake instead of occasionally dropping the effect.
      window.addEventListener(
        "portfolio:preloader-controller-ready",
        retryHandoff,
        { signal },
      );
      controllerTimer = window.setTimeout(() => {
        if (!requestHandoff()) {
          covered();
          release();
        }
      }, 2000);
    };

    const playFall = async () => {
      const actor = layer.current?.querySelector<HTMLElement>(
        "[data-hanging-character]",
      );
      const mark = actor?.parentElement;
      if (
        !actor ||
        !mark ||
        preference.matches ||
        document.hidden ||
        signal.aborted
      )
        return;
      // Keep the instantaneous sideways velocity, but release the pivot.
      const swing = mark.getAnimations()[0];
      const phase = swing?.effect?.getComputedTiming().progress ?? 0;
      const velocity = -Math.sin(phase * Math.PI * 2);
      const tilt = new DOMMatrixReadOnly(getComputedStyle(mark).transform);
      const angle = Math.atan2(tilt.b, tilt.a);
      const drift = velocity * Math.min(innerWidth * 0.12, innerHeight * 0.075);
      const distance = innerHeight * 0.94;
      const frames = actor.querySelector<HTMLImageElement>(
        `.${styles.dropFrames}`,
      );
      if (frames?.naturalWidth) actor.dataset.articulated = "true";
      swing?.pause();
      actor.dataset.falling = "true";
      // Convert the free fall back into the tilted parent's coordinates.
      // The compositor interpolates this path without per-frame JS or layout.
      const path = Array.from({ length: 17 }, (_, i) => {
        const t = i / 16;
        const x = drift * t;
        const y = distance * t * t;
        const dx = x * Math.cos(angle) + y * Math.sin(angle);
        const dy = y * Math.cos(angle) - x * Math.sin(angle);
        const roll = (velocity * 24 - 16) * t * t;
        return {
          transform: `translate3d(${dx}px, ${dy}px, 0) rotate(${roll}deg)`,
        };
      });
      const fall = actor.animate(path, { duration: 620, fill: "forwards" });
      await new Promise<void>((resolve) => {
        const timeout = window.setTimeout(resolve, 760);
        const finish = () => {
          clearTimeout(timeout);
          resolve();
        };
        fall.finished.then(finish, finish);
        signal.addEventListener("abort", () => fall.cancel(), { once: true });
      });
    };

    const counted = () => {
      setHandingOff(true);
      // Capture the finished meter without the figure while it's still hanging.
      paintFrame = requestAnimationFrame(() => {
        paintFrame = requestAnimationFrame(handoff);
      });
      paintTimer = window.setTimeout(handoff, 100);
    };
    window.addEventListener("portfolio:preloader-counted", counted, {
      once: true,
      signal,
    });
    window.addEventListener("portfolio:preloader-complete", release, {
      signal,
    });
    window.addEventListener("pagehide", release, { signal });
    preference.addEventListener(
      "change",
      () => {
        if (preference.matches) release();
      },
      { signal },
    );
    window.dispatchEvent(new Event("portfolio:preloader-hydrated"));

    void waitForPreloaderReady({ root: page, signal })
      .then(() => {
        if (!signal.aborted)
          window.dispatchEvent(new Event("portfolio:preloader-ready"));
      })
      .catch(release);

    return () => {
      controller.abort();
      clearTimeout(exitTimer);
      clearTimeout(controllerTimer);
      clearTimeout(paintTimer);
      clearTimeout(warmTimer);
      cancelAnimationFrame(paintFrame);
      page.inert = wasInert;
      page.removeAttribute("aria-busy");
      finish.current = () => {};
    };
  }, [initiallyExcluded]);

  if (excluded || !active) return null;

  return (
    <div
      ref={layer}
      className={`site-preloader ${styles.preloader}`}
      lang="en"
      translate="no"
      data-preloader-handoff={handingOff ? "true" : undefined}
      aria-label={`${details.name} portfolio introduction`}
    >
      <div className={styles.cover} aria-hidden="true">
        <HangingCharacter />
        <div className={styles.issue}>
          <strong data-preloader-tagline>{details.name}</strong>
        </div>
        <div className={styles.edition}>{details.location}</div>
        <div className={styles.center}>
          <div className={styles.meter}>
            <span className={styles.meterLabel} data-preloader-meter-label>
              Just hanging out…
            </span>
            <span className={styles.counter} data-preloader-counter>
              <span className={styles.counterSizer} aria-hidden="true">
                000%
              </span>
              <span>
                <span data-preloader-progress suppressHydrationWarning>
                  00
                </span>
                %
              </span>
            </span>
          </div>
          <div className={styles.track}>
            <div data-preloader-bar suppressHydrationWarning />
          </div>
        </div>
        <div className={styles.caption}>{details.role}</div>
        <div className={styles.stamp}>
          <Image
            src={details.communityIcon || hackshastra.logo}
            alt=""
            width={36}
            height={36}
            unoptimized
            loading="eager"
          />
          <span>HackShastra</span>
        </div>
      </div>
      <div
        className={styles.screenReaderOnly}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {handingOff
          ? `${details.name}’s portfolio is ready.`
          : `Assembling ${details.name}’s portfolio.`}
      </div>
    </div>
  );
}
