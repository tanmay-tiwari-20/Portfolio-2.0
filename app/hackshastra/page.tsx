import HackShastraExperience from "@/components/hackshastra/hackshastra-experience";
import { MotionLayer } from "@/components/shell";
import { published, repos } from "@/lib/db";
import { resolveHackShastraEvents } from "@/lib/hackshastra-content";
import { resolveHackShastraImages } from "@/lib/hackshastra-images";
import "./hackshastra.css";
import { pageMetadata, pageGraph } from "@/lib/seo";
import SeoJsonLd from "@/components/seo-json-ld";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata("hackshastra");

export default async function HackShastraPage() {
  const [rawEvents, settings] = await Promise.all([
    published(repos.events),
    repos.settings.getAll(),
  ]);
  const events = resolveHackShastraEvents(rawEvents);
  const images = resolveHackShastraImages(settings[0]?.hackshastraImages);
  return (
    <>
      <SeoJsonLd data={pageGraph("hackshastra")} />
      <HackShastraExperience events={events} images={images} />
      <MotionLayer />
    </>
  );
}
