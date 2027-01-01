"use client";

import Image from "next/image";
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type PanInfo,
} from "framer-motion";
import { ChevronLeft, ChevronRight, Images } from "lucide-react";
import type { AboutPopOutConfig } from "@/lib/validators/schemas";
import { cloudinaryLoader } from "@/lib/cloudinary/urls";

export type EditorialPhotoDeckProps = {
  gallery?: AboutPopOutConfig;
  className?: string;
};

type DeckCard = {
  id: string;
  src: string;
  alt: string;
  isHero: boolean;
};

const BACK_STACK = [
  { x: 16, y: 10, rotate: 3, scale: 0.96, dim: 0.32 },
  { x: -14, y: 18, rotate: -3.2, scale: 0.92, dim: 0.5 },
] as const;

const cardVariants = {
  enter: {
    x: 0,
    y: 10,
    scale: 0.96,
    rotate: 0,
    opacity: 1,
  },
  center: {
    x: 0,
    y: 0,
    scale: 1,
    rotate: 0,
    opacity: 1,
    transition: {
      type: "spring" as const,
      stiffness: 340,
      damping: 30,
      mass: 0.7,
    },
  },
  exit: (dir: number) => ({
    x: dir * 360,
    y: 14,
    rotate: dir * 11,
    scale: 0.94,
    opacity: 0,
    transition: {
      x: { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const },
      rotate: { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const },
      opacity: { duration: 0.16, delay: 0.08, ease: "easeOut" as const },
    },
  }),
};

