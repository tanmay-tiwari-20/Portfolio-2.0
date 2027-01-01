"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { waitForAboutSignatureReady } from "@/lib/about-signature-ready";
import {
  SIGNATURE_PROGRESS,
  signaturePenAngle,
  signaturePenFrame,
} from "@/lib/signature-pen";
import {
  SIGNATURE_STROKES,
  SIGNATURE_VIEWBOX,
  SIGNATURE_WIDTH,
  SIGNATURE_HEIGHT,
} from "@/lib/tanmay-signature";

type SignatureRevealProps = {
  /** Optional extra images to gate on before revealing the signature. */
  imageSources?: string[];
  /** Show a quiet replay control after the signature finishes drawing. */
  allowReplay?: boolean;
  className?: string;
};

/** Original ink artwork and precision nib choreography, independent of the hero timeline. */
export default function SignatureReveal({
  imageSources,
  allowReplay = false,
  className = "",
}: SignatureRevealProps) {
  const id = useId().replaceAll(":", "");
  const rootRef = useRef<HTMLDivElement>(null);
  const penRef = useRef<SVGGElement>(null);
  const runAnimationRef = useRef<(() => void) | null>(null);
  const [canReplay, setCanReplay] = useState(false);
  // The route's initial assets are the only ones relevant to this one-time reveal.
  const initialImages = useRef(imageSources);

  useEffect(() => {
    const root = rootRef.current;
    const page = root?.closest<HTMLElement>(".about-page");
    if (!root || !page) return;

    const controller = new AbortController();
    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const paths = Array.from(
      root.querySelectorAll<SVGPathElement>("[data-signature-pen]"),
    );
    let animations: Animation[] = [];
    const pen = penRef.current;
    let penFrame = 0;
    let finished = false;
    let runToken = 0;

    const cancelActive = () => {
      window.cancelAnimationFrame(penFrame);
      penFrame = 0;
      animations.forEach((animation) => animation.cancel());
      animations = [];
    };

    const finish = (smoothLift = false) => {
      if (controller.signal.aborted || finished) return;
      finished = true;
      window.cancelAnimationFrame(penFrame);
      penFrame = 0;
      if (pen) {
        if (smoothLift && !motionPreference.matches) {
          pen.style.transition = "opacity 240ms cubic-bezier(0.22, 1, 0.36, 1)";
        } else {
          pen.style.transition = "none";
        }
        pen.style.opacity = "0";
      }
      // Set the underlying value before canceling fill-forwards animations.
      paths.forEach((path) => {
        path.style.strokeDashoffset = "0";
        path.style.opacity = "1";
      });
      animations.forEach((animation) => animation.cancel());
      animations = [];
      root.dataset.signatureState = "complete";
      if (!motionPreference.matches && Boolean(Element.prototype.animate)) {
        setCanReplay(true);
      }
    };

    const startDrawing = () => {
      if (controller.signal.aborted) return;
      if (motionPreference.matches || !Element.prototype.animate) {
        finish(false);
        return;
      }

      runToken += 1;
      const activeRun = runToken;
      cancelActive();
      finished = false;
      setCanReplay(false);

      if (pen) {
        pen.style.transition = "none";
        pen.style.opacity = "0";
      }
      paths.forEach((path) => {
        path.style.strokeDashoffset = "1";
        path.style.opacity = "0";
      });

      root.dataset.signatureState = "drawing";
      const pathLengths = paths.map((path) => path.getTotalLength());
      const timelineStart = document.timeline.currentTime;
      let start = 0;
      paths.forEach((path, index) => {
        const stroke = SIGNATURE_STROKES[index];
        start += stroke.delay ?? 0;
        // Vary pen speed within a stroke; the filled silhouette supplies
        // pressure variation without outlining the letters or typing glyphs.
        const animation = path.animate(
          SIGNATURE_PROGRESS.map(({ offset, progress }) => ({
            strokeDashoffset: String(1 - progress),
            opacity: 1,
            offset,
          })),
          {
            duration: stroke.duration,
            delay: start,
            easing: "linear",
            fill: "forwards",
          },
        );
        // Share one WAAPI start time so the nib never leads or trails ink.
        if (typeof timelineStart === "number")
          animation.startTime = timelineStart;
        animations.push(animation);
        start += stroke.duration;
      });

      const followPen = () => {
        if (
          controller.signal.aborted ||
          finished ||
          !pen ||
          activeRun !== runToken
        )
          return;
        // The last animation includes all preceding delays. Earlier
        // animations clamp their currentTime as soon as their stroke ends.
        const clock = animations[animations.length - 1]?.currentTime;
        const elapsed = typeof clock === "number" ? clock : 0;
        const frame = signaturePenFrame(elapsed);
        if (!frame) {
          pen.style.transition = "opacity 220ms cubic-bezier(0.22, 1, 0.36, 1)";
          pen.style.opacity = "0";
          return;
        }
        const point = paths[frame.index].getPointAtLength(
          pathLengths[frame.index] * frame.progress,
        );
        let x = point.x;
        let y = point.y;
        let liftTilt = 0;
        if (frame.lift !== null && frame.index > 0) {
          const previous = paths[frame.index - 1].getPointAtLength(
            pathLengths[frame.index - 1],
          );
          const travel = frame.lift * frame.lift * (3 - 2 * frame.lift);
          const arc = Math.sin(Math.PI * frame.lift);
          x = previous.x + (x - previous.x) * travel;
          y = previous.y + (y - previous.y) * travel - arc * 10;
          liftTilt = arc * 4;
        }
        // Smooth touch-down fade during the first 100ms, softened slightly during lifts.
        const touchIn = Math.min(1, elapsed / 100);
        const liftDim =
          frame.lift !== null ? 0.82 + 0.18 * Math.cos(Math.PI * frame.lift) : 1;
        pen.setAttribute(
          "transform",
          `translate(${x} ${y}) rotate(${signaturePenAngle(x, y) + liftTilt})`,
        );
        pen.style.opacity = String(Number((touchIn * liftDim).toFixed(3)));
        penFrame = window.requestAnimationFrame(followPen);
      };
      penFrame = window.requestAnimationFrame(followPen);
      void Promise.all(animations.map((animation) => animation.finished))
        .then(() => {
          if (activeRun === runToken) finish(true);
        })
        .catch(() => {
          if (!controller.signal.aborted && activeRun === runToken) finish(false);
        });
    };

    runAnimationRef.current = startDrawing;

    const onMotionChange = () => {
      if (motionPreference.matches) {
        setCanReplay(false);
        finish(false);
      }
    };
    motionPreference.addEventListener("change", onMotionChange);

    if (motionPreference.matches || !Element.prototype.animate) {
      finish(false);
    } else {
      root.dataset.signatureState = "waiting";
      paths.forEach((path) => {
        path.style.strokeDashoffset = "1";
        path.style.opacity = "0";
      });

      void waitForAboutSignatureReady({
        root: page,
        signal: controller.signal,
        imageSources: initialImages.current,
      })
        .then((mode) => {
          if (controller.signal.aborted || finished) return;
          if (mode === "static" || motionPreference.matches) {
            finish(false);
            return;
          }
          startDrawing();
        })
        .catch(() => {
          if (!controller.signal.aborted) finish(false);
        });
    }

    return () => {
      runAnimationRef.current = null;
      controller.abort();
      cancelActive();
      if (pen) pen.style.opacity = "0";
      motionPreference.removeEventListener("change", onMotionChange);
    };
  }, []);

  const handleReplay = useCallback(() => {
    runAnimationRef.current?.();
  }, []);

  return (
    <div className={`relative block ${className}`}>
      <div
        ref={rootRef}
        className="group/signature relative isolate w-full text-[#f8efe4]"
        data-signature-state="waiting"
        role="img"
        aria-label="Tanmay Tiwari, handwritten signature"
        style={{ aspectRatio: `${SIGNATURE_WIDTH} / ${SIGNATURE_HEIGHT}` }}
      >
        <svg
          viewBox={SIGNATURE_VIEWBOX}
          width={SIGNATURE_WIDTH}
          height={SIGNATURE_HEIGHT}
          className="block h-full w-full overflow-visible opacity-0 group-data-[signature-state=drawing]/signature:opacity-100 group-data-[signature-state=complete]/signature:opacity-100 motion-reduce:opacity-100"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <linearGradient
              id={`${id}-nib-metal`}
              x1="-3.5"
              x2="3.5"
              y1="-2"
              y2="-15"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#9c7040" />
              <stop offset="32%" stopColor="#f5ddb2" />
              <stop offset="56%" stopColor="#fff3d9" />
              <stop offset="80%" stopColor="#d9a86c" />
              <stop offset="100%" stopColor="#7f572e" />
            </linearGradient>
            <linearGradient
              id={`${id}-pen-grip`}
              x1="-4"
              x2="4"
              y1="0"
              y2="0"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#120e11" />
              <stop offset="35%" stopColor="#3c3339" />
              <stop offset="62%" stopColor="#1e181c" />
              <stop offset="100%" stopColor="#0a0809" />
            </linearGradient>
            <linearGradient
              id={`${id}-pen-barrel`}
              x1="-4.5"
              x2="4.5"
              y1="0"
              y2="0"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#151014" />
              <stop offset="28%" stopColor="#4c4149" />
              <stop offset="44%" stopColor="#6b5e67" />
              <stop offset="62%" stopColor="#261f24" />
              <stop offset="100%" stopColor="#0d0a0c" />
            </linearGradient>
            <linearGradient
              id={`${id}-brass-band`}
              x1="-4.5"
              x2="4.5"
              y1="0"
              y2="0"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#8d653a" />
              <stop offset="38%" stopColor="#f7e0b6" />
              <stop offset="65%" stopColor="#d6a56b" />
              <stop offset="100%" stopColor="#73502c" />
            </linearGradient>
            {SIGNATURE_STROKES.map((stroke) => (
              <mask
                key={stroke.id}
                id={`${id}-${stroke.id}`}
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width={SIGNATURE_WIDTH}
                height={SIGNATURE_HEIGHT}
                style={{ maskType: "luminance" }}
              >
                <path
                  d={stroke.path}
                  fill="none"
                  stroke="white"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength="1"
                  strokeDasharray="1 1"
                  strokeDashoffset="1"
                  opacity="0"
                  data-signature-pen
                  className="motion-reduce:[stroke-dashoffset:0] motion-reduce:opacity-100"
                />
              </mask>
            ))}
          </defs>
          {SIGNATURE_STROKES.map((stroke) => {
            const isFlourish = stroke.id === "signoff";
            return (
              <path
                key={stroke.id}
                d={stroke.ink}
                fill={isFlourish ? "#edbd83" : "currentColor"}
                fillOpacity={isFlourish ? 0.85 : 1}
                mask={`url(#${id}-${stroke.id})`}
              />
            );
          })}
          <g
            ref={penRef}
            data-writing-pen
            opacity="0"
            aria-hidden="true"
            className="pointer-events-none motion-reduce:hidden"
          >
            {/* Soft shadow offset below the pen to ground it above the ink. */}
            <path
              d="M1.2 1.8 C-1.4 -4 -2.8 -12 -2.2 -19 L-3.4 -47 C-3.4 -50.5 3.4 -50.5 3.4 -47 L2.4 -19 C3 -12 2.4 -4 1.2 1.8 Z"
              fill="#000000"
              fillOpacity="0.38"
              transform="translate(2.5 2.5)"
            />
            {/* Wet ink contact glint right at the nib tip (0, 0). */}
            <circle cx="0" cy="0" r="1.8" fill="#fff4df" fillOpacity="0.85" />
            {/* Tapered two-tone gold fountain nib with split tines and breather hole. */}
            <path
              d="M0 0 C-1.2 -4.2 -3.3 -8.2 -3.4 -11.4 L-2.1 -15.8 H2.1 L3.4 -11.4 C3.3 -8.2 1.2 -4.2 0 0 Z"
              fill={`url(#${id}-nib-metal)`}
            />
            <path
              d="M0 -0.8 V-9.4"
              stroke="#4d3218"
              strokeWidth="0.65"
              strokeLinecap="round"
            />
            <circle cx="0" cy="-10.2" r="0.95" fill="#4d3218" />
            {/* Fine brass collar above the nib. */}
            <rect
              x="-2.5"
              y="-16.5"
              width="5"
              height="1.5"
              rx="0.5"
              fill={`url(#${id}-brass-band)`}
            />
            {/* Contoured obsidian grip section. */}
            <path
              d="M-2.5 -16.5 C-3.1 -19.5 -3.6 -22.5 -3.8 -25.5 H3.8 C3.6 -22.5 3.1 -19.5 2.5 -16.5 Z"
              fill={`url(#${id}-pen-grip)`}
            />
            {/* Dual champagne-brass section rings. */}
            <rect
              x="-4"
              y="-27.2"
              width="8"
              height="1.9"
              rx="0.6"
              fill={`url(#${id}-brass-band)`}
            />
            {/* Sleek tapered obsidian-lacquer barrel. */}
            <path
              d="M-4 -27.2 L-3.6 -47.5 C-3.5 -51.4 3.5 -51.4 3.6 -47.5 L4 -27.2 Z"
              fill={`url(#${id}-pen-barrel)`}
            />
            {/* Subtle specular edge highlight along the lacquer barrel. */}
            <path
              d="M-1.5 -28.2 L-1.3 -47.2"
              stroke="#ffffff"
              strokeOpacity="0.22"
              strokeWidth="0.85"
              strokeLinecap="round"
            />
            {/* Upper brass finial ring and slim pocket clip. */}
            <rect
              x="-3.6"
              y="-47.6"
              width="7.2"
              height="1.3"
              rx="0.5"
              fill={`url(#${id}-brass-band)`}
            />
            <path
              d="M2.1 -46.8 V-33.5 C2.1 -32.2 3.1 -31.8 3.2 -32.8"
              fill="none"
              stroke={`url(#${id}-brass-band)`}
              strokeWidth="1.05"
              strokeLinecap="round"
            />
          </g>
        </svg>
        <noscript>
          <span className="absolute inset-0 flex items-center font-[Georgia,serif] text-2xl italic">
            Tanmay Tiwari
          </span>
        </noscript>
      </div>
      {allowReplay && canReplay && (
        <button
          type="button"
          onClick={handleReplay}
          aria-label="Replay handwritten signature"
          title="Replay signature"
          className="absolute -right-9 bottom-1.5 inline-flex size-7 items-center justify-center rounded-full border border-[#edbd83]/20 bg-white/[0.03] text-[#edbd83]/65 transition-all duration-200 hover:border-[#edbd83]/45 hover:bg-[#edbd83]/10 hover:text-[#edbd83] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#edbd83] motion-reduce:hidden"
        >
          <RotateCcw size={12} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
