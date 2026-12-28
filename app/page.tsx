import Link from "next/link";
import { published, publicSettings, publicSocials, repos } from "@/lib/db";
import { ArrowUpRight } from "lucide-react";
import styles from "@/components/home-hero.module.css";
import HeroPortrait from "@/components/hero-portrait";
import HomeIntro, { HeroScatter } from "@/components/home-intro";
import { MotionLayer } from "@/components/shell";
import Skiper31Text from "@/components/animations/skiper31-text";
import HomeProjectShowcase from "@/components/home-project-showcase";
import HomeProfilePhilosophy from "@/components/home-profile-philosophy";
import HomeExperienceJourney from "@/components/home-experience-journey";
import HomeHackShastraStory from "@/components/home-hackshastra-story";
import HomeHackathonsJourney from "@/components/home-hackathons-journey";
import CinematicFooter from "@/components/cinematic-footer";
import footerStyles from "@/components/cinematic-footer.module.css";
import { resolveHackathonMoments } from "@/lib/hackathon-moments";
import { resolveHackShastraImages } from "@/lib/hackshastra-images";
import {
  DEFAULT_PORTRAIT,
  homePortrait,
  homeFooterDefaults,
  withProjectImages,
} from "@/lib/page-images";
import { getPortfolioMetrics } from "@/lib/profile-metrics";
import { getProjectArtDirection } from "@/lib/work-content";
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
  const portfolioMetrics = person?.stats?.length
    ? person.stats
    : getPortfolioMetrics(projects, experience);
  const featured = withProjectImages(
    projects.filter((p) => p.featured).slice(0, 4),
    settings?.homeImages,
    "selected",
  );
  const hackathonStoryEvents = hackathons
    .filter((event) => event.role === "Judge" || event.role === "Mentor")
    .map(({ id, name, role, link }) => ({ id, name, role, link }));
  const fullName = (person?.name || "Tanmay Tiwari").trim() || "Tanmay Tiwari";
  const defaultPortrait = person?.avatar ?? {
    ...DEFAULT_PORTRAIT,
    alt: `Portrait of ${fullName}`,
  };
  const portrait = homePortrait(
    settings?.homeImages?.portrait ?? defaultPortrait,
  );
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
  const words = title.split(/\s+/);
  const split = Math.ceil(words.length / 2);
  const projectTechnologies = Array.from(
    new Set(
      featured.flatMap((project) =>
        project.tags.map((tag) => tag.trim()).filter(Boolean),
      ),
    ),
  ).slice(0, 12);
  const marqueeTechnologies = projectTechnologies.length
    ? projectTechnologies
    : [
        "Full-stack development",
        "Interactive experiences",
        "Open-source software",
      ];

  return (
    <>
      <SeoJsonLd data={pageGraph("home")} />

      <div className={styles.track} data-home-hero>
        <section className={styles.pin} data-hero-scene aria-label={fullName}>
          <div className={styles.intro} data-hero-intro>
            <h1 className={styles.title}>
              {words.map((word, i) => (
                <span key={i} className={i >= split ? styles.soft : undefined}>
                  {i === split && <br />}
                  <span data-hero-word>{word}</span>{" "}
                </span>
              ))}
            </h1>
            <p data-hero-caption>
              {person?.role || "Creative Developer & Community Builder"}{" "}
              <span>in {person?.location || "New Delhi, India"}</span>
            </p>
          </div>
          <div className={styles.followUp} data-hero-next>
            <h2 className={styles.title}>
              That’s me.
              <br />
              <span className={styles.soft}>Here’s how I work.</span>
            </h2>
            <div className={styles.links}>
              <Link href="/projects">
                Explore my work <ArrowUpRight size={16} />
              </Link>
              <Link href="/contact">
                Let’s talk <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
          <HeroScatter projects={featured} logo={hackshastraImages.logo} />
          <HeroPortrait
            fullName={fullName}
            email={person?.email || "workwithtakneekitanmay@gmail.com"}
            tagline={person?.tagline || "Making the web a little more human."}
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

      {/* TOOLS & TECHNOLOGIES MARQUEE STRIP */}
      <section
        className="marquee-strip"
        aria-label="Tools and technologies used in selected projects"
      >
        <div className="marquee-inner">
          {[...marqueeTechnologies, ...marqueeTechnologies].map((tech, idx) => (
            <div
              className="marquee-item"
              key={idx}
              aria-hidden={idx >= marqueeTechnologies.length ? true : undefined}
            >
              <span>{tech.toUpperCase()}</span>
              <span className="marquee-dot" />
            </div>
          ))}
        </div>
      </section>

      {/* PROFILE & PHILOSOPHY DOSSIER */}
      <HomeProfilePhilosophy
        bio={person?.bio}
        name={person?.name}
        role={person?.role}
        stats={portfolioMetrics}
        eventsCount={events.length}
        hackathonsCount={hackathons.length}
      />

      <Skiper31Text />

      {/* SELECTED WORK SHOWCASE */}
      <HomeProjectShowcase
        projects={featured.map((project) => ({
          ...project,
          tone: getProjectArtDirection(project).tone,
        }))}
        totalProjectCount={projects.length}
      />

      {/* THE JOURNEY / EXPERIENCE PEEK */}
      <HomeExperienceJourney experiences={experience} />

      <HomeHackShastraStory
        founderName={person?.name || "Tanmay Tiwari"}
        logo={hackshastraImages.logo}
        storyPhotos={hackshastraImages.storyPhotos}
      />

      <div className={footerStyles.handoff}>
        <HomeHackathonsJourney
          events={hackathonStoryEvents}
          email={person?.email || "workwithtakneekitanmay@gmail.com"}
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