export default function EditorialPhotoDeck({
  gallery,
  className = "",
}: EditorialPhotoDeckProps) {
  const shouldReduceMotion = useReducedMotion();
  const [[activeIndex, direction], setDeckState] = useState<[number, number]>([
    0, -1,
  ]);
  const [hovered, setHovered] = useState(false);

  const cards = useMemo<DeckCard[]>(() => {
    if (!gallery?.images?.length) return [];
    const centerImg =
      gallery.images.find((image) => image.id === gallery.centerId) ??
      gallery.images[0];
    const rest = gallery.images.filter((image) => image.id !== centerImg.id);
    return [
      {
        id: centerImg.id,
        src: centerImg.url,
        alt: centerImg.alt || "Tanmay Tiwari",
        isHero: true,
      },
      ...rest.map((img) => ({
        id: img.id,
        src: img.url,
        alt: img.alt || "Moments from the work",
        isHero: false,
      })),
    ];
  }, [gallery]);

  const total = cards.length;
  const safeIndex = total > 0 ? ((activeIndex % total) + total) % total : 0;
  const activeCard = cards[safeIndex];

  const paginate = useCallback(
    (dir: -1 | 1) => {
      if (total <= 1) return;
      // Swiping left (dir = -1) advances to next; swiping right (dir = 1) goes to previous
      const delta = dir === -1 ? 1 : -1;
      setDeckState(([prev]) => [(prev + delta + total) % total, dir]);
    },
    [total],
  );

  const next = useCallback(() => paginate(-1), [paginate]);
  const prev = useCallback(() => paginate(1), [paginate]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      next();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      prev();
    }
  };

  if (total === 0 || !activeCard) return null;

  // Render up to 2 solid opaque cards peeking behind the active print
  const backCards = BACK_STACK.slice(0, Math.max(0, total - 1)).map(
    (pose, i) => ({
      card: cards[(safeIndex + i + 1) % total],
      pose,
      depth: i + 1,
    }),
  ).reverse();

  return (
    <div
      className={`relative mx-auto flex w-full max-w-[460px] flex-col items-center select-none ${className}`}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") setHovered(false);
      }}
    >
      {/* Pure radial gradient halo — no blur filter cost */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[120%] w-[120%] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(237,189,131,0.14) 0%, rgba(185,44,43,0.05) 36%, transparent 68%)",
        }}
        aria-hidden="true"
      />

      {/* Interactive 5:4 editorial print deck */}
      <div
        className="relative aspect-[5/4] w-[clamp(280px,34vw,440px)] max-w-full touch-pan-y rounded-[22px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#edbd83] focus-visible:ring-offset-4 focus-visible:ring-offset-[#0c090a]"
        role="region"
        aria-roledescription="carousel"
        aria-label="Portrait and work moments"
        tabIndex={0}
        onKeyDown={handleKeyDown}
      >
        {/* Solid opaque back stack prints (never transparent so images never bleed through) */}
        {backCards.map(({ card, pose, depth }) => {
          const fan = hovered && !shouldReduceMotion ? 1.24 : 1;
          return (
            <motion.div
              key={card.id}
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-[22px] border border-white/12 bg-[#161112] shadow-[0_14px_38px_rgba(0,0,0,0.52)] will-change-transform"
              style={{ zIndex: 3 - depth, transformOrigin: "50% 82%" }}
              initial={false}
              animate={{
                x: pose.x * fan,
                y: pose.y,
                rotate: pose.rotate * (hovered && !shouldReduceMotion ? 1.15 : 1),
                scale: pose.scale,
              }}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 300, damping: 28, mass: 0.7 }
              }
            >
              <DeckImage
                src={card.src}
                alt=""
                isHero={card.isHero}
                preload
              />
              <div
                className="pointer-events-none absolute inset-0 bg-[#0c090a]"
                style={{ opacity: pose.dim }}
                aria-hidden="true"
              />
            </motion.div>
          );
        })}

        {/* Active front print — 100% opaque while dragging left or right */}
        <AnimatePresence initial={false} custom={direction}>
          <FrontPrintCard
            key={activeCard.id}
            card={activeCard}
            canDrag={total > 1 && !shouldReduceMotion}
            shouldReduceMotion={Boolean(shouldReduceMotion)}
            onSwipe={paginate}
          />
        </AnimatePresence>
      </div>

      {/* Editorial caption & touch-friendly deck controls */}
      <div className="mt-7 flex w-[clamp(280px,34vw,440px)] max-w-full items-center justify-between gap-4 border-t border-white/10 pt-3.5">
        <div className="min-w-0">
          <p className="m-0 truncate text-[13px] font-medium tracking-[-0.01em] text-[#fffaf7]/88">
            {activeCard.alt || "Moments from the work"}
          </p>
          {total > 1 && (
            <p className="m-0 mt-0.5 text-[11px] tracking-[0.03em] text-[#fffaf7]/45">
              Swipe left or right · tap to cycle
            </p>
          )}
        </div>

        {total > 1 && (
          <div className="flex shrink-0 items-center gap-2">
            <span
              className="mr-1 text-[11px] font-medium tracking-[0.12em] text-[#edbd83]/85 tabular-nums"
              aria-live="polite"
            >
              {String(safeIndex + 1).padStart(2, "0")} /{" "}
              {String(total).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous photo"
              className="inline-flex size-11 touch-manipulation items-center justify-center rounded-full border border-white/14 bg-white/[0.04] text-[#fffaf7]/80 transition-colors duration-150 hover:border-[#edbd83]/45 hover:bg-[#edbd83]/10 hover:text-[#edbd83] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#edbd83] sm:size-9"
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next photo"
              className="inline-flex size-11 touch-manipulation items-center justify-center rounded-full border border-white/14 bg-white/[0.04] text-[#fffaf7]/80 transition-colors duration-150 hover:border-[#edbd83]/45 hover:bg-[#edbd83]/10 hover:text-[#edbd83] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#edbd83] sm:size-9"
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function FrontPrintCard({
  card,
  canDrag,
  shouldReduceMotion,
  onSwipe,
}: {
  card: DeckCard;
  canDrag: boolean;
  shouldReduceMotion: boolean;
  onSwipe: (dir: -1 | 1) => void;
}) {
  const dragX = useMotionValue(0);
  const dragRotate = useTransform(dragX, [-260, 0, 260], [-10, 0, 10]);
  const draggedRef = useRef(false);

  const handleDragStart = () => {
    draggedRef.current = true;
  };

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    const distanceThreshold = 55;
    const velocityThreshold = 260;

    if (
      info.offset.x < -distanceThreshold ||
      info.velocity.x < -velocityThreshold
    ) {
      onSwipe(-1);
    } else if (
      info.offset.x > distanceThreshold ||
      info.velocity.x > velocityThreshold
    ) {
      onSwipe(1);
    }

    window.setTimeout(() => {
      draggedRef.current = false;
    }, 80);
  };

  return (
    <motion.div
      className="absolute inset-0 z-10 cursor-grab overflow-hidden rounded-[22px] border border-[#edbd83]/32 bg-[#161112] shadow-[0_24px_60px_rgba(0,0,0,0.7)] will-change-transform active:cursor-grabbing"
      style={{
        x: dragX,
        rotate: shouldReduceMotion ? 0 : dragRotate,
        transformOrigin: "50% 82%",
      }}
      variants={shouldReduceMotion ? undefined : cardVariants}
      initial={shouldReduceMotion ? false : "enter"}
      animate={shouldReduceMotion ? { opacity: 1 } : "center"}
      exit={shouldReduceMotion ? { opacity: 0 } : "exit"}
      drag={canDrag ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.85}
      dragDirectionLock
      dragSnapToOrigin
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={() => {
        if (canDrag && !draggedRef.current) onSwipe(-1);
      }}
    >
      <DeckImage src={card.src} alt={card.alt} isHero={card.isHero} preload />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/48 via-black/12 to-transparent"
        aria-hidden="true"
      />
    </motion.div>
  );
}

function DeckImage({
  src,
  alt,
  isHero,
  preload,
}: {
  src: string;
  alt: string;
  isHero: boolean;
  preload: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[linear-gradient(145deg,#201819,#110c0d)] p-4 text-center text-[11px] font-medium text-white/45">
        <Images size={20} className="mb-1.5 text-[#edbd83]/60" />
        <span>Archive</span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      loader={cloudinaryLoader}
      alt={alt}
      fill
      quality={90}
      sizes="(max-width: 760px) 92vw, 720px"
      draggable={false}
      priority={isHero}
      loading={isHero || preload ? "eager" : "lazy"}
      fetchPriority={isHero ? "high" : "auto"}
      decoding="async"
      onError={() => setFailed(true)}
      className={`pointer-events-none h-full w-full select-none object-cover ${
        isHero ? "object-[50%_20%]" : "object-center"
      }`}
    />
  );
}
