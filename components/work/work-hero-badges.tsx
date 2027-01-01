"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  Box,
  Coffee,
  Flame,
  Layers,
  MousePointerClick,
  Radio,
  Rocket,
  Ruler,
  Sparkles,
  Terminal,
  Wand2,
  type LucideIcon,
} from "lucide-react";
import styles from "./desk-hero.module.css";

type Joke = {
  title: string;
  text: string;
  icon: LucideIcon;
};

type BadgeSpec = {
  id: string;
  label: string;
  defaultIcon: LucideIcon;
  jokes: Joke[];
};

type TooltipState = { id: string; mode: "hover" | "focus" | "tap" } | null;

const VIEWPORT_GUTTER = 12;
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

function measureLineWidths(element: HTMLElement): number[] {
  const range = document.createRange();
  range.selectNodeContents(element);
  const lines: { top: number; height: number; left: number; right: number }[] =
    [];
  for (const rect of range.getClientRects()) {
    if (rect.width <= 0 || rect.height <= 0) continue;
    const line = lines.find(
      (existing) =>
        Math.abs(rect.top - existing.top) <
        Math.max(rect.height, existing.height) * 0.5,
    );
    if (line) {
      line.left = Math.min(line.left, rect.left);
      line.right = Math.max(line.right, rect.right);
    } else {
      lines.push({
        top: rect.top,
        height: rect.height,
        left: rect.left,
        right: rect.right,
      });
    }
  }
  return lines.map((line) => line.right - line.left);
}

function fitTooltip(tip: HTMLElement, bubble: HTMLElement) {
  tip.style.removeProperty("--tip-width");
  tip.style.removeProperty("--tip-shift");
  bubble.style.setProperty("transform", "none", "important");
  try {
    const lineWidths = measureLineWidths(bubble);
    if (lineWidths.length > 1) {
      const baselineHeight = bubble.offsetHeight;
      const widestLine = Math.max(...lineWidths);
      const computed = getComputedStyle(bubble);
      const horizontalChrome =
        parseFloat(computed.paddingLeft) +
        parseFloat(computed.paddingRight) +
        parseFloat(computed.borderLeftWidth) +
        parseFloat(computed.borderRightWidth);
      const currentWidth = tip.getBoundingClientRect().width;
      const targetWidth = Math.ceil(widestLine + horizontalChrome) + 1;

      if (targetWidth < currentWidth) {
        let fitted = false;
        for (let extra = 0; extra <= 8; extra += 2) {
          const candidate = targetWidth + extra;
          if (candidate >= currentWidth) break;
          tip.style.setProperty("--tip-width", `${candidate}px`);
          if (bubble.offsetHeight <= baselineHeight + 2) {
            fitted = true;
            break;
          }
        }
        if (!fitted) tip.style.removeProperty("--tip-width");
      }
    }

    const viewportWidth = document.documentElement.clientWidth;
    const rect = tip.getBoundingClientRect();
    let shift = 0;
    if (rect.left < VIEWPORT_GUTTER) {
      shift = VIEWPORT_GUTTER - rect.left;
    } else if (rect.right > viewportWidth - VIEWPORT_GUTTER) {
      shift = viewportWidth - VIEWPORT_GUTTER - rect.right;
    }
    if (shift !== 0) {
      tip.style.setProperty("--tip-shift", `${Math.round(shift * 100) / 100}px`);
    }
  } finally {
    bubble.style.removeProperty("transform");
  }
}

