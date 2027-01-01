import { T } from "@/components/site-language";
import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Plus } from "lucide-react";
import type {
  AboutMoment,
  AboutPageContent,
  Experience,
  Hackathon,
  ImageAsset,
  SocialLink,
} from "@/lib/validators/schemas";
import { hackathonMoments } from "@/data/hackathon-moments";
import type { Destination } from "@/lib/home-journey";
import { EventExperience } from "../journey-dialog";
import AboutPracticeStory from "./about-practice-story";
import AboutFooter from "./about-footer";
import styles from "./about-details.module.css";

type ProjectImage = {
  src: string;
  alt: string;
  title?: string;
  fit?: "contain" | "cover";
};

type AboutDetailsProps = {
  content: AboutPageContent;
  builders: number;
  location: string;
  email?: string;
  socials?: SocialLink[];
  moments: AboutMoment[];
  experiences: Experience[];
  eventExperience?: Destination[];
  hackathons: Hackathon[];
  practiceImage?: ImageAsset;
  practiceImage2?: ImageAsset;
  workImage?: ProjectImage;
  craftImage?: ProjectImage;
};

export default function AboutDetails({
  content,
  builders,
  location,
  email,
  socials,
  moments,
  experiences,
  eventExperience,
  hackathons,
  practiceImage,
  practiceImage2,
  workImage,
  craftImage,
}: AboutDetailsProps) {
  return (
    <div className={styles.details} data-about-details>
      <AboutPracticeStory
        content={content.practice}
        builders={builders}
        workImage={workImage}
        craftImage={craftImage}
        practiceImage={
          practiceImage
            ? {
                src: practiceImage.url,
                alt: practiceImage.alt,
                fit: practiceImage.fit,
              }
            : undefined
        }
        practiceImage2={
          practiceImage2
            ? {
                src: practiceImage2.url,
                alt: practiceImage2.alt,
                fit: practiceImage2.fit,
              }
            : undefined
        }
        communityImage={{
          src: moments[0].url,
          alt: moments[0].alt,
          width: hackathonMoments[0].width,
          height: hackathonMoments[0].height,
        }}
      />

      <section
        id="community"
        className={styles.community}
        aria-labelledby="community-title"
      >
        <div className={styles.shell}>
          <div className={styles.communityHead}>
            <h2
              id="community-title"
              className={styles.display}
              data-about-heading
            >
              {content.community.title}
              <br />
              <em>{content.community.accent}</em>
            </h2>
            <div className={styles.communityIntro} data-about-reveal>
              <ArrowDownRight size={36} strokeWidth={1} aria-hidden="true" />
              <p>{content.community.lead}</p>
              <p>{content.community.body}</p>
              <Link
                className={styles.textLink}
                href="https://hack-shastra.vercel.app/"
                target="_blank"
                rel="noreferrer"
              >
                Inside HackShastra <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className={styles.photoEssay}>
            <div className={styles.leadPhoto}>
              <MomentPhoto moment={moments[0]} index={0} />
              <div className={styles.mentoringNote} data-about-reveal>
                <span className={styles.smallLabel}>
                  The part I keep coming back for
                </span>
                <p>
                  {content.community.noteTitle}{" "}
                  <em>{content.community.noteAccent}</em>
                </p>
                <span className={styles.noteBody}>
                  {content.community.noteBody}
                </span>
              </div>
            </div>
            <div className={styles.sidePhotos}>
              {moments.slice(1, 3).map((moment, index) => (
                <MomentPhoto
                  moment={moment}
                  index={index + 1}
                  key={moment.id}
                />
              ))}
            </div>
          </div>

          <div className={styles.impact}>
            <span className={styles.rule} data-about-line aria-hidden="true" />
            <div className={styles.impactNumber} data-about-reveal>
              <strong>
                {builders.toLocaleString("en-IN")}
                <span>+</span>
              </strong>
              <span>builders mentored</span>
            </div>
            <p data-about-reveal>{content.community.impactText}</p>
            <ArrowDownRight size={52} strokeWidth={1} aria-hidden="true" />
          </div>

          {hackathons.length > 0 && (
            <div className={styles.eventArchive}>
              <div className={styles.archiveIntro} data-about-reveal>
                <span className={styles.smallLabel}>
                  Selected stops along the way
                </span>
                <h3>{content.community.archiveTitle}</h3>
                <Link className={styles.textLink} href="/hackathons">
                  The full archive <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
              <div className={styles.events}>
                {hackathons.map((event, index) => (
                  <a
                    className={styles.event}
                    href={event.link || "/hackathons"}
                    target={event.link ? "_blank" : undefined}
                    rel={event.link ? "noreferrer" : undefined}
                    data-about-reveal
                    key={event.id}
                  >
                    <span className={styles.eventIndex}>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className={styles.eventName}>
                      <h4>{event.name}</h4>
                      <span>{event.organizer}</span>
                    </div>
                    <div className={styles.eventMeta}>
                      <span>{event.role}</span>
                      <span>{event.date}</span>
                    </div>
                    <ArrowUpRight
                      size={22}
                      strokeWidth={1.3}
                      aria-hidden="true"
                    />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section
        id="experience"
        className={styles.experience}
        aria-labelledby="experience-title"
      >
        <div className={styles.shell}>
          <div className={styles.experienceHead}>
            <h2
              id="experience-title"
              className={styles.display}
              data-about-heading
            >
              {content.experience.title}
              <br />
              <em>{content.experience.accent}</em>
            </h2>
            <p data-about-reveal>{content.experience.body}</p>
          </div>

          <div className={styles.roles}>
            {experiences.map((experience, index) => (
              <article
                className={styles.role}
                data-about-experience
                key={experience.id}
              >
                <div className={styles.roleRail}>
                  <span className={styles.roleNode} aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className={styles.rolePeriod}>
                    <strong>{experience.period}</strong>
                    <span>{experience.location}</span>
                  </div>
                </div>

                <div className={styles.roleCard}>
                  <div className={styles.roleCardHeader}>
                    <h3>{experience.company}</h3>
                    <span className={styles.roleBadge}>{experience.role}</span>
                  </div>

                  <p className={styles.roleDescription}>
                    {experience.description}
                  </p>

                  {experience.achievements.length > 0 && (
                    <ul className={styles.achievements}>
                      {experience.achievements
                        .slice(0, 2)
                        .map((achievement, i) => (
                          <li key={i}>{achievement}</li>
                        ))}
                    </ul>
                  )}

                  {experience.achievements.length > 2 && (
                    <details className={styles.roleDetails}>
                      <summary>
                        <span>More from this role</span>
                        <Plus size={16} aria-hidden="true" />
                      </summary>
                      <ul className={styles.achievements}>
                        {experience.achievements
                          .slice(2)
                          .map((achievement, i) => (
                            <li key={i}>{achievement}</li>
                          ))}
                      </ul>
                    </details>
                  )}

                  {experience.tech.length > 0 && (
                    <ul
                      className={styles.technologies}
                      aria-label="Technologies"
                    >
                      {experience.tech.map((technology) => (
                        <li key={technology}>{technology}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            ))}
            {experiences.length === 0 && (
              <p className={styles.emptyNote}>
                My next chapter is taking shape. In the meantime, explore what
                I’ve been building.
              </p>
            )}
          </div>
          <div className={styles.workLink} data-about-reveal>
            {eventExperience?.length ? (
              <EventExperience
                items={eventExperience}
                className={styles.textLink}
              />
            ) : (
              <span>The work puts it into practice.</span>
            )}
            <Link className={styles.textLink} href="/projects">
              <T>Explore my projects</T>{" "}
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <AboutFooter
        content={content.contact}
        location={location}
        email={email}
        socials={socials}
      />
    </div>
  );
}

function MomentPhoto({
  moment,
  index,
}: {
  moment: AboutMoment;
  index: number;
}) {
  return (
    <figure className={styles.moment}>
      <div className={styles.photoFrame} data-about-image>
        <Image
          src={moment.url}
          alt={moment.alt}
          width={hackathonMoments[index].width}
          height={hackathonMoments[index].height}
          quality={90}
          sizes={
            index === 0
              ? "(max-width: 760px) 96vw, 70vw"
              : "(max-width: 760px) 96vw, 46vw"
          }
          className={styles.photo}
        />
      </div>
      <figcaption className={styles.photoCaption}>
        <span>{moment.title}</span>
        <p>{moment.caption}</p>
      </figcaption>
    </figure>
  );
}
