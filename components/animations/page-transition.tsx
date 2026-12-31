"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useTransition,
  type ReactNode,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PageEntranceProvider } from "./page-entrance";
import { freezeViewport, warmCaptureAssets } from "./spider-transition/capture";
import { getNavigationTarget, routeKey } from "./spider-transition/navigation";
import type { TransitionScene } from "./spider-transition/scene";
import { createTransitionAudio } from "./spider-transition/audio";
import { getTransitionResolution } from "./spider-transition/performance";
import {
  CONTACT_TIME,
  DURATION,
  PLAYBACK_RATE,
} from "./spider-transition/motion";
import "./spider-transition/transition.css";

const INTRO_PREPARATION_TIMEOUT_MS = 3000;

export type PreloaderExitDetail = {
  surface: HTMLElement;
  playFall?: () => Promise<void>;
  onComplete: () => void;
  onCovered?: () => void;
};

type Flight = {
  controller: AbortController;
  from: string;
  committed: boolean;
  ready: Promise<void>;
  markReady: () => void;
  frame: number;
  readinessFrame: number;
  timeout: number;
  sawPending: boolean;
  focusBefore: HTMLElement | null;
  intro?: PreloaderExitDetail & { covered: boolean };
};

/** One global flight. Next retains ownership of routing, redirects and history. */
export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/secret-admin")) return <>{children}</>;
  return <PublicPageTransition>{children}</PublicPageTransition>;
}

