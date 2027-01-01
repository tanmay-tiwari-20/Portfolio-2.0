import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

const disallowed = ["/secret-admin", "/api/", "/admin", "/admin-dashboard"];

export default function robots(): MetadataRoute.Robots {
  return {
    // Preserve public crawl access for traditional search engines, multimedia
    // bots, and AI search/retrieval crawlers while keeping private routes blocked.
    rules: [
      {
        userAgent: [
          "Googlebot",
          "Googlebot-Image",
          "Googlebot-Video",
          "Bingbot",
          "OAI-SearchBot",
          "PerplexityBot",
          "Claude-SearchBot",
          "Applebot",
        ],
        allow: "/",
        disallow: disallowed,
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: disallowed,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
