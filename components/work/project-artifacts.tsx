"use client";

import { useState } from "react";
import {
  Check,
  Code2,
  Heart,
  MessageCircle,
  Mic,
  MicOff,
  Pointer,
  Video,
} from "lucide-react";

const KNOWN_MARKS = new Set([
  "nextdotjs",
  "react",
  "threedotjs",
  "socketdotio",
  "nodedotjs",
  "express",
  "mongodb",
  "redis",
  "cloudinary",
  "clerk",
  "typescript",
  "vite",
  "docker",
  "framer",
  "gsap",
  "tailwindcss",
  "webrtc",
]);

function normalizeIconName(tag: string) {
  const clean = tag
    .toLowerCase()
    .trim()
    .replaceAll(".", "dot")
    .replaceAll(" ", "");
  if (clean === "framermotion") return "framer";
  if (clean === "reactdotjs" || clean === "reactjs") return "react";
  if (clean === "reactthreefiber") return "threedotjs";
  if (clean === "gsapscrolltrigger") return "gsap";
  return clean;
}

export function TechMark({
  tag,
  className = "",
}: {
  tag: string;
  className?: string;
}) {
  const icon = normalizeIconName(tag);
  if (KNOWN_MARKS.has(icon)) {
    return (
      <i
        aria-hidden="true"
        className={`inline-block h-3.5 w-3.5 shrink-0 bg-current ${className}`}
        style={{
          maskImage: `url(/exhibition/icons/${icon}.svg)`,
          WebkitMaskImage: `url(/exhibition/icons/${icon}.svg)`,
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
          maskPosition: "center",
          WebkitMaskPosition: "center",
          maskSize: "contain",
          WebkitMaskSize: "contain",
        }}
      />
    );
  }
  return (
    <Code2
      size={13}
      aria-hidden="true"
      className={`shrink-0 opacity-70 ${className}`}
    />
  );
}

const ARTIFACT_META: Record<
  string,
  { eyebrow: string; hint: string; note: string }
> = {
  unoverse: {
    eyebrow: "Table artifact",
    hint: "Shuffle the deck",
    note: "A tactile sample from the 3D UNO tabletop — tap to fan & shuffle the hand.",
  },
  spools: {
    eyebrow: "Thread artifact",
    hint: "Leave a heart",
    note: "Real-time post feedback from Spools Circles — tap to react to the thread.",
  },
  "hackshastra-website": {
    eyebrow: "Event stub",
    hint: "Tear the admit stub",
    note: "Every HackShastra event starts with a pass — click to tear off your stub.",
  },
  baithak: {
    eyebrow: "Call room switch",
    hint: "Toggle live mic",
    note: "Instant WebRTC room control from Baithak — click to test the mic meter.",
  },
};

export function hasProjectArtifact(slug: string): boolean {
  return Object.hasOwn(ARTIFACT_META, slug);
}

