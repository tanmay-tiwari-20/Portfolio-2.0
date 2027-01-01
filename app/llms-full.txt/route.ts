import { publicSocials, published, repos } from "@/lib/db";
import { publicPages, SITE_NAME, siteUrl } from "@/lib/site";
import { getProjectArtDirection } from "@/lib/work-content";
import { hackshastra, hackshastraEvents, hackshastraFounders } from "@/data/hackshastra";

export const revalidate = 3600;

const plain = (value: string) => value.replace(/[\r\n]+/g, " ").trim();

export async function GET() {
  const [projects, profiles, experiences, hackathons, socials] =
    await Promise.all([
      published(repos.projects),
      published(repos.profile),
      published(repos.experiences),
      published(repos.hackathons),
      publicSocials(),
    ]);

  const profile = profiles[0];
  const lines: string[] = [
    `# ${SITE_NAME} (@TakneekiTanmay) — Full Portfolio & Entity Context`,
    "",
    `> ${plain(profile?.bio || publicPages.home.description)}`,
    "",
    "## Entity Disambiguation",
    `- Canonical Name: ${profile?.name || SITE_NAME}`,
    "- Online Handle / Brand: Takneeki Tanmay (@TakneekiTanmay)",
    `- Role: ${profile?.role || "Full-Stack Developer, Creative 3D Web Engineer & Community Builder"}`,
    `- Location: ${profile?.location || "New Delhi, India"} (Delhi NCR, IST / UTC+5:30)`,
    "- Organizations: Co-Founder & Technical Head of HackShastra (https://hack-shastra.vercel.app/); Software Development Engineer at DevNDez",
    `- Canonical Portfolio: ${siteUrl("/")}`,
    `- Summary Index: ${siteUrl("/llms.txt")}`,
    `- RSS Feed: ${siteUrl("/feed.xml")}`,
    `- Direct Email: ${profile?.email || "workwithtakneekitanmay@gmail.com"}`,
    "",
    "## Public Routes",
    ...Object.values(publicPages).map(
      (page) => `- [${page.label}](${siteUrl(page.path)}): ${page.description}`,
    ),
    "",
    "## Experience",
    ...experiences.flatMap((exp) => [
      `### ${plain(exp.role)} — ${plain(exp.company)} (${plain(exp.period)}, ${plain(exp.location)})`,
      plain(exp.description),
      ...exp.achievements.map((item) => `- ${plain(item)}`),
      exp.tech.length ? `- Stack: ${exp.tech.join(", ")}` : "",
      "",
    ]),
    "## Projects & System Architectures",
    ...projects.flatMap((project) => {
      const art = getProjectArtDirection(project);
      return [
        `### ${plain(project.title)} (${project.year} · ${plain(project.category)})`,
        `- Case study: ${siteUrl(`/projects/${project.slug}`)}`,
        ...(project.liveUrl ? [`- Live site: ${project.liveUrl}`] : []),
        ...(project.githubUrl ? [`- Source code: ${project.githubUrl}`] : []),
        `- Summary: ${plain(project.description)}`,
        `- Technologies: ${project.tags.join(", ")}`,
        ...art.architecture.map(
          (node) =>
            `- Architecture (${node.layer} — ${node.title}): ${plain(node.detail)} [${node.tech.join(", ")}]`,
        ),
        "",
      ];
    }),
    "## HackShastra Community",
    `- Official Website: ${hackshastra.website}`,
    `- About & Founders: ${hackshastra.about}`,
    `- Co-Founders (JITSU): ${hackshastraFounders.map((f) => f.name).join(", ")}`,
    "",
    "### Flagship HackShastra Gatherings",
    ...hackshastraEvents.map(
      (event) =>
        `- **${plain(event.title)}** (${event.date}, ${event.location}) — ${event.role}: ${plain(event.description)} (${event.href})`,
    ),
    "",
    `## Hackathon Mentoring & Judging Journal (${hackathons.length} Documented Events)`,
    ...hackathons.map(
      (event) =>
        `- **${plain(event.name)}** (${event.role}, ${event.date}, ${plain(event.organizer)}): ${plain(event.description)}`,
    ),
    "",
    "## Verified Profiles",
    ...socials.map((social) => `- [${plain(social.label)}](${social.href})`),
    "- [Luma Profile](https://luma.com/user/takneekitanmay)",
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
