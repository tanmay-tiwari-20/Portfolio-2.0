import type { Project } from "./validators/schemas";
import { getProjectArtDirection, getProjectLinks } from "./work-content";
import videos from "../data/exhibition-videos.json";

// Only replace the original seed images. New covers and page overrides win.
const captures = new Map([
  ["unoverse", { original: "164101_a10cyf.png", label: "Gameplay & arenas" }],
  ["spools", { original: "164656_z1ayaa.png", label: "Feed & themes" }],
  [
    "hackshastra-website",
    { original: "170240_abl8ly.png", label: "Community tour" },
  ],
  ["baithak", { original: "165242_l44bll.png", label: "Meeting workflow" }],
]);

const highlights = new Map([
  ["unoverse", ["Three.js", "Socket.IO", "Next.js", "Redis"]],
  ["spools", ["React", "MongoDB", "Express", "Socket.IO"]],
  ["hackshastra-website", ["Next.js", "GSAP", "Tailwind CSS", "MongoDB"]],
  ["baithak", ["Next.js", "WebRTC", "Clerk", "TypeScript"]],
]);

export function exhibitionItem(project: Project) {
  const { shortTitle, summary, tone, stack } = getProjectArtDirection(project);
  const { slug, cover, year, tags, id } = project;
  const capture = captures.get(slug);
  const local = `/exhibition/${slug}`;
  const recording = videos[slug as keyof typeof videos];
  return {
    id,
    slug,
    year,
    tone,
    title: shortTitle,
    summary,
    tags: [
      ...new Set([
        ...(highlights.get(slug) ?? []).filter((tag) => tags.includes(tag)),
        ...tags,
      ]),
    ],
    stack,
    links: getProjectLinks(project),
    cover:
      capture && cover.url.endsWith(capture.original)
        ? {
            url: `${local}-poster.webp`,
            alt:
              slug === "spools"
                ? "Spools — white spool and wordmark on a dark thread pattern"
                : `${shortTitle} — ${capture.label}`,
          }
        : cover,
    video: project.demoUrl || (capture ? `${local}.mp4` : undefined),
    duration: !project.demoUrl && capture ? recording?.duration : undefined,
    label: project.demoUrl ? "Watch demo" : capture?.label,
  };
}
