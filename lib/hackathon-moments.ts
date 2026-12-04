import { hackathonMoments as defaultHackathonMoments } from "@/data/hackathon-moments";
import { isCloudinaryImageUrl } from "@/lib/cloudinary/image-url";
import type { HackathonMomentConfig } from "@/lib/validators/schemas";

export type ResolvedHackathonMoment = {
  id: string;
  src: string;
  url: string;
  width: number;
  height: number;
  alt: string;
  title: string;
  caption: string;
  frameClass: string;
};

const DEFAULT_FRAME_CLASSES = [
  "max-w-[900px] -rotate-1",
  "max-w-[840px] rotate-1",
  "max-w-[730px] rotate-[1.2deg]",
  "max-w-[760px] -rotate-1",
  "max-w-[700px] rotate-[0.8deg]",
  "max-w-[790px] -rotate-[0.7deg]",
];

export function getDefaultHackathonMoments(): HackathonMomentConfig[] {
  return defaultHackathonMoments.map((moment, index) => ({
    id: `hackathon-moment-${index + 1}`,
    url: moment.src,
    alt: moment.alt,
    title: moment.title,
    caption: moment.caption,
    width: moment.width,
    height: moment.height,
  }));
}

export function resolveHackathonMoments(
  configured?: HackathonMomentConfig[] | null,
): ResolvedHackathonMoment[] {
  const source =
    configured && configured.length > 0
      ? configured.filter((item) => isCloudinaryImageUrl(item.url))
      : [];

  const list = source.length > 0 ? source : getDefaultHackathonMoments();

  return list.map((item, index) => ({
    id: item.id,
    src: item.url,
    url: item.url,
    width: item.width || defaultHackathonMoments[index]?.width || 1920,
    height: item.height || defaultHackathonMoments[index]?.height || 1280,
    alt: item.alt || item.title,
    title: item.title,
    caption: item.caption,
    frameClass:
      DEFAULT_FRAME_CLASSES[index % DEFAULT_FRAME_CLASSES.length] ??
      "max-w-[820px]",
  }));
}
