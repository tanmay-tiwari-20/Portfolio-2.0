import HackShastraExperience from "@/components/hackshastra/hackshastra-experience";
import { MotionLayer } from "@/components/shell";
import { published, publicSettings, repos } from "@/lib/db";
import { resolveHackShastraEvents } from "@/lib/hackshastra-content";
import { resolveHackShastraImages } from "@/lib/hackshastra-images";
import "./hackshastra.css";
import { pageMetadata, pageGraph } from "@/lib/seo";
import SeoJsonLd from "@/components/seo-json-ld";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return pageMetadata("hackshastra", (await publicSettings())?.hackshastraImagesBySection?.share);
}

export default async function HackShastraPage() {
  const [rawEvents, settings] = await Promise.all([
    published(repos.events),
    publicSettings(),
  ]);
  const events = resolveHackShastraEvents(rawEvents);
  const defaults = resolveHackShastraImages(settings?.hackshastraImages);
  const images = resolveHackShastraImages({ ...settings?.hackshastraImages, ...settings?.hackshastraPageImages });
  return (
    <>
      <SeoJsonLd data={pageGraph("hackshastra")} />
      <HackShastraExperience events={events} images={images} defaults={defaults} placements={settings?.hackshastraImagesBySection} />
      <MotionLayer />
    </>
  );
}
