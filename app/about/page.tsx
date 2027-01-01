import { T } from "@/components/site-language";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { published, publicSettings, publicSocials, repos } from "@/lib/db";
import { homeJourney } from "@/lib/home-journey";
import { aboutPracticeProjects } from "@/lib/page-images";
import {
  resolveAboutMoments,
  resolveAboutPopOut,
  resolveAboutPracticeImage,
} from "@/lib/about-gallery";
import { resolveAboutPageContent } from "@/lib/about-page-content";
import { BUILDERS_MENTORED_COUNT } from "@/lib/profile-metrics";
import EditorialPhotoDeck from "@/components/about/editorial-photo-deck";
import AboutDetails from "@/components/about/about-details";
import AboutMotion from "@/components/about/about-motion";
import SignatureReveal from "@/components/about/signature-reveal";
import { MotionLayer } from "@/components/shell";
import styles from "./about-hero.module.css";
import { pageMetadata, pageGraph } from "@/lib/seo";
import SeoJsonLd from "@/components/seo-json-ld";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return pageMetadata("about", (await publicSettings())?.aboutImages?.share);
}

export default async function AboutPage() {
  const [profiles, settings, experiences, hackathons, projects, events, socials] =
    await Promise.all([
      published(repos.profile),
      publicSettings(),
      published(repos.experiences),
      published(repos.hackathons),
      published(repos.projects),
      published(repos.events),
      publicSocials(),
    ]);

  const profile = profiles[0];
  const aboutContent = resolveAboutPageContent(settings?.aboutPage);
  const location = profile?.location || "New Delhi, India";
  const gallery = resolveAboutPopOut(settings?.aboutPopOut, profile?.avatar);
  const moments = resolveAboutMoments(settings?.aboutMoments);
  const practiceImage = resolveAboutPracticeImage(settings?.aboutPracticeImage);
  const practiceImage2 = resolveAboutPracticeImage(
    settings?.aboutPracticeImage2,
  );
  const featuredHackathons = hackathons.slice(0, 4);
  const builderCount = BUILDERS_MENTORED_COUNT;
  const { work: workProject, craft: craftProject } = aboutPracticeProjects(projects);
  const texture = settings?.aboutImages?.paperTexture;

  return (
    <div className="about-page relative isolate overflow-hidden bg-[#090708] text-[#fffaf7]">
      <SeoJsonLd data={pageGraph("about")} />
      <section className="hero about-hero" aria-labelledby="about-title">
        <div
          className={styles.texture}
          style={texture ? { backgroundImage: `url(${JSON.stringify(texture.url)})` } : undefined}
          aria-hidden="true"
        />
        <div className="hero-grid about-hero-grid">
          <div className="about-hero-copy min-w-0">
            <h1 id="about-title" className={styles.title} data-about-intro>
              <span className="block">
                <T>From 3D games</T>
              </span>{" "}
              <em className={styles.titleAccent}>
                <T>to hackathon halls.</T>
              </em>
            </h1>

            <div className={styles.bio} data-about-intro data-speakable="">
              <p className="m-0">
                <T>I’m Tanmay Tiwari, a</T>{" "}
                <span className={styles.emphasis}>
                  <T>full-stack developer</T>
                </span>{" "}
                <T>and</T>{" "}
                <span className="whitespace-nowrap">
                  <T>co-founder of</T>{" "}
                  <a
                    href="https://hack-shastra.vercel.app/"
                    target="_blank"
                    rel="noreferrer"
                    className={styles.company}
                  >
                    HackShastra
                  </a>
                  .
                </span>
              </p>
              <p className={styles.summary}>
                <T>
                  I build web products, organise hackathons, and mentor students
                  turning ideas into
                </T>{" "}
                <span className={styles.emphasis}>
                  <T>working projects</T>
                </span>
                .
              </p>
            </div>

            <div className={styles.signoffBlock} data-about-intro>
              <div className={styles.signatureStage}>
                <SignatureReveal
                  allowReplay={true}
                  className={styles.signatureWidth}
                />
              </div>
              <div className={styles.signoffCaption} aria-hidden="true">
                <span>Tanmay Tiwari</span>
                <span className={styles.signoffDot}>·</span>
                <span>Co-founder, HackShastra</span>
              </div>
            </div>

            <div className={styles.actions} data-about-intro>
              <Link className={`group ${styles.primaryAction}`} href="#the-person">
                <T>Read the story</T>
                <ArrowRight
                  size={14}
                  className="text-[#edbd83] transition-transform duration-200 motion-safe:group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
              <Link
                className={`group ${styles.secondaryAction}`}
                href="/hackshastra"
              >
                <T>Explore HackShastra</T>
                <ArrowUpRight
                  size={14}
                  className="transition-transform duration-200 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          <div className="hero-art about-hero-art" data-about-visual>
            <EditorialPhotoDeck gallery={gallery} />
          </div>
        </div>
      </section>

      <AboutDetails
        content={aboutContent}
        builders={builderCount}
        location={location}
        email={profile?.email}
        socials={socials}
        moments={moments}
        experiences={experiences}
        eventExperience={homeJourney([], events, hackathons).destinations}
        hackathons={featuredHackathons}
        practiceImage={practiceImage}
        practiceImage2={practiceImage2}
        workImage={
          workProject
            ? {
                src: workProject.cover.url,
                alt: workProject.cover.alt || workProject.title,
                title: workProject.title,
                fit: workProject.cover.fit ?? "contain",
              }
            : undefined
        }
        craftImage={
          craftProject
            ? {
                src: craftProject.cover.url,
                alt: craftProject.cover.alt || craftProject.title,
                title: craftProject.title,
                fit: craftProject.cover.fit ?? "contain",
              }
            : undefined
        }
      />
      <AboutMotion />
      <MotionLayer />
    </div>
  );
}
