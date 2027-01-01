import videos from "@/data/exhibition-videos.json";

export type DemoChapter = {
  label: string;
  time: number;
};

export type BundledVideoMeta = {
  slug: keyof typeof videos;
  videoPath: string;
  posterPath: string;
  captionPath: string;
  duration: number;
  title: string;
  description: string;
  uploadDate: string;
  chapters: DemoChapter[];
};

const bundledMeta: Record<
  keyof typeof videos,
  Omit<BundledVideoMeta, "slug" | "videoPath" | "posterPath" | "captionPath" | "duration">
> = {
  unoverse: {
    title: "Unoverse — 3D Multiplayer UNO Gameplay & Arenas Demo",
    description:
      "Interactive 3D multiplayer UNO gameplay walkthrough showcasing React Three Fiber tabletop arenas, Socket.IO room codes, customizable house rules, and WebRTC voice chat.",
    uploadDate: "2026-10-22T00:00:00Z",
    chapters: (() => {
      const meta = videos.unoverse;
      const gameplayLength = Math.max(
        0,
        meta.duration - (meta.arenaShowcaseSeconds ?? 5),
      );
      return [
        { label: "3D Gameplay", time: 0 },
        ...meta.arenas.map((arena, index) => ({
          label: arena,
          time: gameplayLength + index,
        })),
      ];
    })(),
  },
  spools: {
    title: "Spools — MERN Stack Social Media Feed & Circles Demo",
    description:
      "Walkthrough of Spools, a full-stack MERN social platform with short posts, interest-based Circles, collaborative Spool series, and real-time Socket.IO chat.",
    uploadDate: "2026-10-22T00:00:00Z",
    chapters: [
      { label: "Feed & short posts", time: 0 },
      { label: "Circles & themes", time: 6 },
      { label: "Real-time chat", time: 12 },
    ],
  },
  "hackshastra-website": {
    title: "HackShastra Website — Community Platform & Motion Tour",
    description:
      "Interactive tour of the HackShastra student builder community platform built with Next.js, TypeScript, GSAP, Framer Motion, Lenis, and MongoDB.",
    uploadDate: "2026-10-22T00:00:00Z",
    chapters: [
      { label: "Hero & community story", time: 0 },
      { label: "Events & hackathons", time: 6 },
      { label: "Chapters & team", time: 12 },
    ],
  },
  baithak: {
    title: "Baithak — Next.js WebRTC Video Meeting Workflow Demo",
    description:
      "Demo of Baithak, a video conferencing and collaboration web app using Next.js, Stream Video React SDK, and Clerk authentication for instant meetings, schedules, and recordings.",
    uploadDate: "2026-10-22T00:00:00Z",
    chapters: [
      { label: "Dashboard & quick join", time: 0 },
      { label: "Live Stream Video call", time: 6 },
      { label: "Schedules & recordings", time: 12 },
    ],
  },
};

export function getBundledVideoMeta(slug: string): BundledVideoMeta | undefined {
  if (!Object.hasOwn(videos, slug)) return undefined;
  const key = slug as keyof typeof videos;
  const recording = videos[key];
  const meta = bundledMeta[key];
  return {
    slug: key,
    videoPath: `/exhibition/${key}.mp4`,
    posterPath: `/exhibition/${key}-poster.webp`,
    captionPath: `/exhibition/${key}.vtt`,
    duration: recording.duration,
    ...meta,
  };
}

export function getDemoChapters(
  slug: string,
  hasBundledVideo: boolean,
): DemoChapter[] {
  if (!hasBundledVideo) return [];
  return getBundledVideoMeta(slug)?.chapters ?? [];
}
