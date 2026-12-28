"use client";

import { useEffect, useId, useState } from "react";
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
      "hi-Latn": "India Gate · Chal, ice cream khaate hain!",
      hi: "इंडिया गेट · चल, आइसक्रीम खाते हैं!",
      en: "India Gate · Fancy an ice cream?",
      es: "Puerta de la India · ¿Un helado?",
      fr: "Porte de l’Inde · Une petite glace ?",
      de: "India Gate · Lust auf ein Eis?",
    },
    sky: "#ffcb47",
    shape:
      "M1 38v-2h6v-5h4v-4h3v4h4v-3h3V16h-2v-3h2V9h4V6h6V4h6v2h6v3h4v4h2v3h-2v12h3v3h4v-5h3v5h4v5h6v2H1Zm27-2h12V25a6 6 0 0 0-12 0Z",
    detail: "M22 14h24M26 10h16M24 19v13m20-13v13",
  },
  {
    tips: {
      "hi-Latn": "Lotus Temple · Bhai, thoda shaant!",
      hi: "कमल मंदिर · भाई, थोड़ा शांत!",
      en: "Lotus Temple · Shh, keep it down, mate!",
      es: "Templo del Loto · ¡Chist, bajito!",
      fr: "Temple du Lotus · Chut, tout doux !",
      de: "Lotustempel · Psst, etwas leiser!",
    },
    sky: "#9fdde9",
    shape:
      "M3 38v-2h13Q6 29 4 18q8 1 14 6Q14 18 16 9q8 4 11 10Q28 10 34 3q6 7 7 16 3-6 11-10 2 9-2 15 6-5 14-6-2 11-12 18h13v2Z",
    detail:
      "M15 12Q28 23 27 36M53 12Q40 23 41 36M8 20Q21 26 22 36M60 20Q47 26 46 36M26 21l4 14m12-14-4 14",
  },
  {
    tips: {
      "hi-Latn": "Qutub Minar · Kya height hai, yaar!",
      hi: "कुतुब मीनार · क्या हाइट है, यार!",
      en: "Qutub Minar · That’s tall, mate!",
      es: "Qutub Minar · ¡Qué altura!",
      fr: "Qutub Minar · Quelle hauteur !",
      de: "Qutub Minar · Ganz schön hoch!",
    },
    sky: "#ffb397",
    shape:
      "M2 38v-3h7V24h13v11h5l2-10h-2v-3h2l1-6h-2v-3h3V9h-1V7h2V2h4v5h2v2h-1v4h3v3h-2l1 6h2v3h-2l2 10h4V20h13v15h8v3ZM13 35h5v-4a2.5 2.5 0 0 0-5 0Zm36 0h5v-7a2.5 2.5 0 0 0-5 0Z",
    detail: "M30 25h8m-7-9h6m-5-6h4m-3 18-1 7",
  },
  {
    tips: {
      "hi-Latn": "Red Fort · Chal, paranthe maarte hain!",
      hi: "लाल किला · चल, परांठे मारते हैं!",
      en: "Red Fort · Let’s grab some parathas!",
      es: "Fuerte Rojo · ¡Vamos por parathas!",
      fr: "Fort Rouge · On va manger des parathas ?",
      de: "Rotes Fort · Auf zu den Parathas!",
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
    text: "Looks perfectly aligned… if I tilt my head.",
    icon: AlignCenterHorizontal,
  },
  { title: "Local Legend", text: "Works on my machine 😅", icon: Laptop },
];
const builder = [
  { title: "Co-founder", text: "Co-founder at HackShastra", icon: UsersRound },
  {
    title: "Hackathon Host",
    text: "First hackathon? Pull up a chair!",
    icon: Armchair,
  },
  {
    title: "Team Connector",
    text: "I know someone you should meet.",
    icon: Handshake,
  },
];

type Tooltip = { id: string; mode: "hover" | "focus" | "tap" } | null;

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
  const Icon = open
    ? tips[index].icon
    : tips === developer
      ? CodeXml
      : tips[0].icon;
  const activeTitle = open && title ? t(title) : null;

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
          id={id}
          role="tooltip"
          aria-live="polite"
          className={styles.badgeTip}
        >
          <span key={index} lang={tipLanguage}>
            {t(text)}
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
