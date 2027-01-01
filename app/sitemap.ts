import type { MetadataRoute } from "next";
import { published, repos } from "@/lib/db";
import {
  PAGE_SOCIAL_IMAGE_PATHS,
  PROJECT_SOCIAL_IMAGE_PATHS,
  publicPages,
  siteUrl,
  type PublicPage,
} from "@/lib/site";
import { getBundledVideoMeta } from "@/lib/project-demo-chapters";

export const revalidate = 3600;

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = await published(repos.projects);
  // No manufactured lastmod values: records also change on administrative edits.
  const entries: MetadataRoute.Sitemap = (
    Object.keys(publicPages) as PublicPage[]
  ).map((key) => ({
    url: siteUrl(publicPages[key].path),
    images: [siteUrl(PAGE_SOCIAL_IMAGE_PATHS[key])],
  }));

  const seen = new Set(entries.map((entry) => entry.url));

  for (const project of projects) {
    const url = siteUrl(`/projects/${project.slug}`);
    if (seen.has(url)) continue;
    seen.add(url);

    const previewPath = PROJECT_SOCIAL_IMAGE_PATHS[project.slug];
    const videoMeta = !project.demoUrl
      ? getBundledVideoMeta(project.slug)
      : undefined;

    entries.push({
      url,
      images: [
        ...(previewPath ? [siteUrl(previewPath)] : []),
        ...(videoMeta ? [siteUrl(videoMeta.posterPath)] : []),
      ],
      ...(videoMeta
        ? {
            videos: [
              {
                title: escapeXml(videoMeta.title),
                thumbnail_loc: siteUrl(videoMeta.posterPath),
                description: escapeXml(videoMeta.description),
                content_loc: siteUrl(videoMeta.videoPath),
                duration: videoMeta.duration,
                family_friendly: "yes",
                requires_subscription: "no",
              },
            ],
          }
        : {}),
    });
  }

  return entries;
}
