import { published, repos } from "@/lib/db";
import { publicPages, SITE_NAME, SITE_URL, siteUrl } from "@/lib/site";
import { hackshastraEvents } from "@/data/hackshastra";

export const revalidate = 3600;

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toRfc2822(dateValue: string) {
  const parsed = Date.parse(dateValue);
  return Number.isFinite(parsed)
    ? new Date(parsed).toUTCString()
    : new Date("2026-10-22T00:00:00Z").toUTCString();
}

export async function GET() {
  const projects = await published(repos.projects);

  const projectItems = projects.map((project) => {
    const link = siteUrl(`/projects/${project.slug}`);
    return `    <item>
      <title>${escapeXml(`${project.title} — ${project.category}`)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(project.description)}</description>
      <category>${escapeXml(project.category)}</category>
      <pubDate>${toRfc2822(project.createdAt)}</pubDate>
    </item>`;
  });

  const eventItems = hackshastraEvents.slice(0, 5).map((event) => {
    const link = siteUrl(`/hackshastra#hs-events`);
    return `    <item>
      <title>${escapeXml(`${event.title} (${event.location})`)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="false">${escapeXml(`${SITE_URL}/hackshastra#${event.id}`)}</guid>
      <description>${escapeXml(`${event.date} · ${event.role} — ${event.description}`)}</description>
      <category>HackShastra Community</category>
    </item>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${SITE_NAME} (Takneeki Tanmay) — Projects & HackShastra Updates`)}</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>${escapeXml(publicPages.home.description)}</description>
    <language>en-in</language>
    <atom:link href="${escapeXml(siteUrl("/feed.xml"))}" rel="self" type="application/rss+xml" />
${[...projectItems, ...eventItems].join("\n")}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
