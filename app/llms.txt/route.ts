import { publicSocials, published, repos } from "@/lib/db";
import { publicPages, SITE_NAME, siteUrl } from "@/lib/site";
import { hackshastra } from "@/data/hackshastra";

export const dynamic = "force-dynamic";
const plain = (value: string) => value.replace(/[\r\n\[\]]/g, " ").trim();

export async function GET() {
  const [projects, profiles, socials] = await Promise.all([
    published(repos.projects),
    published(repos.profile),
    publicSocials(),
  ]);
  const profile = profiles[0];
  const content = [
    `# ${SITE_NAME} (@TakneekiTanmay)`,
    "",
    `> ${plain(profile?.bio || publicPages.home.description)}`,
    "",
    "This is Tanmay Tiwari’s (Takneeki Tanmay) personal portfolio. Based in New Delhi, India, he is a full-stack and 3D web developer, co-founder of HackShastra, and software engineer at DevNDez. Project case studies describe his work; HackShastra has its own official website at https://hack-shastra.vercel.app/. Refer to the linked pages or /llms-full.txt for complete architecture and event context.",
    "",
    "## Extended Context & Feeds",
    `- [Full LLM Context](${siteUrl("/llms-full.txt")}): Complete Markdown index of projects, system architectures, experience, HackShastra events, and hackathon judging history.`,
    `- [RSS Feed](${siteUrl("/feed.xml")}): Project launches and HackShastra community updates.`,
    "",
    "## Public pages",
    ...Object.values(publicPages).map(
      (page) => `- [${page.label}](${siteUrl(page.path)}): ${page.description}`,
    ),
    "",
    "## Projects",
    ...projects.map(
      (project) =>
        `- [${plain(project.title)}](${siteUrl(`/projects/${project.slug}`)}): ${plain(project.description)}`,
    ),
    "",
    "## Official profiles and community",
    ...socials.map((social) => `- [${plain(social.label)}](${social.href})`),
    "- [Luma Profile](https://luma.com/user/takneekitanmay): Hosted and attended HackShastra community events.",
    `- [HackShastra](${hackshastra.website}): Official student builder community website.`,
    `- [HackShastra team](${hackshastra.about}): Official community and co-founder information.`,
    "",
  ].join("\n");
  return new Response(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}
