import { T } from "@/components/site-language";
import Image from "next/image";
import Link from "next/link";
import { getOptimizedUrl } from "@/lib/cloudinary/urls";
import type { Project } from "@/lib/validators/schemas";
import styles from "./home-intro.module.css";

type IntroProps = {
  logo: string;
  projects: Project[];
};

function Mark({ logo }: { logo?: string }) {
  return (
    <Image
      className={logo ? styles.hackshastra : styles.devndez}
      src={logo || "/hero/devndez.webp"}
      alt=""
      width={108}
      height={108}
      unoptimized
    />
  );
}

export function HeroScatter({ logo, projects }: IntroProps) {
  return (
    <div className={styles.scatter}>
      {projects.map(({ id, slug, title, cover }) => (
        <Link
          key={id}
          data-hero-scatter
          href={`/projects/${slug}`}
          prefetch={false}
        >
          <span className={styles.window}>
            <span>{title}</span>
            <Image
              src={getOptimizedUrl(cover.url, 480)}
              alt=""
              width={480}
              height={270}
              unoptimized
            />
          </span>
        </Link>
      ))}
      <Link
        data-hero-scatter
        className={styles.sun}
        href="/hackshastra"
        aria-label="HackShastra"
      >
        <Mark logo={logo} />
      </Link>
      <a
        data-hero-scatter
        className={styles.monogram}
        href="#journey"
        aria-label="My experience at DevNDez"
      >
        <Mark />
      </a>
    </div>
  );
}

export default function HomeIntro({ logo, projects }: IntroProps) {
  const [first, second] = projects;
  return (
    <section id="intro" className={styles.intro} aria-label="How I work">
      <div className={styles.story} data-intro-story>
        <p className={styles.lead}>
          <span data-bio-line>
            <T>I co-founded</T>{" "}
            <Link href="/hackshastra">
              <Mark logo={logo} />
              HackShastra
            </Link>
          </span>{" "}
          <span data-bio-line>
            <T>and built apps at</T>{" "}
            <a href="#journey">
              <Mark />
              DevNDez
            </a>
            .
          </span>
        </p>
        <p>
          <span data-bio-line>
            <T>I</T>{" "}
            <Link className={styles.judge} href="/hackathons#hk-judging">
              <T>judge</T>
            </Link>{" "}
            <T>hackathons,</T>
          </span>{" "}
          <span data-bio-line>
            <Link className={styles.mentor} href="/hackathons#hk-journey">
              <T>mentor</T>
            </Link>{" "}
            <T>student teams,</T>
          </span>{" "}
          <span data-bio-line>
            <T>and</T>{" "}
            <a className={styles.ship} href="#selected-work">
              <T>ship</T>
            </a>{" "}
            <T>{first ? "projects like" : "projects."}</T>
          </span>{" "}
          {first && (
            <span data-bio-line>
              <Link href={`/projects/${first.slug}`}>{first.title}</Link>
              {second && (
                <>
                  {" "}
                  <T>and</T>{" "}
                  <Link href={`/projects/${second.slug}`}>{second.title}</Link>
                </>
              )}
              .
            </span>
          )}
        </p>
      </div>
    </section>
  );
}