function PublicPageTransition({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [routePending, startRouteTransition] = useTransition();
  const pathname = usePathname();
  const search = useSearchParams();
  const committedKey = `${pathname}${search.size ? `?${search.toString()}` : ""}`;
  const page = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const commit = useRef<(key: string) => void>(() => {});
  const settlement = useRef<(pending: boolean) => void>(() => {});
  const latestKey = useRef(committedKey);
  const latestPending = useRef(routePending);

  useLayoutEffect(() => {
    latestKey.current = committedKey;
    commit.current(committedKey);
  }, [committedKey]);

  useEffect(() => {
    latestPending.current = routePending;
    settlement.current(routePending);
  }, [routePending]);

  useEffect(() => {
    const surface = page.current!,
      layer = overlay.current!,
      screen = canvas.current!;
    // Isolate the inert copy from page styles and document-wide animation queries.
    const frozen =
      preview.current!.shadowRoot ||
      preview.current!.attachShadow({ mode: "open" });
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const sound = createTransitionAudio();
    let scene: TransitionScene | undefined;
    let preparation: Promise<TransitionScene> | undefined;
    let disposed = false,
      failed = false;
    let active: Flight | undefined;
    let idle: number | undefined;
    const root = document.documentElement;

    const prepare = () => {
      if (failed || disposed)
        return Promise.reject(new Error("3D transition unavailable"));
      if (!preparation)
        preparation = import("./spider-transition/scene")
          .then(async ({ createTransitionScene }) => {
            if (disposed) throw new Error("Transition disposed");
            scene = createTransitionScene(screen);
            await scene.warmup(innerWidth, innerHeight);
            if (disposed) throw new Error("Transition disposed");
            return scene;
          })
          .catch((error: unknown) => {
            failed = true;
            throw error;
          });
      return preparation;
    };

    function focusDestination() {
      let hashTarget: HTMLElement | null = null;
      try {
        hashTarget = location.hash
          ? document.getElementById(decodeURIComponent(location.hash.slice(1)))
          : null;
      } catch {}
      const target =
        (hashTarget && surface.contains(hashTarget) ? hashTarget : null) ||
        surface.querySelector<HTMLElement>("main h1") ||
        surface.querySelector<HTMLElement>("main");
      if (!target) return;
      const hadTabIndex = target.hasAttribute("tabindex");
      if (!hadTabIndex) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      if (!hadTabIndex)
        target.addEventListener(
          "blur",
          () => target.removeAttribute("tabindex"),
          { once: true },
        );
    }

    function finish(focus = true, reason = "interrupted") {
      const flight = active;
      if (!flight) return;
      active = undefined;
      flight.controller.abort();
      cancelAnimationFrame(flight.frame);
      cancelAnimationFrame(flight.readinessFrame);
      clearTimeout(flight.timeout);
      sound.stop(document.hidden);
      layer.hidden = true;
      screen.style.visibility = "hidden";
      frozen.replaceChildren();
      delete root.dataset.spiderTransition;
      scene?.clear();
      if (flight.intro) {
        root.dataset.preloaderTransitionResult = reason;
        // The preloader owns its outer inert wrapper and loading lifecycle.
        // Releasing this visual must not synthesize a route change or focus jump.
        try {
          if (!flight.intro.covered) flight.intro.onCovered?.();
        } finally {
          flight.intro.onComplete();
        }
        return;
      }
      surface.inert = false;
      surface.removeAttribute("aria-busy");
      root.classList.remove("portfolio-transitioning");
      window.dispatchEvent(new Event("portfolio:transition-end"));
      if (focus && flight.committed) focusDestination();
      else if (!flight.committed && flight.focusBefore?.isConnected)
        flight.focusBefore.focus({ preventScroll: true });
    }

    function playFlight(
      flight: Flight,
      engine: TransitionScene,
      width: number,
      height: number,
    ) {
      clearTimeout(flight.timeout);
      flight.timeout = window.setTimeout(
        () => finish(true, "playback-timeout"),
        (DURATION / PLAYBACK_RATE) * 1000 + 2000,
      );
      // Refresh the hidden buffer before replacing the live or frozen source.
      engine.render(0, 0, 0);
      layer.hidden = false;
      screen.style.visibility = "visible";
      frozen.replaceChildren();
      root.dataset.spiderTransition = "swinging";
      if (flight.intro) {
        root.dataset.preloaderTransitionResult = "playing";
        flight.intro.covered = true;
        flight.intro.onCovered?.();
      } else {
        sound.begin(width, height);
      }
      let previous = performance.now(),
        time = 0,
        deferred = 0;
      const tick = (now: number) => {
        if (active !== flight) return;
        try {
          const frameDt = Math.max(0, (now - previous) / 1000);
          const dt = Math.min(frameDt, 1 / 30) * PLAYBACK_RATE;
          previous = now;
          // Recover isolated stalls over several frames instead of jumping
          // straight past the web shot or the catch on the next paint.
          const elapsed = frameDt + deferred;
          const advance = Math.min(elapsed, 1 / 20, frameDt * 1.12 + 0.001);
          deferred = Math.min(0.25, elapsed - advance);
          // Bound the total delay even on continuously slow devices.
          time = Math.min(time + (elapsed - deferred) * PLAYBACK_RATE, DURATION);
          const phase = time < CONTACT_TIME ? "swinging" : "pulling";
          if (root.dataset.spiderTransition !== phase)
            root.dataset.spiderTransition = phase;
          engine.render(time, dt, frameDt);
          if (!flight.intro) sound.update(time);
          if (time >= DURATION) {
            finish(true, "complete");
            return;
          }
          flight.frame = requestAnimationFrame(tick);
        } catch (error) {
          console.warn(
            "[Spider transition] Animation released after render failure.",
            error,
          );
          failed = true;
          finish(true, "render-error");
        }
      };
      flight.frame = requestAnimationFrame(tick);
    }

    async function exitPreloader(detail: PreloaderExitDetail) {
      if (active) {
        // A duplicate request cannot restart a running intro or replace routing.
        if (active.intro?.surface === detail.surface) return;
        try {
          detail.onCovered?.();
        } finally {
          detail.onComplete();
        }
        return;
      }
      let markReady!: () => void;
      const ready = new Promise<void>((resolve) => {
        markReady = resolve;
      });
      const flight: Flight = {
        controller: new AbortController(),
        from: latestKey.current,
        committed: false,
        ready,
        markReady,
        frame: 0,
        readinessFrame: 0,
        timeout: 0,
        sawPending: false,
        focusBefore: null,
        intro: { ...detail, covered: false },
      };
      flight.controller.signal.addEventListener("abort", markReady, {
        once: true,
      });
      active = flight;
      let dropped = false;
      const drop = async () => {
        if (dropped || reduced.matches || disposed || document.hidden) return;
        dropped = true;
        try {
          await detail.playFall?.();
        } catch (error) {
          console.warn("[Spider transition] Skipping unavailable fall animation.", error);
        }
      };
      if (reduced.matches || failed || disposed || document.hidden) {
        await drop();
        if (active !== flight) return;
        finish(
          false,
          reduced.matches ? "reduced-motion" : document.hidden ? "hidden" : "unavailable",
        );
        return;
      }

      root.dataset.spiderTransition = "capturing";
      root.dataset.preloaderTransitionResult = "preparing";
      // A cold shader, font embedding or rasterization may fail; never retain
      // the introduction while waiting indefinitely for the optional effect.
      flight.timeout = window.setTimeout(
        () => finish(false, "preparation-timeout"),
        INTRO_PREPARATION_TIMEOUT_MS,
      );
      try {
        const snapshot = freezeViewport(
          detail.surface,
          getTransitionResolution(
            innerWidth,
            innerHeight,
            devicePixelRatio || 1,
            navigator.hardwareConcurrency || 8,
            (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
          ).captureRatio,
        );
        const prepared = await Promise.race([
          Promise.all([prepare(), snapshot.render(flight.controller.signal)]),
          // Abort releases this asynchronous task even if a shared font/scene
          // preparation promise finishes later. It cannot revive the old flight.
          ready.then(() => null),
        ]);
        if (!prepared || active !== flight || flight.controller.signal.aborted)
          return;
        const [engine, texture] = prepared;
        engine.begin(texture, snapshot.width, snapshot.height);
        // Finish capture and texture upload before starting the short drop.
        // No shader setup or DOM serialization should compete with it.
        clearTimeout(flight.timeout);
        await drop();
        if (active !== flight || flight.controller.signal.aborted) return;
        playFlight(flight, engine, snapshot.width, snapshot.height);
      } catch (error) {
        if (active !== flight) return;
        console.warn(
          "[Spider transition] Introduction released; capture/3D unavailable.",
          error,
        );
        clearTimeout(flight.timeout);
        await drop();
        if (active !== flight) return;
        finish(false, "capture-error");
      }
    }

    async function readyAfterCommit(flight: Flight) {
      const visibleImages = Array.from(surface.querySelectorAll("img")).filter(
        (image) => {
          const rect = image.getBoundingClientRect();
          return rect.bottom > 0 && rect.top < innerHeight && rect.width > 0;
        },
      );
      await Promise.race([
        Promise.all([
          document.fonts.ready,
          ...visibleImages.map((image) => image.decode().catch(() => {})),
        ]),
        new Promise<void>((resolve) => {
          const timer = window.setTimeout(resolve, 2000);
          flight.controller.signal.addEventListener(
            "abort",
            () => {
              clearTimeout(timer);
              resolve();
            },
            { once: true },
          );
        }),
      ]);
      if (active === flight && !flight.controller.signal.aborted) {
        flight.readinessFrame = requestAnimationFrame(() => {
          flight.readinessFrame = requestAnimationFrame(() => {
            if (active === flight) flight.markReady();
          });
        });
      }
    }

    commit.current = (key) => {
      const flight = active;
      if (flight?.intro) {
        if (key !== flight.from) finish(false);
        return;
      }
      if (flight && key !== flight.from) {
        flight.committed = true;
        // A committed redirect (e.g. /experience -> /about) is equally ready.
        void readyAfterCommit(flight);
      } else if (!flight) {
        window.dispatchEvent(new Event("portfolio:transition-end"));
        focusDestination();
      }
    };

    settlement.current = (pending) => {
      if (!active || active.intro) return;
      if (pending) active.sawPending = true;
      else if (active.sawPending && !active.committed) finish(false);
    };

    function lockSurface() {
      window.dispatchEvent(new Event("portfolio:transition-start"));
      root.classList.add("portfolio-transitioning");
      surface.inert = true;
      surface.setAttribute("aria-busy", "true");
    }

    async function navigate(to: URL, pop: boolean) {
      // The existing /experience route is a permanent alias of /about.
      if (to.pathname === "/experience") {
        to = new URL(to);
        to.pathname = "/about";
      }
      if (active) {
        // A newer request owns navigation immediately. Do not queue another
        // capture/flight behind several seconds of an obsolete destination.
        finish(false);
        if (!pop)
          startRouteTransition(() =>
            router.push(to.pathname + to.search + to.hash),
          );
        return;
      }
      if (reduced.matches || failed) {
        if (!pop) router.push(to.pathname + to.search + to.hash);
        return;
      }
      const from = latestKey.current;
      if (from === routeKey(to.href)) return;
      let markReady!: () => void;
      const ready = new Promise<void>((resolve) => {
        markReady = resolve;
      });
      const flight: Flight = {
        controller: new AbortController(),
        from,
        committed: false,
        ready,
        markReady,
        frame: 0,
        readinessFrame: 0,
        timeout: 0,
        sawPending: latestPending.current,
        focusBefore:
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null,
      };
      // Release preparation on Escape, resize, or a newer navigation as well.
      flight.controller.signal.addEventListener("abort", markReady, {
        once: true,
      });
      active = flight;

      root.dataset.spiderTransition = "capturing";
      let navigationSent = pop;
      try {
        // Synchronous freezing precedes React's commit, including Back / Forward.
        window.dispatchEvent(new Event("portfolio:capture-frame"));
        const snapshot = freezeViewport(
          surface,
          getTransitionResolution(
            innerWidth,
            innerHeight,
            devicePixelRatio || 1,
            navigator.hardwareConcurrency || 8,
            (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
          ).captureRatio,
        );
        frozen.replaceChildren(snapshot.preview);
        layer.hidden = false;
        // Measure and cover the original layout before menu/scroll callbacks
        // can change sticky positioning or the header's containing block.
        lockSurface();
        // Fail open on a stalled server; the router keeps preparing the request.
        flight.timeout = window.setTimeout(() => finish(), 12000);
        if (!pop) {
          navigationSent = true;
          startRouteTransition(() =>
            router.push(to.pathname + to.search + to.hash),
          );
        }
        // Prepare all sound buffers behind the frozen cover, before any
        // visual frame or attachment/release cue needs them.
        sound.prepare();
        const [engine, texture] = await Promise.all([
          prepare(),
          snapshot.render(flight.controller.signal),
        ]);
        if (active !== flight || flight.controller.signal.aborted) return;
        engine.begin(texture, snapshot.width, snapshot.height);
        // A cold route used to park the character at the left-hand contact
        // point for seconds. Keep the instant frozen cover until the destination
        // can be revealed, then play the entire swing without a readiness stop.
        await flight.ready;
        if (active !== flight || flight.controller.signal.aborted) return;
        playFlight(flight, engine, snapshot.width, snapshot.height);
      } catch (error) {
        if (active !== flight) return;
        console.warn(
          "[Spider transition] Native navigation retained; capture/3D unavailable.",
          error,
        );
        finish();
        if (!navigationSent) router.push(to.pathname + to.search + to.hash);
      }
    }

    const click = (event: MouseEvent) => {
      const anchor = event
        .composedPath()
        .find((node) => node instanceof HTMLAnchorElement) as
        HTMLAnchorElement | undefined;
      if (!anchor) return;
      const target = getNavigationTarget(
        anchor.href,
        location.href,
        { download: anchor.hasAttribute("download"), target: anchor.target },
        event,
      );
      if (!target || reduced.matches || failed) return;
      event.preventDefault();
      sound.unlock();
      void navigate(target, false);
    };
    const pop = () => {
      const to = new URL(location.href);
      if (routeKey(to.href) !== latestKey.current) void navigate(to, true);
    };
    const warmOnIntent = () => {
      if (idle !== undefined || reduced.matches || disposed || document.hidden)
        return;
      const preload = () => {
        idle = undefined;
        if (
          reduced.matches ||
          disposed ||
          document.hidden ||
          root.classList.contains("lenis-scrolling")
        )
          return;
        warmCaptureAssets(surface);
        sound.warm();
        void prepare().catch(() => {});
      };
      // Compile the scene and prepare audio only after navigation intent. Doing
      // this on every document mount competes with hero rendering and hydration.
      // Yield the pointer/focus event before doing this nonessential work.
      if (typeof window.requestIdleCallback === "function")
        idle = window.requestIdleCallback(preload, { timeout: 1000 });
      else idle = window.setTimeout(preload, 100);
    };
    const warm = (event: PointerEvent | FocusEvent) => {
      if (
        event instanceof PointerEvent &&
        (event.pointerType === "touch" || event.buttons)
      )
        return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (
        anchor instanceof HTMLAnchorElement &&
        anchor.origin === location.origin &&
        anchor.pathname !== location.pathname &&
        !anchor.hasAttribute("download") &&
        !anchor.pathname.startsWith("/api/") &&
        (!anchor.target || anchor.target === "_self")
      ) {
        // A scroll can move links under a stationary pointer. Only prepare a
        // transition if the pointer actually moves over a link or it gets focus.
        if (event.type === "pointerover") {
          document.addEventListener("pointermove", warm, {
            once: true,
            passive: true,
          });
          return;
        }
        router.prefetch(anchor.pathname + anchor.search);
        warmOnIntent();
      }
    };
    const interrupt = () => {
      finish();
    };
    const lost = (event: Event) => {
      event.preventDefault();
      failed = true;
      interrupt();
    };
    const keydown = (event: KeyboardEvent) => {
      if (active && event.key === "Escape") interrupt();
    };
    const visibility = () => {
      if (document.hidden) interrupt();
    };
    const preloaderExit = (event: Event) => {
      const detail = (event as CustomEvent<PreloaderExitDetail>).detail;
      if (
        !detail ||
        !(detail.surface instanceof HTMLElement) ||
        typeof detail.onComplete !== "function"
      )
        return;
      // A cancelable request lets the caller detect a not-yet-mounted listener.
      event.preventDefault();
      void exitPreloader(detail);
    };
    const preloaderComplete = () => {
      if (active?.intro) finish(false, "external-release");
    };
    const preloaderPrepare = () => {
      if (
        !root.classList.contains("portfolio-loading") ||
        active ||
        reduced.matches ||
        failed ||
        disposed ||
        document.hidden
      )
        return;
      const intro = document.querySelector<HTMLElement>(".site-preloader");
      if (!intro) return;
      // Warm the capture's font embedding and logo bytes as well as shaders.
      // Waiting until handoff used to spend the short deadline fetching fonts
      // that were not needed by the first viewport's live text.
      warmCaptureAssets(intro, { includePendingImages: true });
      void prepare().catch(() => {});
    };
    document.addEventListener("click", click, true);
    document.addEventListener("pointerover", warm, { passive: true });
    document.addEventListener("focusin", warm);
    window.addEventListener("popstate", pop, true);
    window.addEventListener("resize", interrupt);
    window.addEventListener("pagehide", interrupt);
    window.addEventListener("keydown", keydown);
    window.addEventListener("portfolio:preloader-exit", preloaderExit);
    window.addEventListener("portfolio:preloader-prepare", preloaderPrepare);
    window.addEventListener("portfolio:preloader-complete", preloaderComplete);
    document.addEventListener("visibilitychange", visibility);
    screen.addEventListener("webglcontextlost", lost);
    reduced.addEventListener("change", interrupt);
    // This also covers an early prepare event dispatched before this component
    // hydrated. The ready signal lets a pending caller retry its actual handoff.
    preloaderPrepare();
    root.dataset.preloaderControllerReady = "true";
    window.dispatchEvent(new Event("portfolio:preloader-controller-ready"));
    return () => {
      disposed = true;
      delete root.dataset.preloaderControllerReady;
      finish(false);
      commit.current = () => {};
      settlement.current = () => {};
      document.removeEventListener("click", click, true);
      document.removeEventListener("pointerover", warm);
      document.removeEventListener("pointermove", warm);
      document.removeEventListener("focusin", warm);
      window.removeEventListener("popstate", pop, true);
      window.removeEventListener("resize", interrupt);
      window.removeEventListener("pagehide", interrupt);
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("portfolio:preloader-exit", preloaderExit);
      window.removeEventListener("portfolio:preloader-prepare", preloaderPrepare);
      window.removeEventListener("portfolio:preloader-complete", preloaderComplete);
      document.removeEventListener("visibilitychange", visibility);
      screen.removeEventListener("webglcontextlost", lost);
      reduced.removeEventListener("change", interrupt);
      if (idle !== undefined) {
        if ("cancelIdleCallback" in window) window.cancelIdleCallback(idle);
        else clearTimeout(idle);
      }
      scene?.dispose();
      sound.dispose();
    };
  }, [router, startRouteTransition]);

  return (
    <PageEntranceProvider routeKey={committedKey}>
      <div ref={page} data-transition-page>
        {children}
      </div>
      <div
        ref={overlay}
        className="spider-transition"
        data-transition-ignore
        aria-hidden="true"
        inert
        hidden
      >
        <div ref={preview} className="spider-transition__freeze" />
        <canvas ref={canvas} className="spider-transition__canvas" />
      </div>
    </PageEntranceProvider>
  );
}
