"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  Armchair,
  Handshake,
  Laptop,
  AlignCenterHorizontal,
  BrainCircuit,
  CodeXml,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { useSiteLanguage, useText } from "./site-language";
import styles from "./home-hero.module.css";

const landmarks = [
  {
    tips: {
      "hi-Latn": "India Gate · Dilli ka gateway, entry sabki!",
      hi: "इंडिया गेट · दिल्ली का गेटवे, एंट्री सबकी!",
      en: "India Gate · The gateway to Delhi. No authentication required!",
      es: "Puerta de la India · La entrada a Delhi, sin autenticación.",
      fr: "Porte de l’Inde · L’entrée de Delhi, sans authentification.",
      de: "India Gate · Das Tor zu Delhi, ganz ohne Anmeldung!",
    },
    sky: "#ffcb47",
    shape:
      "M1 38v-2h6v-5h4v-4h3v4h4v-3h3V16h-2v-3h2V9h4V6h6V4h6v2h6v3h4v4h2v3h-2v12h3v3h4v-5h3v5h4v5h6v2H1Zm27-2h12V25a6 6 0 0 0-12 0Z",
    detail: "M22 14h24M26 10h16M24 19v13m20-13v13",
  },
  {
    tips: {
      "hi-Latn": "Lotus Temple · Kabhi-kabhi dimaag ko bhi idle mode chahiye!",
      hi: "कमल मंदिर · कभी-कभी दिमाग को भी आइडल मोड चाहिए!",
      en: "Lotus Temple · Even my brain needs a peaceful runtime sometimes.",
      es: "Templo del Loto · Hasta mi cerebro necesita un descanso.",
      fr: "Temple du Lotus · Même mon cerveau a besoin d'une pause.",
      de: "Lotustempel · Auch mein Gehirn braucht mal eine Pause.",
    },
    sky: "#9fdde9",
    shape:
      "M3 38v-2h13Q6 29 4 18q8 1 14 6Q14 18 16 9q8 4 11 10Q28 10 34 3q6 7 7 16 3-6 11-10 2 9-2 15 6-5 14-6-2 11-12 18h13v2Z",
    detail:
      "M15 12Q28 23 27 36M53 12Q40 23 41 36M8 20Q21 26 22 36M60 20Q47 26 46 36M26 21l4 14m12-14-4 14",
  },
  {
    tips: {
      "hi-Latn": "Qutub Minar · Centuries purana, par abhi bhi top-tier!",
      hi: "कुतुब मीनार · सदियों पुराना, पर अभी भी टॉप-टियर!",
      en: "Qutub Minar · Built different. Literally, in another century.",
      es: "Qutub Minar · Construido diferente, desde hace siglos.",
      fr: "Qutub Minar · Construit différemment, depuis des siècles.",
      de: "Qutub Minar · Seit Jahrhunderten einfach anders gebaut.",
    },
    sky: "#ffb397",
    shape:
      "M2 38v-3h7V24h13v11h5l2-10h-2v-3h2l1-6h-2v-3h3V9h-1V7h2V2h4v5h2v2h-1v4h3v3h-2l1 6h2v3h-2l2 10h4V20h13v15h8v3ZM13 35h5v-4a2.5 2.5 0 0 0-5 0Zm36 0h5v-7a2.5 2.5 0 0 0-5 0Z",
    detail: "M30 25h8m-7-9h6m-5-6h4m-3 18-1 7",
  },
  {
    tips: {
      "hi-Latn": "Red Fort · OG command centre, jab terminal bhi nahi tha!",
      hi: "लाल किला · ओजी कमांड सेंटर, जब टर्मिनल भी नहीं था!",
      en: "Red Fort · The OG command centre. Since before command lines!",
      es: "Fuerte Rojo · El centro de mando original.",
      fr: "Fort Rouge · Le centre de commande original.",
      de: "Rotes Fort · Das ursprüngliche Kommandozentrum.",
    },
    sky: "#ffbb62",
    shape:
      "M1 38V24h6V13H5l6-6 6 6h-2v9h5V11h-2l6-6 6 6h-2v7h12v-7h-2l6-6 6 6h-2v11h5v-9h-2l6-6 6 6h-2v11h6v14Zm28-2h10V26l-5-4-5 4Z",
    detail: "M7 15h8m5-2h8m12 0h8m5 2h8M4 28h16m28 0h16M24 21v12m20-12v12",
  },
];

const developer = [
  {
    title: "AI Model Watcher",
    text: "Oh great, which AI model just dropped now?",
    icon: BrainCircuit,
  },
  {
    title: "Alignment Perfectionist",
    text: "It's 2px off. I can feel it in my soul. 🧐",
    icon: AlignCenterHorizontal,
  },
  { title: "Local Legend", text: "Works on my machine. Sounds like a you problem. 😅", icon: Laptop },
];
const builder = [
  { title: "Co-founder", text: "Co-founder at HackShastra. Yes, I voluntarily chose more problems.", icon: UsersRound },
  {
    title: "Hackathon Host",
    text: "First hackathon? Don't worry, sleep deprivation is included.",
    icon: Armchair,
  },
  {
    title: "Team Connector",
    text: "I know a guy. Actually, I know several. It's becoming a problem.",
    icon: Handshake,
  },
];

