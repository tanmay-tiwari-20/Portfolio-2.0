import type { ImageAsset, Project } from "@/lib/validators/schemas";
import { resolveHackathonMoments } from "@/lib/hackathon-moments";

export const DEFAULT_PORTRAIT: ImageAsset = {
  url: "https://res.cloudinary.com/dunacoujw/image/upload/b_rgb:07090e,f_auto,q_auto,w_1200/v1792423733/hero_ppp8ke.png",
  alt: "Portrait of Tanmay Tiwari",
};

// The layered portrait is a cropped print of the original profile photo.
export function homePortrait(image: ImageAsset) {
  return image.url === DEFAULT_PORTRAIT.url
    ? { ...image, url: "/hero/portrait.webp" }
    : image;
}

export type ImageOverrides = Record<string, ImageAsset>;

export function projectImageKey(placement: string, id: string) {
  const encoded = encodeURIComponent(id).replace(
    /[.!'()*~]/g,
    (character) => `%${character.charCodeAt(0).toString(16)}`,
  );
  return `${placement}-${encoded}`;
}

export function withProjectImages(
  projects: Project[],
  images: ImageOverrides | undefined,
  placement: string,
) {
  return projects.map((project) => {
    const override = images?.[projectImageKey(placement, project.id)];
    return override
      ? {
          ...project,
          cover: {
            ...override,
            fit: override.fit ?? project.cover.fit,
            position: override.position ?? project.cover.position,
          },
        }
      : project;
  });
}

export function aboutPracticeProjects(projects: Project[]) {
  return {
    work:
      projects.find((project) => project.slug === "unoverse") ?? projects[0],
    craft:
      projects.find((project) => project.slug === "hackshastra-website") ??
      projects[1],
  };
}

export function homeFooterDefaults(
  portrait = DEFAULT_PORTRAIT,
  legacyMoments: Parameters<typeof resolveHackathonMoments>[0] = undefined,
) {
  const moments = resolveHackathonMoments(legacyMoments);
  return [
    portrait,
    ...[0, 2, 5].map((index) => {
      const moment = moments[index] ?? moments[0];
      return { url: moment.url, alt: moment.alt };
    }),
  ];
}
