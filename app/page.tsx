import Link from "next/link";
import { published, publicSettings, publicSocials, repos } from "@/lib/db";
import { ArrowUpRight } from "lucide-react";
import HeroPortrait from "@/components/hero-portrait";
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
  const portrait = settings?.homeImages?.portrait ?? defaultPortrait;
  const footerImages = settings?.homeFooterImages;
  const hackathonMoments = resolveHackathonMoments(
    settings?.homeHackathonMoments ?? settings?.hackathonMoments,
  );
  const hackshastraImages = resolveHackShastraImages({
    ...settings?.hackshastraImages,
    ...settings?.homeHackshastraImages,
  });
  const nameParts = fullName.split(/\s+/);
  const firstName = nameParts.shift() || "Tanmay";
  const lastName = nameParts.join(" ");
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

      {/* HERO SECTION */}
      <section className="hero" data-home-hero>
        <div className="hero-grid">
          <div className="hero-copy">
            <p className="hero-kicker">
              <span className="hero-kicker-dot" />
              {person?.role || "SOFTWARE ENGINEER & COMMUNITY BUILDER"}
              <span className="hero-kicker-location">
                {person?.location || "New Delhi, India"}
              </span>
            </p>

            <h1 className="hero-name" aria-label={fullName}>
              <span className="hero-name-line">{firstName}</span>{" "}
              {lastName && (
                <span className="hero-name-line hero-name-accent">
                  {lastName}
                  <span className="hero-name-period">.</span>
                </span>
              )}
            </h1>

            <p className="hero-manifesto">
              {person?.heroTitle || "With great code comes great possibility."}
            </p>

            <p className="hero-lede">
              I’m <strong>{person?.name || "Tanmay Tiwari"}</strong> —{" "}
              {person?.tagline ||
                "crafting high-performance digital experiences where thoughtful design meets fluid engineering."}
            </p>

            <div className="hero-actions">
              <Link href="/projects" className="button button-primary">
                Explore my work <ArrowUpRight size={18} />
              </Link>
              <Link href="/contact" className="button button-secondary">
                Let’s talk <ArrowUpRight size={18} />
              </Link>
            </div>
            <div className="hero-metrics-strip">
              {portfolioMetrics.map((st, i) => (
                <div key={i} className="hero-metric-item">
                  <span className="hero-metric-val">
                    {st.value.toLocaleString()}+
                  </span>
                  <span className="hero-metric-lbl">{st.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* HERO GRAPHIC - DITHER VEIL PORTRAIT */}
          <div
            className="hero-art"
            role="img"
            aria-label={portrait.alt || `Portrait of ${fullName}`}
          >
            <div className="portrait-note" aria-hidden="true">
              <svg viewBox="0 0 130 74" fill="none">
                <path d="M4 5c40 0 81 16 100 42m0 0-18-8m18 8 3-20" />
              </svg>
              <span>
                the person
                <br />
                behind the pixels
              </span>
            </div>
            <div className="portrait-index" aria-hidden="true">
              01 <span>/</span> CREATIVE DEVELOPER
            </div>
            <HeroPortrait
              imageAlt={portrait.alt || `Portrait of ${fullName}`}
              imageSrc={portrait.url}
            />
          </div>
        </div>
        <a className="hero-scroll-cue" href="#selected-work">
          <span className="hero-scroll-line" />
          Scroll to explore
        </a>
      </section>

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
