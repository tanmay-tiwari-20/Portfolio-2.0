import type { Metadata } from "next";
import type {
  Hackathon,
  ImageAsset,
  Profile,
  Project,
  SocialLink,
} from "@/lib/validators/schemas";
import { resolveContactLinks } from "@/lib/contact-links";
import { getOptimizedUrl } from "@/lib/cloudinary/urls";
import { getBundledVideoMeta } from "@/lib/project-demo-chapters";
import {
  hackshastra,
  hackshastraEvents,
  hackshastraFounders,
} from "@/data/hackshastra";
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

function normalizeSchemaImageUrl(url: string) {
  if (!url) return url;
  if (url.startsWith("/")) return siteUrl(url);
  if (url.includes("res.cloudinary.com")) {
    return getOptimizedUrl(url, 1200);
  }
  return url;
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
    ? {
        url: imageOverride.url,
        alt: imageOverride.alt || title,
        width: imageOverride.width,
        height: imageOverride.height,
      }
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
      alternateLocale: ["en_US", "en_GB"],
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

export function projectMetadata(
  project: Project,
  image?: ImageAsset,
): Metadata {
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
  const socialLinks = resolveContactLinks(socials)
    .filter((link) => link.platform !== "website")
    .map((link) => link.href);
  const verifiedSameAs = [
    ...new Set([
      ...socialLinks,
      "https://luma.com/user/takneekitanmay",
      hackshastra.about,
    ]),
  ];

  return graph([
    {
      "@type": "Person",
      "@id": personId,
      name: profile?.name || SITE_NAME,
      alternateName: ["Takneeki Tanmay", "takneekitanmay"],
      url: siteUrl(),
      homeLocation: {
        "@type": "Place",
        name: profile?.location || "New Delhi, India",
        address: {
          "@type": "PostalAddress",
          addressLocality: "New Delhi",
          addressRegion: "Delhi",
          addressCountry: "IN",
        },
      },
      knowsAbout: [
        "Full-Stack Web Development",
        "Next.js",
        "TypeScript",
        "React",
        "Three.js",
        "React Three Fiber",
        "WebRTC",
        "Socket.IO",
        "Node.js",
        "MongoDB",
        "Redis",
        "Hackathon Mentoring and Judging",
      ],
      worksFor: { "@id": organizationId },
      affiliation: [
        { "@id": organizationId },
        {
          "@type": "Organization",
          name: "DevNDez",
        },
      ],
      ...(profile
        ? {
            description: profile.bio,
            jobTitle: profile.role,
            ...(profile.avatar
              ? {
                  image: {
                    "@type": "ImageObject",
                    url: normalizeSchemaImageUrl(profile.avatar.url),
                    caption: profile.avatar.alt || `${profile.name} portrait`,
                  },
                }
              : {}),
          }
        : {}),
      sameAs: verifiedSameAs,
    },
    {
      "@type": "WebSite",
      "@id": websiteId,
      name: SITE_NAME,
      alternateName: ["Takneeki Tanmay", "Tanmay Tiwari Portfolio"],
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

const EVENT_DATES: Record<string, { startDate: string; endDate: string }> = {
  "pre-meetup": { startDate: "2025-07-27", endDate: "2025-07-27" },
  "hackshastra-1": { startDate: "2025-09-20", endDate: "2025-09-20" },
  "hi-o": { startDate: "2025-10-30", endDate: "2025-10-30" },
  snowhack: { startDate: "2026-01-31", endDate: "2026-02-01" },
  texpo: { startDate: "2026-02-26", endDate: "2026-02-26" },
  shubhshastra: { startDate: "2026-03-28", endDate: "2026-03-29" },
  "grand-hack": { startDate: "2026-09-26", endDate: "2026-09-27" },
};

export type PageGraphExtras = {
  projects?: Project[];
  hackathons?: Hackathon[];
};

export function pageGraph(key: PublicPage, extras?: PageGraphExtras) {
  const page = publicPages[key];
  const url = siteUrl(page.path);
  const speakable =
    key === "home" || key === "about" || key === "hackshastra"
      ? {
          speakable: {
            "@type": "SpeakableSpecification",
            cssSelector: ["h1", "[data-speakable]"],
          },
        }
      : {};

  const mainEntityRef =
    key === "about"
      ? { mainEntity: { "@id": personId } }
      : key === "projects" && extras?.projects?.length
        ? { mainEntity: { "@id": `${url}#list` } }
        : key === "hackathons" && extras?.hackathons?.length
          ? { mainEntity: { "@id": `${url}#list` } }
          : {};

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
      ...mainEntityRef,
      ...speakable,
      ...(key !== "home"
        ? { breadcrumb: { "@id": `${url}#breadcrumbs` } }
        : {}),
    },
  ];

  if (key !== "home") {
    nodes.push(
      breadcrumbs(
        [
          { name: "Home", path: "/" },
          { name: page.label, path: page.path },
        ],
        url,
      ),
    );
  }

  if (key === "projects" && extras?.projects?.length) {
    nodes.push({
      "@type": "ItemList",
      "@id": `${url}#list`,
      name: "Software and Interactive Web Projects by Tanmay Tiwari",
      numberOfItems: extras.projects.length,
      itemListElement: extras.projects.map((project, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: project.title,
        url: siteUrl(`/projects/${project.slug}`),
      })),
    });
  }

  if (key === "hackathons" && extras?.hackathons?.length) {
    nodes.push({
      "@type": "ItemList",
      "@id": `${url}#list`,
      name: "Hackathons Judged, Mentored, and Organized by Tanmay Tiwari",
      numberOfItems: extras.hackathons.length,
      itemListElement: extras.hackathons.map((event, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: `${event.name} (${event.role})`,
        description: event.description,
      })),
    });
  }

  if (key === "hackshastra") {
    nodes.push({
      "@type": "Organization",
      "@id": organizationId,
      name: "HackShastra",
      url: hackshastra.website,
      logo: hackshastra.logo,
      description:
        "A student builder community in India bringing developers together through hackathons, campus chapters, and community events.",
      sameAs: [
        hackshastra.instagram,
        hackshastra.linkedin,
      ],
      founder: [
        { "@id": personId },
        ...hackshastraFounders
          .filter((founder) => !founder.isTanmay)
          .map((founder) => ({
            "@type": "Person",
            name: founder.name,
          })),
      ],
    });
    for (const event of hackshastraEvents) {
      const dates = EVENT_DATES[event.id];
      nodes.push({
        "@type": "Event",
        "@id": `${url}#event-${event.id}`,
        name: event.title,
        description: event.description,
        url: event.href,
        image: normalizeSchemaImageUrl(event.image),
        ...(dates ? { startDate: dates.startDate, endDate: dates.endDate } : {}),
        eventStatus: "https://schema.org/EventScheduled",
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        organizer: { "@id": organizationId },
        performer: { "@id": organizationId },
        location: {
          "@type": "Place",
          name: event.location,
          address: {
            "@type": "PostalAddress",
            addressLocality: event.location,
            addressCountry: "IN",
          },
        },
      });
    }
  }

  return graph(nodes);
}

function appCategoryForProject(project: Project): {
  type: "VideoGame" | "WebApplication";
  category: string;
} {
  if (project.slug === "unoverse") {
    return { type: "VideoGame", category: "GameApplication" };
  }
  if (project.slug === "spools") {
    return { type: "WebApplication", category: "SocialNetworkingApplication" };
  }
  if (project.slug === "baithak") {
    return { type: "WebApplication", category: "CommunicationApplication" };
  }
  if (project.slug === "resumify") {
    return { type: "WebApplication", category: "BusinessApplication" };
  }
  return { type: "WebApplication", category: "DeveloperApplication" };
}

export function projectGraph(project: Project) {
  const url = siteUrl(`/projects/${project.slug}`);
  const optimizedCover = normalizeSchemaImageUrl(project.cover.url);
  const creativeWork: JsonNode = {
    "@type": project.githubUrl ? "SoftwareSourceCode" : "CreativeWork",
    "@id": `${url}#project`,
    name: project.title,
    description: project.description,
    url,
    image: {
      "@type": "ImageObject",
      url: optimizedCover,
      caption: project.cover.alt || project.title,
      creator: { "@id": personId },
      creditText: SITE_NAME,
      copyrightNotice: `© ${SITE_NAME}`,
      acquireLicensePage: siteUrl("/contact"),
    },
    genre: project.category,
    keywords: project.tags.join(", "),
    creator: { "@id": personId },
    mainEntityOfPage: { "@id": `${url}#webpage` },
    ...(project.githubUrl ? { codeRepository: project.githubUrl } : {}),
    ...(project.liveUrl ? { sameAs: project.liveUrl } : {}),
  };

  const nodes: JsonNode[] = [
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
  ];

  if (project.liveUrl) {
    const { type, category } = appCategoryForProject(project);
    nodes.push({
      "@type": type,
      "@id": `${url}#app`,
      name: project.title,
      description: summarize(project.description),
      url: project.liveUrl,
      applicationCategory: category,
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript and modern web browser",
      ...(type === "VideoGame"
        ? { gamePlatform: "Web Browser", playMode: "MultiPlayer" }
        : {}),
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        availability: "https://schema.org/InStock",
      },
      author: { "@id": personId },
      image: optimizedCover,
    });
  }

  const videoMeta = getBundledVideoMeta(project.slug);
  if (videoMeta && !project.demoUrl) {
    nodes.push({
      "@type": "VideoObject",
      "@id": `${url}#demo-video`,
      name: videoMeta.title,
      description: videoMeta.description,
      thumbnailUrl: [siteUrl(videoMeta.posterPath)],
      contentUrl: siteUrl(videoMeta.videoPath),
      embedUrl: `${url}#demo`,
      uploadDate: videoMeta.uploadDate,
      duration: `PT${videoMeta.duration}S`,
      inLanguage: "en",
      isFamilyFriendly: true,
      creator: { "@id": personId },
      hasPart: videoMeta.chapters.map((chapter, index) => ({
        "@type": "Clip",
        name: chapter.label,
        startOffset: chapter.time,
        endOffset:
          videoMeta.chapters[index + 1]?.time ?? videoMeta.duration,
        url: `${url}#demo`,
      })),
    });
  }

  // Repository updatedAt also changes on administrative edits; omit dates rather
  // than imply a verified release/publication or substantive content update.
  return graph(nodes);
}
