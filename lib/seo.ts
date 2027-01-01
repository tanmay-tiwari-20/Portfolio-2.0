import type { Metadata } from "next";
import type { ImageAsset, Profile, Project, SocialLink } from "@/lib/validators/schemas";
import { resolveContactLinks } from "@/lib/contact-links";
import {
  PAGE_SOCIAL_IMAGE_PATHS,
  PROJECT_SOCIAL_IMAGE_PATHS,
  publicPages,
  SITE_NAME,
  SITE_URL,
  siteUrl,
  type PublicPage,
} from "@/lib/site";

const personId = `${SITE_URL}/#person`;
const websiteId = `${SITE_URL}/#website`;
const organizationId = "https://hack-shastra.vercel.app/#organization";

export function summarize(text: string, limit = 165) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  const excerpt = clean.slice(0, limit - 1);
  return `${excerpt.slice(0, excerpt.lastIndexOf(" "))}…`;
}

const PAGE_SOCIAL_ALTS: Record<PublicPage, string> = {
  home: `${SITE_NAME}’s portfolio homepage`,
  about: `About ${SITE_NAME} — developer and HackShastra co-founder`,
  projects: `Software and interactive web projects by ${SITE_NAME}`,
  hackathons: `Hackathon mentoring and judging journal by ${SITE_NAME}`,
  hackshastra: `HackShastra student builder community co-founded by ${SITE_NAME}`,
  contact: `Contact ${SITE_NAME}`,
};

function socialImage(key: string) {
  const isPublicPage = Object.hasOwn(PAGE_SOCIAL_IMAGE_PATHS, key);
  const pageKey = key as PublicPage;
  const projectSlug = key.startsWith("project-")
    ? key.slice("project-".length)
    : "";
  const hasProjectPreview =
    Boolean(projectSlug) &&
    Object.hasOwn(PROJECT_SOCIAL_IMAGE_PATHS, projectSlug);

  return {
    url: siteUrl(
      isPublicPage
        ? PAGE_SOCIAL_IMAGE_PATHS[pageKey]
        : hasProjectPreview
          ? PROJECT_SOCIAL_IMAGE_PATHS[projectSlug]
          : `/social/${encodeURIComponent(key)}`,
    ),
    width: 1200,
    height: 630,
    alt: isPublicPage
      ? PAGE_SOCIAL_ALTS[pageKey]
      : `${SITE_NAME} — ${key.replace(/-/g, " ")}`,
  };
}

function metadata(
  title: string,
  description: string,
  path: string,
  imageKey: string,
  imageOverride?: ImageAsset,
): Metadata {
  const image = imageOverride
    ? { url: imageOverride.url, alt: imageOverride.alt || title, width: imageOverride.width, height: imageOverride.height }
    : socialImage(imageKey);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: siteUrl(path) },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    openGraph: {
      title,
      description,
      url: siteUrl(path),
      type: "website",
      siteName: SITE_NAME,
      locale: "en_IN",
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export function pageMetadata(key: PublicPage, image?: ImageAsset): Metadata {
  const page = publicPages[key];
  return metadata(page.title, page.description, page.path, key, image);
}

export function projectMetadata(project: Project, image?: ImageAsset): Metadata {
  return metadata(
    `${project.title} | ${SITE_NAME}`,
    summarize(project.description),
    `/projects/${project.slug}`,
    `project-${project.slug}`,
    image,
  );
}

type JsonNode = Record<string, unknown>;
const graph = (nodes: JsonNode[]) => ({
  "@context": "https://schema.org",
  "@graph": nodes,
});

export function globalGraph(
  profile: Profile | undefined,
  socials: SocialLink[],
) {
  return graph([
    {
      "@type": "Person",
      "@id": personId,
      name: profile?.name || SITE_NAME,
      url: siteUrl(),
      ...(profile
        ? {
            description: profile.bio,
            jobTitle: profile.role,
            ...(profile.avatar ? { image: profile.avatar.url } : {}),
          }
        : {}),
      sameAs: resolveContactLinks(socials)
        .filter((link) => link.platform !== "website")
        .map((link) => link.href),
    },
    {
      "@type": "WebSite",
      "@id": websiteId,
      name: SITE_NAME,
      url: siteUrl(),
      inLanguage: "en",
      description: publicPages.home.description,
      publisher: { "@id": personId },
    },
  ]);
}

function breadcrumbs(
  items: { name: string; path: string }[],
  url: string,
): JsonNode {
  return {
    "@type": "BreadcrumbList",
    "@id": `${url}#breadcrumbs`,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: siteUrl(item.path),
    })),
  };
}

export function pageGraph(key: PublicPage) {
  const page = publicPages[key];
  const url = siteUrl(page.path);
  const nodes: JsonNode[] = [
    {
      "@type":
        key === "about"
          ? "ProfilePage"
          : key === "contact"
            ? "ContactPage"
            : key === "projects" || key === "hackathons"
              ? "CollectionPage"
              : "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: page.title,
      description: page.description,
      inLanguage: "en",
      isPartOf: { "@id": websiteId },
      about: { "@id": key === "hackshastra" ? organizationId : personId },
      ...(key === "about" ? { mainEntity: { "@id": personId } } : {}),
      ...(key !== "home"
        ? { breadcrumb: { "@id": `${url}#breadcrumbs` } }
        : {}),
    },
  ];
  if (key !== "home")
    nodes.push(
      breadcrumbs(
        [
          { name: "Home", path: "/" },
          { name: page.label, path: page.path },
        ],
        url,
      ),
    );
  if (key === "hackshastra")
    nodes.push({
      "@type": "Organization",
      "@id": organizationId,
      name: "HackShastra",
      url: "https://hack-shastra.vercel.app/",
      description:
        "A student builder community bringing people together through hackathons, campus chapters and community events.",
      founder: { "@id": personId },
    });
  return graph(nodes);
}

export function projectGraph(project: Project) {
  const url = siteUrl(`/projects/${project.slug}`);
  const creativeWork: JsonNode = {
    "@type": project.githubUrl ? "SoftwareSourceCode" : "CreativeWork",
    "@id": `${url}#project`,
    name: project.title,
    description: project.description,
    url,
    image: project.cover.url,
    genre: project.category,
    keywords: project.tags.join(", "),
    creator: { "@id": personId },
    mainEntityOfPage: { "@id": `${url}#webpage` },
    ...(project.githubUrl ? { codeRepository: project.githubUrl } : {}),
    ...(project.liveUrl ? { sameAs: project.liveUrl } : {}),
  };
  // Repository updatedAt also changes on administrative edits; omit dates rather
  // than imply a verified release/publication or substantive content update.
  return graph([
    {
      "@type": "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: `${project.title} | ${SITE_NAME}`,
      description: summarize(project.description),
      inLanguage: "en",
      isPartOf: { "@id": websiteId },
      mainEntity: { "@id": `${url}#project` },
      breadcrumb: { "@id": `${url}#breadcrumbs` },
    },
    creativeWork,
    breadcrumbs(
      [
        { name: "Home", path: "/" },
        { name: "Projects", path: "/projects" },
        { name: project.title, path: `/projects/${project.slug}` },
      ],
      url,
    ),
  ]);
}
