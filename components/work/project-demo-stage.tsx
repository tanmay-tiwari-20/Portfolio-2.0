"use client";

import { useEffect, useRef, useState } from "react";
import {
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { formatVideoDuration } from "@/lib/video-duration";

export type DemoChapter = {
  label: string;
  time: number;
};

export function ProjectDemoStage({
  title,
  videoUrl,
  posterUrl,
  captionUrl,
  label = "Watch interactive demo",
  duration,
  chapters = [],
  children,
}: {
  title: string;
  videoUrl?: string;
  posterUrl?: string;
  captionUrl?: string;
  label?: string;
  duration?: number;
  chapters?: DemoChapter[];
  children: React.ReactNode;
}) {
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalTime, setTotalTime] = useState(duration ?? 0);
  const [failed, setFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!playing || !el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting && !el.paused) {
          el.pause();
          setPaused(true);
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [playing]);

  function startPlayback(seekSeconds?: number) {
    setFailed(false);
    setPlaying(true);
    setPaused(false);
    if (seekSeconds !== undefined) {
      requestAnimationFrame(() => {
        const el = videoRef.current;
        if (!el) return;
        const seek = () => {
          el.currentTime = seekSeconds;
          void el.play().catch(() => {});
        };
        if (el.readyState >= 1) seek();
        else el.addEventListener("loadedmetadata", seek, { once: true });
      });
    }
  }

  function jumpTo(seconds: number) {
    if (!playing) {
      startPlayback(seconds);
      return;
    }
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = seconds;
    if (el.paused) {
      void el.play().catch(() => {});
      setPaused(false);
    }
  }

  function togglePlayPause() {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play().catch(() => {});
      setPaused(false);
    } else {
      el.pause();
      setPaused(true);
    }
  }

  function closeDemo() {
    setPlaying(false);
    setPaused(false);
    setProgress(0);
    setCurrentTime(0);
  }

  if (!videoUrl) return <>{children}</>;

  return (
    <div id="demo" ref={containerRef} className="relative min-w-0">
      {playing ? (
        <div
          className="project-screenshot-print relative overflow-hidden"
          onKeyDown={(event) => {
            if (event.key === "Escape") closeDemo();
          }}
        >
          <div className="relative aspect-video max-h-[min(58svh,520px)] w-full overflow-hidden rounded-[10px] border border-[#72554e]/20 bg-[#1a1214]">
            <video
              ref={videoRef}
              src={videoUrl}
              poster={posterUrl}
              autoPlay
              muted={muted}
              playsInline
              loop
              aria-label={`${title}: ${label}`}
              className="h-full w-full object-cover"
              onLoadedMetadata={(event) => {
                const dur = event.currentTarget.duration;
                if (Number.isFinite(dur) && dur > 0) setTotalTime(dur);
              }}
              onTimeUpdate={(event) => {
                const el = event.currentTarget;
                setCurrentTime(el.currentTime);
                if (el.duration > 0) {
                  setProgress((el.currentTime / el.duration) * 100);
                }
              }}
              onError={() => {
                setFailed(true);
                closeDemo();
              }}
            >
              {captionUrl && (
                <track
                  kind="captions"
                  src={captionUrl}
                  srcLang="en"
                  label="English captions"
                />
              )}
            </video>
            <button
              type="button"
              onClick={closeDemo}
              aria-label="Close demo video"
              className="absolute top-3 right-3 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[#361e22]/90 text-[#fffaf7] shadow-sm transition-all hover:bg-[#a52e2b] active:scale-95"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5 px-2 py-1.5 sm:gap-3">
            <button
              type="button"
              onClick={togglePlayPause}
              aria-label={paused ? "Resume demo video" : "Pause demo video"}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[#a52e2b] text-[#fffaf7] transition-all hover:bg-[#7d2220] active:scale-95 sm:h-10 sm:w-10"
            >
              {paused ? (
                <Play size={14} fill="currentColor" aria-hidden="true" />
              ) : (
                <Pause size={14} fill="currentColor" aria-hidden="true" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              step={0.5}
              value={progress}
              aria-label="Seek demo video"
              onChange={(event) => {
                const el = videoRef.current;
                if (!el || !el.duration) return;
                const pct = Number(event.target.value);
                el.currentTime = (pct / 100) * el.duration;
                setProgress(pct);
              }}
              className="h-2 min-w-28 flex-1 cursor-pointer accent-[#a52e2b]"
            />
            <span className="font-mono text-[10px] tracking-wider text-[#72554e] tabular-nums">
              {formatVideoDuration(currentTime)} /{" "}
              {formatVideoDuration(totalTime)}
            </span>
            <button
              type="button"
              onClick={() => {
                setMuted((m) => !m);
                if (videoRef.current) videoRef.current.muted = !muted;
              }}
              aria-label={muted ? "Unmute demo" : "Mute demo"}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#72554e]/25 bg-[#fffaf1] text-[#361e22] transition-all hover:border-[#a52e2b] active:scale-95 sm:h-10 sm:w-10"
            >
              {muted ? (
                <VolumeX size={15} aria-hidden="true" />
              ) : (
                <Volume2 size={15} aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                const el = videoRef.current;
                if (!el) return;
                el.currentTime = 0;
                void el.play().catch(() => {});
                setPaused(false);
              }}
              aria-label="Restart demo"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#72554e]/25 bg-[#fffaf1] text-[#361e22] transition-all hover:border-[#a52e2b] active:scale-95 sm:h-10 sm:w-10"
            >
              <RotateCcw size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                void videoRef.current?.requestFullscreen?.().catch(() => {});
              }}
              aria-label="Fullscreen demo"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#72554e]/25 bg-[#fffaf1] text-[#361e22] transition-all hover:border-[#a52e2b] active:scale-95 sm:h-10 sm:w-10"
            >
              <Maximize2 size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="relative">
          {children}
          <video
            preload="none"
            poster={posterUrl}
            playsInline
            muted
            aria-hidden="true"
            tabIndex={-1}
            className="sr-only"
          >
            <source src={videoUrl} type="video/mp4" />
            {captionUrl && (
              <track
                kind="captions"
                src={captionUrl}
                srcLang="en"
                label="English captions"
              />
            )}
          </video>
          <button
            type="button"
            onClick={() => startPlayback()}
            aria-label={`Play ${title} demo: ${label}`}
            className="absolute bottom-[78px] left-4 z-10 inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full border border-[#fffaf7]/25 bg-[#221316]/88 px-4 py-2 text-xs font-medium text-[#fffaf7] shadow-[0_12px_28px_-10px_#361e22aa] backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-[#a52e2b] active:scale-95 sm:bottom-[86px] sm:left-6"
          >
            <Play size={13} fill="currentColor" aria-hidden="true" />
            <span>{failed ? "Retry demo" : label}</span>
            {duration !== undefined && (
              <time
                dateTime={`PT${duration}S`}
                className="rounded-full bg-[#fffaf7]/15 px-2 py-0.5 font-mono text-[10px]"
              >
                {formatVideoDuration(duration)}
              </time>
            )}
          </button>
        </div>
      )}

      {chapters.length > 0 && (
        <div className="work-scroll-row mt-3 flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <span className="mr-1 shrink-0 font-mono text-[9px] tracking-[0.14em] text-[#72554e] uppercase">
            Demo chapters:
          </span>
          {chapters.map((chapter, index) => {
            const nextChapterTime = chapters[index + 1]?.time ?? Infinity;
            const isCurrent =
              playing &&
              currentTime >= chapter.time &&
              currentTime < nextChapterTime;
            return (
              <button
                key={chapter.label}
                type="button"
                onClick={() => jumpTo(chapter.time)}
                className={`inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-medium transition-all active:scale-95 sm:min-h-8 sm:px-3 sm:py-1 ${
                  isCurrent
                    ? "border-[#a52e2b] bg-[#a52e2b] text-[#fffaf7]"
                    : "border-[#72554e]/25 bg-[#fffaf1] text-[#361e22] hover:border-[#a52e2b] hover:text-[#a52e2b]"
                }`}
              >
                <Play size={10} fill="currentColor" aria-hidden="true" />
                <span>{chapter.label}</span>
                <span
                  className={`font-mono text-[9px] ${
                    isCurrent ? "text-[#f5cf95]" : "text-[#72554e]"
                  }`}
                >
                  {formatVideoDuration(chapter.time)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
