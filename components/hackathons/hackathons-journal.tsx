"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { ArrowLeft, ArrowRight, Maximize2, X } from "lucide-react";
import type { ResolvedHackathonMoment } from "@/lib/hackathon-moments";
import HackathonsImage from "./hackathons-image";

function number(index: number) {
  return String(index + 1).padStart(2, "0");
}

// The gallery documents the journey as a whole; photos have no event association.
export default function HackathonsJournal({
  moments,
}: {
  moments: ResolvedHackathonMoment[];
}) {
  const id = useId();
  const [index, setIndex] = useState<number | null>(null);
  const current = index === null ? null : moments[index];
  const viewer = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const prints = useRef<Array<HTMLButtonElement | null>>([]);
  const opener = useRef<HTMLButtonElement | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const open = index !== null;
  const count = moments.length;

  useLayoutEffect(() => {
    const dialog = viewer.current;
    if (!open || !dialog) return;
    const trigger = opener.current;
    dialog.showModal();
    const animation = zoom(stage.current, trigger, false);
    return () => {
      animation?.cancel();
      dialog.close();
      trigger?.focus({ preventScroll: true });
    };
  }, [open]);

  function close() {
    const animation = zoom(stage.current, opener.current, true);
    if (!animation) setIndex(null);
    else animation.onfinish = () => setIndex(null);
  }

  function change(next: number) {
    const target = (next + count) % count;
    if (open) setIndex(target);
    else prints.current[target]?.focus();
  }

  function navigate(event: KeyboardEvent, from: number) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = {
      ArrowLeft: from - 1,
      ArrowRight: from + 1,
      Home: 0,
      End: count - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    change(target);
  }

  return (
    <div className="hk-photo-journal">
      <div className="hk-contact-sheet">
        {moments.map((photo, i) => (
          <button
            type="button"
            key={photo.id}
            ref={(node) => {
              prints.current[i] = node;
            }}
            className="hk-print"
            aria-haspopup="dialog"
            aria-label={`Open photograph ${i + 1}: ${photo.title}`}
            onKeyDown={(event) => navigate(event, i)}
            onClick={(event) => {
              opener.current = event.currentTarget;
              setIndex(i);
            }}
          >
            <span className="hk-print-frame" data-hk-image>
              <HackathonsImage
                src={photo.src}
                alt={photo.alt}
                sizes="(max-width: 640px) 92vw, 60vw"
              />
            </span>
            <span className="hk-print-caption">
              <span className="hk-meta">Fig. {number(i)}</span>
              {photo.title}
              <Maximize2 size={17} aria-hidden />
            </span>
          </button>
        ))}
      </div>
      <dialog
        className="hk-viewer"
        ref={viewer}
        data-lenis-prevent
        aria-labelledby={`${id}-name`}
        aria-describedby={`${id}-note`}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onKeyDown={(event) => navigate(event, index ?? 0)}
      >
        <header>
          <span className="hk-meta">
            From the floor / {number(index ?? 0)} of {number(count - 1)}
          </span>
          <button
            className="hk-icon-button"
            type="button"
            aria-label="Close photograph viewer"
            onClick={close}
          >
            <X aria-hidden />
          </button>
        </header>
        <div
          className="hk-viewer-stage"
          ref={stage}
          onTouchStart={({ touches }) => {
            touch.current =
              touches.length === 1
                ? { x: touches[0].clientX, y: touches[0].clientY }
                : null;
          }}
          onTouchEnd={({ changedTouches }) => {
            if (!touch.current) return;
            const dx = changedTouches[0].clientX - touch.current.x;
            const dy = changedTouches[0].clientY - touch.current.y;
            touch.current = null;
            if (Math.abs(dx) > Math.max(50, Math.abs(dy)))
              change((index ?? 0) + (dx < 0 ? 1 : -1));
          }}
        >
          {current && (
            <HackathonsImage
              key={current.id}
              src={current.src}
              alt={current.alt}
              sizes="95vw"
            />
          )}
        </div>
        <footer>
          <div aria-live="polite" aria-atomic="true">
            <h3 id={`${id}-name`}>{current?.title}</h3>
            <p id={`${id}-note`}>{current?.caption}</p>
          </div>
          {count > 1 && (
            <div className="hk-viewer-controls">
              <button
                type="button"
                className="hk-icon-button"
                aria-label="Previous photograph"
                onClick={() => change((index ?? 0) - 1)}
              >
                <ArrowLeft aria-hidden />
              </button>
              <button
                type="button"
                className="hk-icon-button"
                aria-label="Next photograph"
                onClick={() => change((index ?? 0) + 1)}
              >
                <ArrowRight aria-hidden />
              </button>
            </div>
          )}
        </footer>
      </dialog>
    </div>
  );
}

function zoom(
  stage: HTMLElement | null,
  trigger: HTMLElement | null,
  reverse: boolean,
) {
  if (
    !stage ||
    !trigger ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const start = trigger
    .querySelector(".hk-print-frame")
    ?.getBoundingClientRect();
  const end = stage.getBoundingClientRect();
  if (!start || !end.width || !end.height) return;
  const x = start.left + start.width / 2 - end.left - end.width / 2;
  const y = start.top + start.height / 2 - end.top - end.height / 2;
  const scale = Math.min(start.width / end.width, start.height / end.height);
  const frames = [
    { transform: `translate(${x}px,${y}px) scale(${scale})` },
    { transform: "none" },
  ];
  return stage.animate(reverse ? frames.reverse() : frames, {
    duration: reverse ? 260 : 480,
    easing: "cubic-bezier(.16,1,.3,1)",
  });
}
