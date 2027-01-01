"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import type { SocialLink } from "@/lib/validators/schemas";

import StaggeredMenu from "@/components/animations/staggered-menu";
import { useSiteLanguage, T } from "./site-language";
import { createHeroFog } from "@/components/animations/hero-fog";
import { useInitialPageEntrance } from "@/components/animations/page-entrance";
import { waitForPreloaderReveal } from "@/lib/preloader-ready";

const navItems = [
  { label: "Home", href: "/", sublabel: "Overview & Index" },
  { label: "About", href: "/about", sublabel: "Journey & Vision" },
  { label: "Projects", href: "/projects", sublabel: "Featured Projects" },
  {
    label: "HackShastra",
    href: "/hackshastra",
    sublabel: "Tech Community",
  },
  { label: "Hackathons", href: "/hackathons", sublabel: "Mentoring & Judging" },
  { label: "Contact", href: "/contact", sublabel: "Direct Communication" },
];

export function SiteNav({
  socials,
  brandIcon = "/icon.svg",
}: {
  socials: SocialLink[];
  brandIcon?: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const language = useSiteLanguage();
  useEffect(() => {
    document.documentElement.lang =
      pathname?.startsWith("/secret-admin") || language === "hi-Latn"
        ? "en"
        : language;
  }, [language, pathname]);
  if (pathname?.startsWith("/secret-admin")) return null;

  const isAboutRoute = pathname === "/about" || pathname?.startsWith("/about/");

  return (
    <header
      className={`site-header-clean ${isAboutRoute ? "site-header-editorial" : ""} ${menuOpen ? "menu-is-open" : ""}`}
    >
      <Link className="clean-brand" href="/" aria-label="Tanmay Tiwari">
        <Image
          src={brandIcon}
          alt="Tanmay Tiwari"
          width={30}
          height={30}
          className="brand-logo-icon"
          priority
          unoptimized
        />
        <span className="brand-name-title">
          Tanmay <span className="brand-name-accent">Tiwari</span>
        </span>
      </Link>

      <div className="clean-header-right">
        <Link className="header-contact-link" href="/contact">
          <T>Let’s talk</T> <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
        <StaggeredMenu
          items={navItems}
          socials={socials}
          prelayerColors={["#000000", "#ed3535"]}
          accentColor="#ff4747"
          onStateChange={setMenuOpen}
        />
      </div>
    </header>
  );
}

export function Footer(_props: { name?: string; email?: string }) {
  void _props;
  return null;
}

export function MotionLayer() {
  const pathname = usePathname();
  const initialPageEntrance = useInitialPageEntrance();

  useEffect(() => {
    // Disable smooth scrolling on admin dashboard & login to prevent interference with forms & modals
    if (pathname?.startsWith("/secret-admin")) return;

    let disposed = false;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return () => {
        disposed = true;
      };
    }

    const lifetime = new AbortController();
    let lenis:
      | {
          raf: (t: number) => void;
          destroy: () => void;
          stop: () => void;
          start: () => void;
          on: (event: "scroll", callback: () => void) => () => void;
        }
      | undefined;
    let frame = 0;
    let refreshFrame = 0;
    let gsapCtx: { revert: () => void } | undefined;
    const animeAnimations: Array<{ revert: () => unknown }> = [];
    const animeObservers: Array<{
      ready: boolean;
      reverted: boolean;
      target: HTMLElement | null;
      refresh: () => unknown;
      revert: () => unknown;
    }> = [];
    const iconAnimations = new Map<SVGElement, { revert: () => unknown }>();
    const interactionListeners: Array<{
      element: HTMLElement;
      event: string;
      listener: EventListener;
    }> = [];
    let gsapMedia: { revert: () => void } | undefined;
    let cleanedUp = false;
    const pauseForTransition = () => lenis?.stop();
    const resumeAfterCover = () => {
      const classes = document.documentElement.classList;
      if (
        !classes.contains("portfolio-loading") &&
        !classes.contains("portfolio-transitioning")
      )
        lenis?.start();
    };
    window.addEventListener("portfolio:transition-start", pauseForTransition);
    window.addEventListener("portfolio:transition-end", resumeAfterCover);
    window.addEventListener("portfolio:preloader-complete", resumeAfterCover);

    const cleanupMotion = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      lifetime.abort();
      window.removeEventListener(
        "portfolio:transition-start",
        pauseForTransition,
      );
      window.removeEventListener("portfolio:transition-end", resumeAfterCover);
      window.removeEventListener(
        "portfolio:preloader-complete",
        resumeAfterCover,
      );
      cancelAnimationFrame(frame);
      cancelAnimationFrame(refreshFrame);
      interactionListeners.forEach(({ element, event, listener }) =>
        element.removeEventListener(event, listener),
      );
      iconAnimations.forEach((animation) => animation.revert());
      iconAnimations.clear();
      animeObservers.forEach((observer) => observer.revert());
      animeAnimations.forEach((animation) => animation.revert());
      gsapMedia?.revert();
      gsapCtx?.revert();
      lenis?.destroy();
    };

    (async () => {
      try {
        const [
          { default: Lenis },
          { gsap },
          { ScrollTrigger },
          { animate, onScroll },
        ] = await Promise.all([
          import("lenis"),
          import("gsap"),
          import("gsap/ScrollTrigger"),
          import("animejs"),
        ]);
        if (disposed) return;

        // Warm the existing libraries behind the cover, then let the home
        // entrance begin as it lifts. Scrolling remains locked until completion.
        await waitForPreloaderReveal(lifetime.signal);
        if (disposed || lifetime.signal.aborted) return;

        gsap.registerPlugin(ScrollTrigger);

        lenis = new Lenis({
          duration: 0.85,
          smoothWheel: true,
          anchors: true,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        });

        lenis.on("scroll", ScrollTrigger.update);
        if (
          document.documentElement.classList.contains(
            "portfolio-transitioning",
          ) ||
          document.documentElement.classList.contains("portfolio-loading")
        )
          lenis.stop();

        const tick = (time: number) => {
          lenis?.raf(time);
          frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);

        gsapCtx = gsap.context(() => {
          const homeHero =
            document.querySelector<HTMLElement>("[data-home-hero]");
          const media = gsap.matchMedia();
          gsapMedia = media;
          if (homeHero) {
            const select = gsap.utils.selector(homeHero);
            if (initialPageEntrance && window.scrollY < 30) {
              gsap
                .timeline({ defaults: { ease: "power3.out" } })
                .from(select("[data-hero-word]"), {
                  opacity: 0,
                  yPercent: 46,
                  rotation: 2,
                  duration: 0.72,
                  stagger: 0.035,
                  clearProps: "all",
                })
                .from(
                  select("[data-hero-caption]"),
                  {
                    opacity: 0,
                    y: 16,
                    duration: 0.56,
                    clearProps: "all",
                  },
                  0.14,
                )
                .from(
                  select("[data-hero-stage]"),
                  {
                    y: 22,
                    duration: 0.68,
                    clearProps: "all",
                  },
                  0,
                );
            }

            media.add(
              "(min-height: 530px) and (prefers-reduced-motion: no-preference)",
              () => {
                const hat = select("[data-hero-hat]");
                const glasses = select("[data-hero-glasses]");
                const followUp = select("[data-hero-next]");
                const cards = select("[data-hero-scatter]");
                const canvas =
                  homeHero.querySelector<HTMLCanvasElement>("[data-hero-fog]");
                const story =
                  homeHero.querySelector<HTMLElement>("[data-intro-story]");
                if (!canvas || !story) return;
                const fog = createHeroFog(canvas);
                let trackHeight = 0;
                const clearSkip = () =>
                  homeHero.removeAttribute("data-hero-skipped");
                const transition = gsap.timeline({
                  defaults: { ease: "none" },
                  scrollTrigger: {
                    trigger: homeHero,
                    start: "top top",
                    // Leave the last 6% of the pin for the clear, stationary bio.
                    end: () => {
                      trackHeight = homeHero.offsetHeight;
                      return `+=${(trackHeight - story.offsetHeight) * 0.94}`;
                    },
                    scrub: 0.2,
                    onLeave(trigger) {
                      // A jump past both sticky scenes doesn't need their first
                      // render. Cancel the pending scrub, including its target,
                      // so a jump straight back to the top skips it both ways.
                      if (trigger.scroll() < trigger.start + trackHeight)
                        return;
                      const at = transition.totalProgress();
                      if (at === 1) return;
                      trigger
                        .getTween()
                        .resetTo("totalProgress", at, at)
                        .pause();
                      homeHero.setAttribute("data-hero-skipped", "");
                    },
                    onEnterBack(trigger) {
                      if (!homeHero.hasAttribute("data-hero-skipped")) return;
                      clearSkip();
                      // The return can land anywhere, including inside the fog.
                      trigger.getTween().progress(1);
                    },
                    onRefreshInit: clearSkip,
                    onRefresh: fog.resize,
                    invalidateOnRefresh: true,
                  },
                });
                transition
                  .to(
                    select("[data-hero-field]"),
                    { autoAlpha: 0, y: -32, duration: 0.12 },
                    0.04,
                  )
                  .to(
                    select("[data-hero-aside]"),
                    { autoAlpha: 0, y: -20, duration: 0.12 },
                    0.06,
                  )
                  .to(
                    select("[data-hero-intro]"),
                    {
                      autoAlpha: 0,
                      y: -40,
                      filter: "blur(8px)",
                      duration: 0.16,
                    },
                    0.06,
                  )
                  .to(
                    select("[data-hero-code]"),
                    { autoAlpha: 0, duration: 0.28 },
                    0.01,
                  )
                  .to(
                    hat,
                    {
                      yPercent: -240,
                      xPercent: 8,
                      rotation: -11,
                      scale: 1.05,
                      duration: 0.37,
                      ease: "power2.inOut",
                    },
                    0.03,
                  )
                  .to(hat, { autoAlpha: 0, duration: 0.1 }, 0.32)
                  .to(
                    glasses,
                    {
                      yPercent: -735,
                      xPercent: -4,
                      rotation: 9,
                      scale: 1.14,
                      duration: 0.32,
                      ease: "power2.inOut",
                    },
                    0.12,
                  )
                  .to(glasses, { autoAlpha: 0, duration: 0.08 }, 0.36)
                  .fromTo(
                    followUp,
                    { autoAlpha: 0, scale: 0.96, filter: "blur(8px)" },
                    {
                      autoAlpha: 1,
                      scale: 1,
                      filter: "blur(0px)",
                      duration: 0.09,
                      ease: "power2.out",
                    },
                    0.4,
                  )
                  .fromTo(
                    cards,
                    {
                      autoAlpha: 0,
                      scale: 0.16,
                      rotation: (i: number) => (i % 2 ? 8 : -8),
                    },
                    {
                      autoAlpha: 1,
                      scale: 1,
                      rotation: 0,
                      duration: 0.14,
                      stagger: 0.016,
                      ease: "back.out(2.35)",
                    },
                    0.39,
                  )
                  .addLabel("fog", 0.7)
                  .set(canvas, { visibility: "visible" }, "fog")
                  .fromTo(
                    fog,
                    { progress: 0 },
                    { progress: 1, duration: 1, onUpdate: fog.draw },
                    "fog",
                  )
                  .to(
                    cards,
                    { autoAlpha: 0, scale: 0.94, duration: 0.16 },
                    "fog+=0.19",
                  )
                  .to(followUp, { autoAlpha: 0, duration: 0.1 }, "fog+=0.32")
                  // Swap the stationary scenes only while the fog is opaque.
                  .addLabel("covered", "fog+=0.5")
                  .set(select("[data-hero-scene]"), { autoAlpha: 0 }, "covered")
                  .from(
                    select("#intro"),
                    { autoAlpha: 0, duration: 0.01 },
                    "covered",
                  )
                  .fromTo(
                    select("[data-bio-line] a"),
                    { "--badge-pop": 0.8, autoAlpha: 0 },
                    {
                      "--badge-pop": 1,
                      autoAlpha: 1,
                      duration: 0.13,
                      stagger: { amount: 0.13 },
                      ease: "back.out(2)",
                    },
                    "fog+=0.61",
                  )
                  .set(canvas, { visibility: "hidden" }, "fog+=1");
                return clearSkip;
              },
            );

            media.add(
              "(max-height: 529px) and (prefers-reduced-motion: no-preference)",
              () => {
                select("[data-bio-line] a").forEach((badge) => {
                  gsap.fromTo(
                    badge,
                    { "--badge-pop": 0.8, opacity: 0 },
                    {
                      "--badge-pop": 1,
                      opacity: 1,
                      duration: 0.24,
                      ease: "back.out(2)",
                      scrollTrigger: {
                        trigger: badge,
                        start: "top 94%",
                        toggleActions: "play none none reset",
                      },
                    },
                  );
                });
              },
            );
          }

          const footer = document.querySelector<HTMLElement>(
            "[data-cinematic-footer]",
          );
          const footerPlane = footer?.querySelector<HTMLElement>(
            "[data-footer-plane]",
          );
          // Leave scroll-linked transforms to CSS when the browser supports them.
          if (
            footer &&
            footerPlane &&
            !CSS.supports(
              "(view-timeline-name: --footer-entry) and (animation-timeline: --footer-entry) and (animation-range: entry 0% entry calc(100% - 1px))",
            )
          ) {
            media.add("(prefers-reduced-motion: no-preference)", () => {
              gsap.fromTo(
                footerPlane,
                { yPercent: -23 },
                {
                  yPercent: 0,
                  ease: "none",
                  scrollTrigger: {
                    trigger: footer,
                    start: "top bottom",
                    end: "bottom bottom",
                    scrub: true,
                  },
                },
              );
            });
          }

          document.querySelectorAll<HTMLElement>(".reveal").forEach((el) => {
            const bounds = el.getBoundingClientRect();
            const initiallyVisible =
              bounds.top < window.innerHeight && bounds.bottom > 0;
            if (initiallyVisible) return;

            const observer = onScroll({
              target: el,
              axis: "y",
              // Anime v4 strings put the container threshold first. Object form keeps
              // the intended short entrance interval explicit and avoids long fades.
              enter: { target: "start", container: "94%" },
              leave: { target: "start", container: "80%" },
              // Lenis already smooths the native scroll position; scrub exactly to it
              // so fast scrolls and anchor jumps cannot leave a reveal half complete.
              sync: true,
              repeat: false,
            });
            animeObservers.push(observer);
            animeAnimations.push(
              animate(el, {
                y: [24, 0],
                opacity: [0, 1],
                ease: "out(3)",
                duration: 480,
                autoplay: observer,
              }),
            );
          });

          const bindArrowFeedback = (
            element: HTMLElement,
            icon: SVGElement | null,
          ) => {
            if (!icon) return;
            const setActive = (active: boolean) => {
              iconAnimations.get(icon)?.revert();
              iconAnimations.delete(icon);
              const animation = animate(icon, {
                translateX: active ? 3 : 0,
                translateY: active ? -1 : 0,
                duration: 170,
                ease: "out(3)",
              });
              iconAnimations.set(icon, animation);
            };
            const enter = (() => setActive(true)) as EventListener;
            const leave = (() => setActive(false)) as EventListener;
            ["pointerenter", "focusin"].forEach((event) => {
              element.addEventListener(event, enter);
              interactionListeners.push({ element, event, listener: enter });
            });
            ["pointerleave", "focusout"].forEach((event) => {
              element.addEventListener(event, leave);
              interactionListeners.push({ element, event, listener: leave });
            });
          };

          document
            .querySelectorAll<HTMLElement>(
              ".button, .header-contact-link, [data-cinematic-footer-link]",
            )
            .forEach((element) => {
              bindArrowFeedback(
                element,
                element.querySelector<SVGElement>("svg"),
              );
            });
          document
            .querySelectorAll<HTMLElement>(".project-card")
            .forEach((element) => {
              bindArrowFeedback(
                element,
                element.querySelector<SVGElement>(".project-open-btn svg"),
              );
            });

          const refreshMotion = () => {
            if (disposed) return;
            // The pinned gallery changes document flow, so refresh GSAP first and
            // then recalculate Anime's element offsets against the settled layout.
            ScrollTrigger.refresh();
            animeObservers.forEach((observer) => {
              const target = observer.target;
              if (observer.reverted || !observer.ready) return;
              if (!target || !target.isConnected) {
                observer.revert();
                return;
              }
              observer.refresh();
            });
          };
          refreshFrame = requestAnimationFrame(refreshMotion);
          void document.fonts?.ready.then(() => {
            if (!disposed) refreshMotion();
          });
        });
        if (disposed) cleanupMotion();
      } catch (err) {
        cleanupMotion();
        console.warn("Motion layer init:", err);
      }
    })();

    return () => {
      disposed = true;
      cleanupMotion();
    };
  }, [pathname, initialPageEntrance]);

  return null;
}
