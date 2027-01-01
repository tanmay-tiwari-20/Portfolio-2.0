"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useInitialPageEntrance } from "@/components/animations/page-entrance";

/** GSAP animates composition layers; Anime animates the separate link arrows. */
export default function HackathonsMotion({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const scope = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const initialPageEntrance = useInitialPageEntrance();

  useEffect(() => {
    const root = scope.current;
    if (!root) return;

    const select = <T extends Element = HTMLElement>(selector: string) =>
      Array.from(root.querySelectorAll<T>(selector)).filter(
        (node) => node.closest("[data-hackathons-scope]") === root,
      );
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const compact = matchMedia("(max-width: 767px)");
    const wide = matchMedia("(min-width: 1024px)");
    const hover = matchMedia("(hover: hover) and (pointer: fine)");
    let disposed = false;
    let initialized = false;
    let introduced = false;
    let startFrame = 0;
    let refreshFrame = 0;
    let observer: ResizeObserver | undefined;
    let initialize: (() => void) | undefined;
    let disposeMotion: (() => void) | undefined;
    let pauseMotion: (() => void) | undefined;
    let resumeMotion: (() => void) | undefined;
    let refreshMotion: (() => void) | undefined;

    const covered = (allowPreloaderReveal = false) => {
      const html = document.documentElement;
      const loading = html.classList.contains("portfolio-loading");
      if (
        allowPreloaderReveal &&
        loading &&
        html.dataset.preloaderState === "revealing"
      )
        return false;
      return (
        Boolean(html.dataset.spiderTransition) ||
        html.classList.contains("portfolio-transitioning") ||
        loading
      );
    };
    const refresh = () => {
      cancelAnimationFrame(refreshFrame);
      refreshFrame = requestAnimationFrame(() => {
        if (!disposed && initialized && !covered()) refreshMotion?.();
      });
    };
    const ready = () => {
      cancelAnimationFrame(startFrame);
      startFrame = requestAnimationFrame(() => {
        if (disposed || covered(true) || !root.isConnected) return;
        if (initialized) {
          if (!covered()) resumeMotion?.();
        } else initialize?.();
        refresh();
      });
    };
    const pause = () => {
      cancelAnimationFrame(startFrame);
      pauseMotion?.();
    };
    const preferenceChanged = () => {
      disposeMotion?.();
      disposeMotion = undefined;
      pauseMotion = undefined;
      resumeMotion = undefined;
      initialized = false;
      ready();
    };

    window.addEventListener("portfolio:capture-frame", pause);
    window.addEventListener("portfolio:transition-start", pause);
    window.addEventListener("portfolio:transition-end", ready);
    window.addEventListener("portfolio:preloader-reveal", ready);
    window.addEventListener("portfolio:preloader-complete", ready);
    reduced.addEventListener("change", preferenceChanged);
    compact.addEventListener("change", preferenceChanged);
    wide.addEventListener("change", preferenceChanged);
    hover.addEventListener("change", preferenceChanged);

    void Promise.all([
      import("gsap"),
      import("gsap/ScrollTrigger"),
      import("animejs"),
    ])
      .then(([{ gsap }, { ScrollTrigger }, { animate }]) => {
        if (disposed) return;
        gsap.registerPlugin(ScrollTrigger);
        refreshMotion = () => ScrollTrigger.refresh();

        initialize = () => {
          if (disposed || initialized || covered(true)) return;
          initialized = true;
          root.dataset.hackathonsMotion = reduced.matches ? "reduced" : "ready";
          if (reduced.matches) {
            introduced = true;
            return;
          }

          const context = gsap.context(() => {}, root);
          const animations: gsap.core.Animation[] = [];
          const reveals = new Map<Element, gsap.core.Animation>();
          const paused = new Set<gsap.core.Animation>();
          const suspended = new Set<
            NonNullable<gsap.core.Animation["scrollTrigger"]>
          >();
          const arrows = new Map<Element, ReturnType<typeof animate>>();
          const pausedArrows = new Set<ReturnType<typeof animate>>();
          const arrowStyles = new Map<Element, string | null>();
          const arrowStates = new WeakMap<
            Element,
            { pointing: boolean; focused: boolean }
          >();
          const unbind: Array<() => void> = [];
          const freezeInteractions: Array<() => void> = [];
          const resetInteractions: Array<() => void> = [];

          const pruneArrows = () => {
            arrows.forEach((animation, arrow) => {
              if (
                root.contains(arrow) &&
                arrow.closest("[data-hackathons-scope]") === root
              )
                return;
              animation.revert();
              const originalStyle = arrowStyles.get(arrow);
              if (originalStyle === null) arrow.removeAttribute("style");
              else if (originalStyle !== undefined)
                arrow.setAttribute("style", originalStyle);
              pausedArrows.delete(animation);
              arrows.delete(arrow);
              arrowStyles.delete(arrow);
              arrowStates.delete(arrow);
            });
          };

          disposeMotion = () => {
            unbind.forEach((remove) => remove());
            arrows.forEach((animation) => animation.revert());
            arrowStyles.forEach((style, arrow) => {
              if (style === null) arrow.removeAttribute("style");
              else arrow.setAttribute("style", style);
            });
            context.revert();
            arrows.clear();
            arrowStyles.clear();
            pausedArrows.clear();
            paused.clear();
            suspended.clear();
            reveals.clear();
          };
          pauseMotion = () => {
            freezeInteractions.forEach((freeze) => freeze());
            pruneArrows();
            animations.forEach((animation) => {
              if (animation.scrollTrigger) {
                suspended.add(animation.scrollTrigger);
                // Preserve the exact frame captured by the shared route transition.
                animation.scrollTrigger.disable(false, true);
              }
              if (!animation.paused() && animation.progress() < 1) {
                paused.add(animation);
                animation.pause();
              }
            });
            arrows.forEach((animation) => {
              if (!animation.paused && !animation.completed) {
                pausedArrows.add(animation);
                animation.pause();
              }
            });
          };
          resumeMotion = () => {
            pruneArrows();
            suspended.forEach((trigger) => trigger.enable(false, false));
            suspended.clear();
            paused.forEach((animation) => animation.resume());
            paused.clear();
            pausedArrows.forEach((animation) => animation.resume());
            pausedArrows.clear();
            resetInteractions.forEach((reset) => reset());
          };

          try {
            context.add(() => {
              if (initialPageEntrance && !introduced && window.scrollY < 20) {
                animations.push(
                  gsap.from(select("#hk-title"), {
                    clipPath: "inset(100% 0 0)",
                    y: 12,
                    duration: 0.7,
                    ease: "power3.out",
                    clearProps: "clipPath,transform",
                  }),
                  gsap.from(select(".hk-hero-visual"), {
                    clipPath: "inset(10% 28%)",
                    duration: 0.95,
                    ease: "power3.out",
                    clearProps: "clipPath",
                  }),
                  gsap.from(select(".hh-intro > *"), {
                    y: 12,
                    opacity: 0.3,
                    stagger: 0.07,
                    duration: 0.6,
                    ease: "power3.out",
                    clearProps: "opacity,transform",
                  }),
                );
                select("[data-hk-count]").forEach((element) => {
                  const count = { value: 0 };
                  const target = Number(element.dataset.hkCount);
                  const update = (n: number) => {
                    element.textContent = String(Math.round(n)).padStart(
                      2,
                      "0",
                    );
                  };
                  animations.push(
                    gsap.to(count, {
                      value: target,
                      duration: 0.9,
                      ease: "power2.out",
                      onUpdate: () => update(count.value),
                    }),
                  );
                  unbind.push(() => update(target));
                });
              }
              introduced = true;
              select("[data-hk-line]").forEach((line) => {
                if (line.getBoundingClientRect().top < innerHeight) return;
                const animation = gsap.fromTo(
                  line,
                  {
                    clipPath: "inset(0 0 100% 0)",
                    y: compact.matches ? 8 : 20,
                  },
                  {
                    clipPath: "inset(0 0 0% 0)",
                    y: 0,
                    clearProps: "clipPath",
                    duration: 0.85,
                    ease: "power3.out",
                    scrollTrigger: {
                      trigger: line,
                      start: "top 94%",
                      once: true,
                    },
                  },
                );
                animations.push(animation);
                reveals.set(line, animation);
              });

              select("[data-hk-image]").forEach((frame) => {
                if (frame.getBoundingClientRect().top < innerHeight) return;
                const animation = gsap.fromTo(
                  frame,
                  { clipPath: "inset(0 0 16% 0)" },
                  {
                    clipPath: "inset(0 0 0% 0)",
                    clearProps: "clipPath",
                    duration: compact.matches ? 0.7 : 1.1,
                    ease: "power3.out",
                    scrollTrigger: {
                      trigger: frame,
                      start: "top 94%",
                      once: true,
                    },
                  },
                );
                animations.push(animation);
                reveals.set(frame, animation);
              });

              select("[data-hk-rule]").forEach((rule) => {
                if (rule.getBoundingClientRect().top < innerHeight) return;
                animations.push(
                  gsap.fromTo(
                    rule,
                    { scaleX: 0, transformOrigin: "left center" },
                    {
                      scaleX: 1,
                      duration: 1.1,
                      ease: "power2.out",
                      scrollTrigger: {
                        trigger: rule,
                        start: "top 94%",
                        once: true,
                      },
                    },
                  ),
                );
              });

              select("[data-hk-sequence]").forEach((sequence) => {
                const steps = Array.from(
                  sequence.querySelectorAll("[data-hk-step]"),
                );
                steps.forEach((step) => {
                  if (step.getBoundingClientRect().top < innerHeight) return;
                  const animation = gsap.fromTo(
                    step,
                    { x: compact.matches ? 10 : 24 },
                    {
                      x: 0,
                      duration: 0.75,
                      ease: "power3.out",
                      scrollTrigger: {
                        trigger: step,
                        start: "top 90%",
                        once: true,
                      },
                    },
                  );
                  animations.push(animation);
                  reveals.set(step, animation);
                });
              });

              select("[data-hk-reading-progress]").forEach((progress) => {
                animations.push(
                  gsap.fromTo(
                    progress,
                    { scaleX: 0, transformOrigin: "left center" },
                    {
                      scaleX: 1,
                      ease: "none",
                      scrollTrigger: {
                        trigger: root,
                        start: "top top",
                        end: "bottom bottom",
                        scrub: 0.2,
                      },
                    },
                  ),
                );
              });

              if (!compact.matches) {
                select(".hk-judge-title").forEach((heading) => {
                  const section = heading.closest(".hk-judging");
                  if (!section) return;
                  const words = heading.querySelectorAll(
                    "[data-hk-judge-word]",
                  );
                  words.forEach((word, index) => {
                    const direction = index % 2 === 0 ? 1 : -1;
                    animations.push(
                      gsap.fromTo(
                        word,
                        { xPercent: -5 * direction },
                        {
                          xPercent: 5 * direction,
                          ease: "none",
                          scrollTrigger: {
                            trigger: section,
                            start: "top 90%",
                            end: "bottom 20%",
                            scrub: 0.65,
                          },
                        },
                      ),
                    );
                  });
                });

                select("[data-hk-parallax]").forEach((frame) => {
                  const image = frame.querySelector("[data-hk-parallax-inner]");
                  if (!image) return;
                  animations.push(
                    gsap.fromTo(
                      image,
                      { yPercent: -2.5 },
                      {
                        yPercent: 2.5,
                        ease: "none",
                        scrollTrigger: {
                          trigger: frame,
                          start: "top bottom",
                          end: "bottom top",
                          scrub: 0.5,
                        },
                      },
                    ),
                  );
                });
              }

              if (wide.matches && hover.matches) {
                select<HTMLElement>(".hk-hero-visual, .hk-invite").forEach(
                  (visual) => {
                    const photo =
                      visual.querySelector<HTMLElement>(".hk-hero-photo");
                    const element = photo ?? visual;
                    const options = { duration: 0.55, ease: "power3.out" };
                    const moveX = gsap.quickTo(element, "x", options);
                    const moveY = gsap.quickTo(element, "y", options);
                    const tilt = photo
                      ? gsap.quickTo(photo, "rotationY", options)
                      : null;
                    if (photo) gsap.set(photo, { transformPerspective: 1200 });
                    animations.push(moveX.tween, moveY.tween);
                    if (tilt) animations.push(tilt.tween);

                    let pointerFrame = 0;
                    let pointer: { x: number; y: number } | undefined;
                    const cancelPointer = () => {
                      cancelAnimationFrame(pointerFrame);
                      pointerFrame = 0;
                      pointer = undefined;
                    };
                    const rest = () => {
                      cancelPointer();
                      if (covered() || disposed) return;
                      moveX(0);
                      moveY(0);
                      tilt?.(0);
                    };
                    const move = (event: PointerEvent) => {
                      if (
                        event.pointerType === "touch" ||
                        covered() ||
                        disposed
                      )
                        return;
                      pointer = { x: event.clientX, y: event.clientY };
                      if (pointerFrame) return;
                      pointerFrame = requestAnimationFrame(() => {
                        pointerFrame = 0;
                        if (!pointer || covered() || disposed) return;
                        const bounds = visual.getBoundingClientRect();
                        if (!bounds.width || !bounds.height) return;
                        const x = Math.max(
                          -1,
                          Math.min(
                            1,
                            ((pointer.x - bounds.left) / bounds.width - 0.5) *
                              2,
                          ),
                        );
                        const y = Math.max(
                          -1,
                          Math.min(
                            1,
                            ((pointer.y - bounds.top) / bounds.height - 0.5) *
                              2,
                          ),
                        );
                        moveX(x * 10);
                        moveY(y * (photo ? 6 : 10));
                        tilt?.(x * 1.2);
                      });
                    };
                    visual.addEventListener("pointermove", move);
                    visual.addEventListener("pointerleave", rest);
                    visual.addEventListener("pointercancel", rest);
                    window.addEventListener("blur", rest);
                    freezeInteractions.push(cancelPointer);
                    resetInteractions.push(rest);
                    unbind.push(() => {
                      cancelPointer();
                      visual.removeEventListener("pointermove", move);
                      visual.removeEventListener("pointerleave", rest);
                      visual.removeEventListener("pointercancel", rest);
                      window.removeEventListener("blur", rest);
                    });
                  },
                );
              }
            });

            const revealFocused = (event: FocusEvent) => {
              const target = event.target;
              if (!(target instanceof Element) || covered()) return;
              reveals.forEach((animation, element) => {
                if (element.contains(target) || target.contains(element)) {
                  animation.progress(1).pause();
                  animation.scrollTrigger?.kill();
                }
              });
            };
            root.addEventListener("focusin", revealFocused);
            unbind.push(() =>
              root.removeEventListener("focusin", revealFocused),
            );

            // Delegation also covers links created by filtering or opening the archive.
            const updateArrow = (
              event: Event,
              kind: "pointing" | "focused",
              active: boolean,
            ) => {
              pruneArrows();
              if (
                covered() ||
                reduced.matches ||
                !(event.target instanceof Element)
              )
                return;
              const link = event.target.closest<HTMLElement>("[data-hk-link]");
              if (!link || link.closest("[data-hackathons-scope]") !== root)
                return;
              const related = (event as FocusEvent | PointerEvent)
                .relatedTarget;
              if (related instanceof Node && link.contains(related)) return;
              const arrow = link.querySelector<HTMLElement | SVGElement>(
                "[data-hk-arrow]",
              );
              if (!arrow) return;
              if (!arrowStyles.has(arrow))
                arrowStyles.set(arrow, arrow.getAttribute("style"));
              const state = arrowStates.get(arrow) ?? {
                pointing: false,
                focused: false,
              };
              state[kind] = active && (kind === "focused" || hover.matches);
              arrowStates.set(arrow, state);
              const offset = arrow.classList.contains("lucide-arrow-down")
                ? [0, 4]
                : arrow.classList.contains("lucide-arrow-up")
                  ? [0, -4]
                  : arrow.classList.contains("lucide-arrow-right")
                    ? [4, 0]
                    : [3, -3];
              const previous = arrows.get(arrow);
              previous?.cancel();
              if (previous) pausedArrows.delete(previous);
              arrows.set(
                arrow,
                animate(arrow, {
                  translateX: state.pointing || state.focused ? offset[0] : 0,
                  translateY: state.pointing || state.focused ? offset[1] : 0,
                  duration: 200,
                  ease: "out(3)",
                }),
              );
            };
            const enter = (event: PointerEvent) =>
              updateArrow(event, "pointing", true);
            const leave = (event: PointerEvent) =>
              updateArrow(event, "pointing", false);
            const focus = (event: FocusEvent) =>
              updateArrow(event, "focused", true);
            const blur = (event: FocusEvent) =>
              updateArrow(event, "focused", false);
            root.addEventListener("pointerover", enter);
            root.addEventListener("pointerout", leave);
            root.addEventListener("focusin", focus);
            root.addEventListener("focusout", blur);
            unbind.push(() => {
              root.removeEventListener("pointerover", enter);
              root.removeEventListener("pointerout", leave);
              root.removeEventListener("focusin", focus);
              root.removeEventListener("focusout", blur);
            });

            // MutationObserver batches archive changes in one microtask. Release
            // removed nodes even when no subsequent pointer/focus event occurs.
            const archiveObserver = new MutationObserver((records) => {
              if (records.some((record) => record.removedNodes.length))
                pruneArrows();
            });
            archiveObserver.observe(root, { childList: true, subtree: true });
            unbind.push(() => archiveObserver.disconnect());
          } catch {
            disposeMotion();
            pauseMotion = undefined;
            resumeMotion = undefined;
            root.dataset.hackathonsMotion = "static";
          }
        };

        if (typeof ResizeObserver !== "undefined") {
          let width = -1;
          let height = -1;
          observer = new ResizeObserver(([entry]) => {
            if (!entry) return;
            const bounds = entry.contentRect;
            if (width === bounds.width && height === bounds.height) return;
            width = bounds.width;
            height = bounds.height;
            refresh();
          });
          observer.observe(root);
        }
        void document.fonts?.ready.then(() => {
          if (!disposed) refresh();
        });
        ready();
      })
      .catch(() => {
        disposeMotion?.();
        if (!disposed) root.dataset.hackathonsMotion = "static";
      });

    return () => {
      disposed = true;
      cancelAnimationFrame(startFrame);
      cancelAnimationFrame(refreshFrame);
      observer?.disconnect();
      disposeMotion?.();
      window.removeEventListener("portfolio:capture-frame", pause);
      window.removeEventListener("portfolio:transition-start", pause);
      window.removeEventListener("portfolio:transition-end", ready);
      window.removeEventListener("portfolio:preloader-reveal", ready);
      window.removeEventListener("portfolio:preloader-complete", ready);
      reduced.removeEventListener("change", preferenceChanged);
      compact.removeEventListener("change", preferenceChanged);
      wide.removeEventListener("change", preferenceChanged);
      hover.removeEventListener("change", preferenceChanged);
    };
  }, [pathname, initialPageEntrance]);

  return (
    <div ref={scope} className={className} data-hackathons-scope>
      {children}
    </div>
  );
}
