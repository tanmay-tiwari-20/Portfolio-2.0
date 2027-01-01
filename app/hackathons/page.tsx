import { published, publicSettings, repos } from "@/lib/db";
import { resolveHackathonMoments } from "@/lib/hackathon-moments";
import HackathonsExperience from "@/components/hackathons/hackathons-experience";
import { MotionLayer } from "@/components/shell";
import "./hackathons.css";
import "@/components/hackathons/hackathons-journal.css";
import "@/components/hackathons/hackathons-hero.css";
import { pageMetadata, pageGraph } from "@/lib/seo";
import SeoJsonLd from "@/components/seo-json-ld";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return pageMetadata(
    "hackathons",
    (await publicSettings())?.hackathonsImages?.share,
  );
}

export default async function HackathonsPage() {
  const [events, profiles, settings] = await Promise.all([
    published(repos.hackathons),
    published(repos.profile),
    publicSettings(),
  ]);
  const moments = resolveHackathonMoments(
    settings?.hackathonsHeroMoments ?? settings?.hackathonMoments,
  );
  const journal = resolveHackathonMoments(settings?.hackathonMoments);
  return (
    <>
      <SeoJsonLd data={pageGraph("hackathons", { hackathons: events })} />
      <HackathonsExperience
        events={events}
        profile={profiles[0]}
        moments={moments}
        journal={journal}
        mentoringImage={settings?.hackathonsImages?.mentoring}
      />
      <MotionLayer />
    </>
  );
}