function SarcasticPill({
  spec,
  tooltip,
  setTooltip,
}: {
  spec: BadgeSpec;
  tooltip: TooltipState;
  setTooltip: React.Dispatch<React.SetStateAction<TooltipState>>;
}) {
  const [index, setIndex] = useState(0);
  const tipRef = useRef<HTMLSpanElement>(null);
  const bubbleRef = useRef<HTMLSpanElement>(null);
  const id = useId();

  const open = tooltip?.id === id ? tooltip.mode : null;
  const setOpen = (mode: NonNullable<TooltipState>["mode"] | null) => {
    setTooltip((current) =>
      mode ? { id, mode } : current?.id === id ? null : current,
    );
  };

  const activeJoke = spec.jokes[index];
  const Icon = open ? activeJoke.icon : spec.defaultIcon;
  const activeTitle = open ? activeJoke.title : null;

  useIsomorphicLayoutEffect(() => {
    if (!open) return;
    const tip = tipRef.current;
    const bubble = bubbleRef.current;
    if (!tip || !bubble) return;

    const measure = () => fitTooltip(tip, bubble);
    measure();
    window.addEventListener("resize", measure);
    let active = true;
    document.fonts?.ready.then(() => {
      if (active) measure();
    });
    return () => {
      active = false;
      window.removeEventListener("resize", measure);
    };
  }, [open, index]);

  return (
    <span className={styles.sarcasticWrap}>
      <button
        type="button"
        className={styles.sarcasticPill}
        aria-label={`${activeTitle ? `${activeTitle}. ` : ""}${spec.label}. Click for another note.`}
        aria-describedby={open ? id : undefined}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") setOpen("hover");
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") setOpen(null);
        }}
        onFocus={(event) => {
          if (event.currentTarget.matches(":focus-visible")) setOpen("focus");
        }}
        onBlur={() => setOpen(null)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(null);
        }}
        onClick={(event) => {
          if (open) setIndex((current) => (current + 1) % spec.jokes.length);
          setOpen(
            event.detail === 0 ? "focus" : open === "hover" ? "hover" : "tap",
          );
        }}
      >
        <span className={styles.sarcasticIcon} key={`${index}-${Boolean(open)}`}>
          <Icon size={13} strokeWidth={2.3} aria-hidden="true" />
        </span>
        <span className={styles.sarcasticLabel}>
          <span style={{ visibility: activeTitle ? "hidden" : "visible" }}>
            {spec.label}
          </span>
          {activeTitle && <span key={index}>{activeTitle}</span>}
        </span>
      </button>

      {open && (
        <span
          ref={tipRef}
          id={id}
          role="tooltip"
          aria-live="polite"
          className={styles.sarcasticTip}
        >
          <span ref={bubbleRef} key={index}>
            {activeJoke.text}
          </span>
        </span>
      )}
    </span>
  );
}

export default function WorkHeroBadges({
  projectCount,
}: {
  projectCount: number;
}) {
  const [tooltip, setTooltip] = useState<TooltipState>(null);

  useEffect(() => {
    if (tooltip?.mode !== "tap") return;
    const timer = window.setTimeout(() => setTooltip(null), 2800);
    return () => window.clearTimeout(timer);
  }, [tooltip]);

  const unshipped = Math.max(14, 47 - projectCount);

  const specs: BadgeSpec[] = [
    {
      id: "shipped",
      label: `${String(projectCount).padStart(2, "0")} Shipped`,
      defaultIcon: Rocket,
      jokes: [
        {
          title: "Repo Survivor",
          text: `Started 47 repos. Shipped ${projectCount}. We don’t talk about the other ${unshipped}.`,
          icon: Flame,
        },
        {
          title: "Friday Deployer",
          text: "Yes, I pushed to production on a Friday. No, I didn’t blink.",
          icon: Rocket,
        },
        {
          title: "2 AM QA Team",
          text: "Battle-tested at 2 AM with 3 tabs of docs and pure optimism.",
          icon: Coffee,
        },
      ],
    },
    {
      id: "desk",
      label: "Interactive Desk",
      defaultIcon: MousePointerClick,
      jokes: [
        {
          title: "Physics Flex",
          text: "Spent 6 hours on card physics so you can toss one across the screen and smile.",
          icon: Sparkles,
        },
        {
          title: "Intentional Tilt",
          text: "These cards are tilted on purpose. Everything else is aligned to 1px.",
          icon: Ruler,
        },
        {
          title: "Zero Templates",
          text: "No Webflow templates were harmed in the making of this desk.",
          icon: Wand2,
        },
      ],
    },
    {
      id: "stack",
      label: "Full-Stack · 3D · Live",
      defaultIcon: Layers,
      jokes: [
        {
          title: "WebGL Addict",
          text: "Should this component be a 3D canvas? Probably not. Did it anyway.",
          icon: Box,
        },
        {
          title: "Real-Time Goblin",
          text: "If it doesn’t have WebSockets or live state, is it even alive?",
          icon: Radio,
        },
        {
          title: "Git Blame Target",
          text: "git commit -m 'final_final_v3_actually_works_this_time'",
          icon: Terminal,
        },
      ],
    },
  ];

  return (
    <div
      data-work-reveal="hero"
      className={styles.sarcasticRow}
      aria-label="Playful studio notes — hover or tap to cycle"
    >
      {specs.map((spec) => (
        <SarcasticPill
          key={spec.id}
          spec={spec}
          tooltip={tooltip}
          setTooltip={setTooltip}
        />
      ))}
    </div>
  );
}
