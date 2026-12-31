import Link from "next/link";
import { published, publicSettings, publicSocials, repos } from "@/lib/db";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import styles from "@/components/home-hero.module.css";
import HeroPortrait from "@/components/hero-portrait";
import { heroTechnologies } from "@/lib/hero-technologies";
import HeroBadges from "@/components/hero-badges";
import { HeroTitle } from "@/components/hero-title";
import { T } from "@/components/site-language";
import HomeIntro, { HeroScatter } from "@/components/home-intro";
import { MotionLayer } from "@/components/shell";
import HomeProjectShowcase from "@/components/home-project-showcase";
import HomeExperienceJourney from "@/components/home-experience-journey";
import { homeJourney } from "@/lib/home-journey";
import HomeHackShastraStory from "@/components/home-hackshastra-story";
import HomeHackathonsJourney from "@/components/home-hackathons-journey";
import CinematicFooter from "@/components/cinematic-footer";
import footerStyles from "@/components/cinematic-footer.module.css";
import { resolveHackathonMoments } from "@/lib/hackathon-moments";
import { getHackathonIcon, safeHackathonLink } from "@/lib/hackathons-content";
import { resolveHackShastraEvents } from "@/lib/hackshastra-content";
import {
  homeStoryCaption,
  resolveHackShastraImages,
} from "@/lib/hackshastra-images";
import {
  DEFAULT_PORTRAIT,
  homeFooterDefaults,
  homePortrait,
  withProjectImages,
} from "@/lib/page-images";
import { exhibitionItem } from "@/lib/exhibition";
import { pageMetadata, pageGraph } from "@/lib/seo";
import SeoJsonLd from "@/components/seo-json-ld";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return pageMetadata("home", (await publicSettings())?.homeImages?.share);
}

export default async function Home() {
  const [profile, projects, experience, events, hackathons, socials, settings] =
    await Promise.all([
      published(repos.profile),
      published(repos.projects),
      published(repos.experiences),
      published(repos.events),
      published(repos.hackathons),
      publicSocials(),
      publicSettings(),
    ]);

  const person = profile[0];
  const featured = withProjectImages(
    projects.filter((p) => p.featured).slice(0, 4),
    settings?.homeImages,
    "selected",
  );
  const hackathonStoryEvents = hackathons.map((event) => ({
    id: event.id,
    name: event.name,
    role: event.role,
    date: event.date,
    link: safeHackathonLink(event.link),
    icon: getHackathonIcon(event),
  }));
  const fullName = (person?.name || "Tanmay Tiwari").trim() || "Tanmay Tiwari";
  const defaultPortrait = person?.avatar ?? {
    ...DEFAULT_PORTRAIT,
    alt: `Portrait of ${fullName}`,
  };
  const portrait = homePortrait(
    settings?.homeImages?.portrait ?? defaultPortrait,
  );
  const email = person?.email || "workwithtakneekitanmay@gmail.com";
  const footerImages = settings?.homeFooterImages;
  const hackathonMoments = resolveHackathonMoments(
    settings?.homeHackathonMoments ?? settings?.hackathonMoments,
  );
  const hackshastraImages = resolveHackShastraImages({
    ...settings?.hackshastraImages,
    ...settings?.homeHackshastraImages,
  });
  const title =
    person?.heroTitle?.trim() || "With great code comes great possibility.";
  const location = person?.location || "New Delhi, India";

  return (
    <>
      <SeoJsonLd data={pageGraph("home")} />

      <div className={styles.track} data-home-hero>
        <section className={styles.pin} data-hero-scene aria-label={fullName}>
          <div className={styles.intro} data-hero-intro>
            <HeroTitle title={title} />
            <HeroBadges
              role={person?.role || "Creative Developer & Community Builder"}
              location={location}
            />
          </div>
          <div className={styles.followUp} data-hero-next>
            <HeroTitle />
            <div className={styles.links}>
              <Link href="/projects">
                <T>Explore my work</T>{" "}
                <ArrowUpRight size={19} aria-hidden="true" />
              </Link>
              <Link href="/contact">
                <T>Let’s talk</T> <MessageCircle size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <HeroScatter projects={featured} logo={hackshastraImages.logo} />
          <HeroPortrait
            technologies={heroTechnologies()}
            fullName={fullName}
            email={email}
            imageAlt={portrait.alt || `Portrait of ${fullName}`}
            imageSrc={portrait.url}
          />
          <a
            className={styles.cue}
            data-hero-aside
            href="#intro"
            aria-label="Scroll to my introduction"
          />
        </section>
        <HomeIntro projects={featured} logo={hackshastraImages.logo} />
        <canvas className={styles.fog} data-hero-fog aria-hidden="true" />
      </div>

      {/* SELECTED WORK SHOWCASE */}
      <HomeProjectShowcase
        projects={featured.map(exhibitionItem)}
        totalProjectCount={projects.length}
      />

      {/* THE JOURNEY / EXPERIENCE PEEK */}
      <HomeExperienceJourney
        {...homeJourney(experience, events, hackathons, { projects })}
        hackshastraLogo={hackshastraImages.logo}
      />

      <HomeHackShastraStory
        founderName={fullName}
        eventCount={resolveHackShastraEvents(events).length}
        logo={hackshastraImages.logo}
        storyPhotos={hackshastraImages.storyPhotos.map((photo) => ({
          ...photo,
          label: homeStoryCaption(photo),
        }))}
      />

      <div className={footerStyles.handoff}>
        <HomeHackathonsJourney
          events={hackathonStoryEvents}
          email={email}
          moments={hackathonMoments}
        />
        <CinematicFooter
          name={fullName}
          socials={socials}
          year={new Date().getFullYear()}
          images={
            footerImages?.length
              ? footerImages
              : homeFooterDefaults(defaultPortrait, settings?.hackathonMoments)
          }
        />
      </div>
      <MotionLayer />
    </>
  );
}
