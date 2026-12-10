"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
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
  personIcon?: string;
  communityIcon?: string;
};

function DetailCards({ name, role, location, personIcon = "/icon.svg", communityIcon = hackshastra.logo }: IntroDetails) {
  const details = [
    {
      label: "THE PERSON",
      title: name,
      note: "The person behind the pixels.",
      kind: "person",
    },
    {
      label: "THE CRAFT",
      title: role,
      note: "Design meets engineering.",
      kind: "craft",
    },
    {
      label: "THE COMMUNITY",
      title: "HackShastra",
      note: "Co-founder. Builder. Collaborator.",
      kind: "community",
    },
    {
      label: "THE APPROACH",
      title: "A little more human.",
      note: "Making the web feel that way.",
      kind: "approach",
    },
    {
      label: "BASED IN",
      title: location,
      note: "Ideas can travel anywhere.",
      kind: "location",
    },
    {
      label: "THE WORK",
      title: "Thoughtfully built.",
      note: "From the first idea to the final detail.",
      kind: "work",
    },
  ];

  return (
    <div className={styles.cards} aria-label="A little about me">
      {details.map((detail, index) => (
        <article
          key={detail.kind}
          data-preloader-detail
          className={`${styles.card} ${styles[detail.kind]}`}
          style={{ "--order": index } as CSSProperties}
        >
          <div className={styles.cardBody}>
            <div className={styles.cardTop}>
              <span>{detail.label}</span>
              <span className={styles.cardIndex}>0{index + 1}</span>
            </div>
            <span
              className={`${styles.cardGlyph} ${styles[detail.kind + "Glyph"]}`}
              aria-hidden="true"
            >
              {detail.kind === "person" || detail.kind === "community" ? (
                <Image
                  src={
                    detail.kind === "person" ? personIcon : communityIcon
                  }
                  alt=""
                  width={40}
                  height={40}
                  unoptimized
                  loading="eager"
                  className={styles.cardLogo}
                />
              ) : detail.kind === "craft" ? (
                "</>"
              ) : detail.kind === "approach" ? (
                "*"
              ) : detail.kind === "location" ? (
                "↗"
              ) : (
                "[]"
              )}
            </span>
            <p className={styles.cardTitle}>{detail.title}</p>
            <p className={styles.cardNote}>{detail.note}</p>
          </div>
        </article>
      ))}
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

    const counted = () => {
      setHandingOff(true);
      // Give 100% a paint before Spider captures the cover.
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
      data-preloader-handoff={handingOff ? "true" : undefined}
      aria-label={`${details.name} portfolio introduction`}
    >
      <div className={styles.grid} aria-hidden="true" />
      <div className={styles.environment}>
        <div className={styles.orbit} aria-hidden="true" />
        <div className={styles.orbitInner} aria-hidden="true" />
        <DetailCards {...details} />
        <div className={styles.center}>
          <p className={styles.eyebrow}>
            <span /> A FEW THINGS ABOUT ME
          </p>
          <div className={styles.counter} aria-hidden="true">
            <span data-preloader-progress suppressHydrationWarning>
              00
            </span>
            <span className={styles.percent}>%</span>
          </div>
          <p className={styles.tagline} data-preloader-tagline>
            Making the web
            <br />
            <span>a little more human.</span>
          </p>
          <div className={styles.centerRule} aria-hidden="true">
            <div data-preloader-bar suppressHydrationWarning />
          </div>
        </div>
        <span className={styles.particleOne} aria-hidden="true" />
        <span className={styles.particleTwo} aria-hidden="true" />
        <span className={styles.particleThree} aria-hidden="true">
          +
        </span>
        <span className={styles.particleFour} aria-hidden="true">
          +
        </span>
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
