"use client";

import { useEffect, useRef, type RefObject } from "react";
import s from "./home-experience-journey.module.css";

type Props = {
  scroller: RefObject<HTMLDivElement | null>;
  clearPreview: () => void;
};

export default function JourneySpider({ scroller, clearPreview }: Props) {
  const guide = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const rail = scroller.current!;
    const cursor = guide.current!;
    const spider = cursor.querySelector("svg")!;
    const plot = cursor.parentElement!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const lifetime = new AbortController();
    const { signal } = lifetime;
    let width = rail.clientWidth;
    let x = width * 0.8;
    let drag: { startX: number; scroll: number; moved: boolean } | undefined;
    let frame = 0;
    let pending = 0;
    let animate: ((next: number, delta: number) => void) | undefined;
    let context: { revert: () => void } | undefined;

    function reset() {
      width = rail.clientWidth;
      x = rail.scrollLeft + width * 0.8;
      cursor.style.transform = `translate3d(${x}px,0,0)`;
    }
    reset();
    const resize = new ResizeObserver(reset);
    resize.observe(rail);
    function move(next: number) {
      pending = Math.max(26, Math.min(plot.clientWidth - 26, next));
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (animate && !reduced.matches) animate(pending, pending - x);
        else cursor.style.transform = `translate3d(${pending}px,0,0)`;
        x = pending;
      });
    }
    void import("gsap").then(({ gsap }) => {
      if (signal.aborted || reduced.matches) return;
      context = gsap.context(() => {
        const glide = gsap.quickTo(cursor, "x", { duration: 0.32, ease: "power3.out" });
        const swing = gsap.quickTo(spider, "rotation", { duration: 0.22, ease: "power2.out" });
        const settle = gsap.delayedCall(0.1, () => swing(0)).pause();
        animate = (next, delta) => {
          glide(next);
          swing(gsap.utils.clamp(-22, 22, -delta * 0.9));
          settle.restart(true);
        };
      }, plot);
    }).catch(() => { /* The pointer still follows without easing. */ });

    function follow(event: FocusEvent | MouseEvent) {
      const button = event.target instanceof Element ? event.target.closest("button") : null;
      const bounds = plot.getBoundingClientRect();
      if (event instanceof MouseEvent && (!button || button.hasAttribute("data-current"))) {
        move(event.clientX - bounds.left);
      } else if (button) {
        const rect = button.getBoundingClientRect();
        const left = Math.max(rect.left - bounds.left, rail.scrollLeft);
        const right = Math.min(rect.right - bounds.left, rail.scrollLeft + width);
        move((left + right) / 2);
      }
    }
    rail.addEventListener("focusin", follow, { signal });
    rail.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "mouse" || event.button !== 0 || rail.scrollWidth <= width) return;
      drag = { startX: event.clientX, scroll: rail.scrollLeft, moved: false };
    }, { signal });
    rail.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const delta = drag ? event.clientX - drag.startX : 0;
      if (drag && event.buttons === 1 && (drag.moved || Math.abs(delta) > 5)) {
        if (!drag.moved) {
          rail.setPointerCapture(event.pointerId);
          rail.dataset.dragging = "true";
          clearPreview();
          drag.moved = true;
        }
        rail.scrollTo(drag.scroll - delta, 0);
        return;
      }
      if (!reduced.matches) follow(event);
    }, { signal });
    rail.addEventListener("pointerleave", () => {
      if (!drag?.moved) drag = undefined;
    }, { signal });
    function finish() {
      drag = undefined;
      delete rail.dataset.dragging;
    }
    rail.addEventListener("pointerup", finish, { signal });
    rail.addEventListener("pointercancel", finish, { signal });
    rail.addEventListener("lostpointercapture", finish, { signal });
    rail.addEventListener("scroll", () => move(rail.scrollLeft + width / 2), { signal, passive: true });
    return () => {
      lifetime.abort();
      cancelAnimationFrame(frame);
      resize.disconnect();
      context?.revert();
      finish();
    };
  }, [clearPreview, scroller]);

  return <div ref={guide} className={s.guide} aria-hidden="true">
    <svg width="52" height="53" viewBox="0 0 52 53" fill="none">
      <path d="M26 0V24" stroke="currentColor" strokeWidth="1.4" />
      <g stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 29 14 23 12 14M19 32 9 28 4 20M19 35 9 37 4 44M20 38 15 44 16 50" />
        <path d="M31 29 38 23 40 14M33 32 43 28 48 20M33 35 43 37 48 44M32 38 37 44 36 50" />
      </g>
      <ellipse cx="26" cy="30" rx="9" ry="10" fill="currentColor" />
      <ellipse cx="26" cy="37" rx="8" ry="6.5" fill="currentColor" />
      <g fill="#10090a"><circle cx="22.5" cy="37" r="2.7"/><circle cx="29.5" cy="37" r="2.7"/></g>
      <g fill="white"><circle cx="23" cy="36.5" r="1.3"/><circle cx="29" cy="36.5" r="1.3"/></g>
    </svg>
  </div>;
}
