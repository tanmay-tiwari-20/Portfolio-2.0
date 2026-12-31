import { hackshastra, hackshastraFounders } from "@/data/hackshastra";
import { isCloudinaryImageUrl } from "@/lib/cloudinary/image-url";
import type {
  HackShastraBoardMoment,
  HackShastraFounderImage,
  HackShastraImagesConfig,
  HackShastraStoryPhoto,
} from "@/lib/validators/schemas";

export type ResolvedHackShastraImages = {
  logo: string;
  storyPhotos: HackShastraStoryPhoto[];
  boardMoments: HackShastraBoardMoment[];
  founders: HackShastraFounderImage[];
};

// The editor retains the slide ID and badge when an image is replaced.
// Keep event captions tied to the original assets and out of editable defaults.
const homeCaptions = new Map([
  [hackshastra.arena, "SnowHackIPEC · Ghaziabad"],
  [hackshastra.celebration, "HackShastra 1.0 · Gurugram"],
]);
const eventCaptions = new Set(homeCaptions.values());
const defaultBadges = new Set([
  "BUILT TOGETHER",
  "MILESTONES, TOGETHER",
  "COMMUNITY",
]);

export function homeStoryCaption(photo: HackShastraStoryPhoto) {
  const label = photo.label?.trim();
  const caption = homeCaptions.get(photo.url);
  if (!label || eventCaptions.has(label))
    return caption ?? "HackShastra community";
  return defaultBadges.has(label) ? (caption ?? label) : label;
}

export function getDefaultHackShastraImages(): ResolvedHackShastraImages {
  return {
    logo: hackshastra.logo,
    storyPhotos: [
      {
        id: "hs-story-1",
        url: hackshastra.arena,
        alt: "HackShastra builders gathered together at a community event",
        label: "BUILT TOGETHER",
        title: "Strangers to teammates.",
      },
      {
        id: "hs-story-2",
        url: hackshastra.celebration,
        alt: "HackShastra builders celebrating a milestone together on stage",
        label: "MILESTONES, TOGETHER",
        title: "Small starts. Big moments.",
      },
    ],
    boardMoments: hackshastra.moments.map((moment, index) => ({
      id: `hs-board-${index + 1}`,
      url: moment.src,
      alt: moment.alt,
    })),
    founders: hackshastraFounders.map((founder, index) => ({
      id: `hs-founder-${index + 1}`,
      name: founder.name,
      firstName: founder.firstName,
      lastName: founder.lastName,
      initial: founder.initial,
      url: founder.image,
      isTanmay: founder.isTanmay,
    })),
  };
}

export function resolveHackShastraImages(
  configured?: HackShastraImagesConfig | null,
): ResolvedHackShastraImages {
  const defaults = getDefaultHackShastraImages();
  const logo =
    configured?.logo && isCloudinaryImageUrl(configured.logo)
      ? configured.logo
      : defaults.logo;

  const storyPhotos =
    configured?.storyPhotos?.filter((item) => isCloudinaryImageUrl(item.url)) ??
    [];
  const boardMoments =
    configured?.boardMoments?.filter((item) => isCloudinaryImageUrl(item.url)) ??
    [];
  const founders =
    configured?.founders?.filter((item) => isCloudinaryImageUrl(item.url)) ??
    [];

  return {
    logo,
    storyPhotos: storyPhotos.length > 0 ? storyPhotos : defaults.storyPhotos,
    boardMoments: boardMoments.length > 0 ? boardMoments : defaults.boardMoments,
    founders: founders.length > 0 ? founders : defaults.founders,
  };
}