export function ProjectArtifact({ slug }: { slug: string }) {
  const meta = ARTIFACT_META[slug];
  const [step, setStep] = useState(0);
  if (!meta) return null;
  const active = step % 2 === 1;
  const toggle = () => setStep((n) => n + 1);

  return (
    <div className="work-note relative flex flex-col justify-between gap-4 p-5 sm:p-6">
      <span className="work-tape" aria-hidden="true" />
      <div className="flex items-center justify-between gap-3">
        <span className="text-[9px] font-semibold tracking-[0.16em] text-[#a52e2b] uppercase">
          {meta.eyebrow}
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[#72554e]">
          <Pointer size={12} aria-hidden="true" />
          {meta.hint}
        </span>
      </div>

      <div className="flex min-h-20 items-center justify-center py-2">
        {slug === "unoverse" && (
          <button
            type="button"
            onClick={toggle}
            aria-label="Shuffle the sample UNO cards"
            className="group relative flex h-18 w-44 cursor-pointer items-center justify-center border-0 bg-transparent p-0"
          >
            {[0, 1, 2].map((i) => {
              const suit = (i + step) % 4;
              const colors = [
                "bg-[#b82f2b] text-[#fffaf7]",
                "bg-[#2d5d7c] text-[#fffaf7]",
                "bg-[#c6832c] text-[#fffaf7]",
                "bg-[#3d6b52] text-[#fffaf7]",
              ];
              const labels = ["7", "+2", "3", "9"];
              const angles = [-14, 0, 14];
              return (
                <span
                  key={i}
                  style={{
                    transform: `translateX(${(i - 1) * 28}px) rotate(${angles[i] + (active ? (i - 1) * 4 : 0)}deg)`,
                  }}
                  className={`absolute flex h-16 w-12 items-center justify-center rounded-md border-2 border-[#fffaf1] font-display text-lg font-bold shadow-[0_8px_16px_-8px_#361e2288] transition-transform duration-300 group-hover:scale-105 ${colors[suit]}`}
                >
                  {labels[suit]}
                </span>
              );
            })}
          </button>
        )}

        {slug === "spools" && (
          <button
            type="button"
            onClick={toggle}
            aria-label="React to sample Spools thread"
            aria-pressed={active}
            className="inline-flex min-h-12 cursor-pointer items-center gap-3 rounded-full border border-[#72554e]/25 bg-[#fffaf1] px-5 py-2.5 text-sm font-medium text-[#361e22] shadow-sm transition-all hover:border-[#a52e2b] active:scale-95"
          >
            <MessageCircle size={17} className="text-[#675071]" />
            <span className="font-mono text-xs text-[#72554e]">
              {active ? "12 replies · ♥" : "12 replies · ···"}
            </span>
            <Heart
              size={17}
              className={`transition-transform duration-200 ${active ? "scale-125 text-[#a52e2b]" : "text-[#72554e]"}`}
              fill={active ? "currentColor" : "none"}
            />
          </button>
        )}

        {slug === "hackshastra-website" && (
          <button
            type="button"
            onClick={toggle}
            aria-label={
              active
                ? "HackShastra ticket collected. Reset ticket"
                : "Tear off the HackShastra registration ticket stub"
            }
            className="inline-flex cursor-pointer items-stretch border-0 bg-transparent p-0 text-left"
          >
            <span className="flex flex-col justify-center rounded-l-md border border-r-0 border-[#72554e]/30 bg-[#fffaf1] px-4 py-2.5 shadow-sm">
              <strong className="font-display text-sm font-semibold text-[#361e22]">
                HackShastra
              </strong>
              <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium tracking-wider text-[#a52e2b] uppercase">
                {active ? (
                  <>
                    <Check size={11} strokeWidth={3} /> Collected
                  </>
                ) : (
                  "Admit one"
                )}
              </span>
            </span>
            <span
              className={`flex flex-col items-center justify-center rounded-r-md border border-dashed border-[#a52e2b]/45 bg-[#9e302f] px-3 py-2 font-mono text-[10px] font-semibold text-[#fffaf7] shadow-sm transition-transform duration-300 ${
                active ? "translate-x-2.5 rotate-12 opacity-75" : ""
              }`}
            >
              <span>01</span>
              <span className="mt-1 h-3 w-4 bg-[repeating-linear-gradient(90deg,#fffaf7_0_1px,transparent_1px_3px)] opacity-85" />
            </span>
          </button>
        )}

        {slug === "baithak" && (
          <button
            type="button"
            onClick={toggle}
            aria-label="Toggle demo microphone meter"
            aria-pressed={active}
            className="inline-flex min-h-12 cursor-pointer items-center gap-3 rounded-full border border-[#72554e]/25 bg-[#361e22] px-5 py-2.5 text-xs font-medium text-[#fffaf7] shadow-sm transition-transform active:scale-95"
          >
            <Video size={16} className="text-[#edbd83]" />
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full ${active ? "bg-[#a52e2b]" : "bg-[#fffaf7]/15"}`}
            >
              {active ? <Mic size={14} /> : <MicOff size={14} />}
            </span>
            <span className="flex items-end gap-1" aria-hidden="true">
              {[10, 18, 14, 22, 12].map((h, i) => (
                <i
                  key={i}
                  style={{ height: active ? `${h}px` : "4px" }}
                  className="block w-1 rounded-full bg-[#edbd83] transition-all duration-300"
                />
              ))}
            </span>
          </button>
        )}
      </div>

      <p className="m-0 text-xs leading-relaxed text-[#72554e]">{meta.note}</p>
    </div>
  );
}