type Tooltip = { id: string; mode: "hover" | "focus" | "tap" } | null;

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
      tip.style.setProperty(
        "--tip-shift",
        `${Math.round(shift * 100) / 100}px`,
      );
    }
  } finally {
    bubble.style.removeProperty("transform");
  }
}

function PlayBadge({
  tooltip,
  setTooltip,
  label,
  tips,
  tipLanguage,
  isLocation = false,
}: {
  label: string;
  tips: { title?: string; text: string; icon?: LucideIcon }[];
  tipLanguage: string;
  isLocation?: boolean;
  tooltip: Tooltip;
  setTooltip: React.Dispatch<React.SetStateAction<Tooltip>>;
}) {
  const [index, setIndex] = useState(0);
  const tipRef = useRef<HTMLSpanElement>(null);
  const bubbleRef = useRef<HTMLSpanElement>(null);
  const t = useText();
  const id = useId();
  const open = tooltip?.id === id ? tooltip.mode : null;
  const setOpen = (mode: NonNullable<Tooltip>["mode"] | null) => {
    setTooltip((current) =>
      mode ? { id, mode } : current?.id === id ? null : current,
    );
  };
  const landmark = isLocation ? landmarks[index] : null;
  const { text, title } = tips[index];
  const tipText = t(text);
  const Icon = open
    ? tips[index].icon
    : tips === developer
      ? CodeXml
      : tips[0].icon;
  const activeTitle = open && title ? t(title) : null;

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
  }, [open, index, tipLanguage, tipText]);

  return (
    <span className={styles.playBadge}>
      <button
        type="button"
        className={styles.badge}
        aria-label={`${activeTitle ? `${activeTitle}. ` : ""}${t(label)}. ${t(landmark ? "Show next landmark" : "Show another tip")}`}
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
          if (open || landmark)
            setIndex((current) => (current + 1) % tips.length);
          setOpen(
            event.detail === 0 ? "focus" : open === "hover" ? "hover" : "tap",
          );
        }}
      >
        {landmark ? (
          <svg
            className={styles.monument}
            key={index}
            viewBox="0 0 68 40"
            aria-hidden="true"
          >
            <circle cx="34" cy="21" r="18" fill={landmark.sky} />
            <path fill="currentColor" fillRule="evenodd" d={landmark.shape} />
            <path
              fill="none"
              d={landmark.detail}
              stroke={landmark.sky}
              strokeWidth="1.5"
            />
          </svg>
        ) : (
          <span className={styles.roleIcon} key={index}>
            {Icon && <Icon aria-hidden="true" strokeWidth={2.5} />}
          </span>
        )}
        <span className={styles.badgeLabel}>
          <span style={{ visibility: activeTitle ? "hidden" : "visible" }}>
            {t(label)}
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
          className={styles.badgeTip}
        >
          <span ref={bubbleRef} key={index} lang={tipLanguage}>
            {tipText}
          </span>
        </span>
      )}
    </span>
  );
}

export default function HeroBadges({
  role,
  location,
}: {
  role: string;
  location: string;
}) {
  const [craft, ...community] = role.split(/\s+&\s+/);
  const language = useSiteLanguage();
  const [tooltip, setTooltip] = useState<Tooltip>(null);
  const shared = { tooltip, setTooltip, tipLanguage: language };
  useEffect(() => {
    if (tooltip?.mode !== "tap") return;
    const timer = window.setTimeout(() => setTooltip(null), 2400);
    return () => window.clearTimeout(timer);
  }, [tooltip]);
  const labels = {
    en: `From ${location}`,
    "hi-Latn": `From ${location}`,
    hi: "नई दिल्ली, भारत से",
    es: "De Nueva Delhi, India",
    fr: "De New Delhi, Inde",
    de: "Aus Neu-Delhi, Indien",
  };
  return (
    <p className={styles.badges} data-hero-caption>
      <PlayBadge {...shared} label={craft} tips={developer} />
      {community.length > 0 && (
        <>
          <span className={styles.ampersand}>&amp;</span>
          <PlayBadge {...shared} label={community.join(" & ")} tips={builder} />
        </>
      )}
      {/delhi/i.test(location) ? (
        <PlayBadge
          {...shared}
          isLocation
          label={labels[language]}
          tips={landmarks.map((item) => ({ text: item.tips[language] }))}
        />
      ) : (
        <span className={styles.badge}>From {location}</span>
      )}
    </p>
  );
}
