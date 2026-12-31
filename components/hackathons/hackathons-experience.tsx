import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpRight } from "lucide-react";
import { T } from "@/components/site-language";
import type { Hackathon, ImageAsset, Profile } from "@/lib/validators/schemas";
import type { ResolvedHackathonMoment } from "@/lib/hackathon-moments";
import { getHackathonSource, newestHackathons } from "@/lib/hackathons-content";
import HackathonsMotion from "./hackathons-motion";
import HackathonsImage from "./hackathons-image";
import HackathonsArchive from "./hackathons-archive";
import HackathonsHero from "./hackathons-hero";
import HackathonsJournal from "./hackathons-journal";

function Chapter({
  number,
  title,
  note,
}: {
  number: string;
  title: string;
  note: string;
}) {
  return (
    <p className="hk-chapter hk-meta">
      <span>
        {number} / {title}
      </span>
      <span data-hk-rule />
      <span>{note}</span>
    </p>
  );
}

function EventLink({ event }: { event: Hackathon }) {
  const source = getHackathonSource(event);
  return source ? (
    <a
      href={source.href}
      target="_blank"
      rel="noopener noreferrer"
      data-hk-link
    >
      {event.name} <ArrowUpRight size={21} aria-hidden data-hk-arrow />
    </a>
  ) : (
    <span>{event.name}</span>
  );
}

export default function HackathonsExperience({
  events,
  profile,
  moments,
  journal,
  mentoringImage,
}: {
  events: Hackathon[];
  profile?: Profile;
  moments: ResolvedHackathonMoment[];
  journal: ResolvedHackathonMoment[];
  mentoringImage?: ImageAsset;
}) {
  const sorted = newestHackathons(events);
  const mentors = sorted.filter((event) => event.role === "Mentor");
  const judges = sorted.filter((event) => event.role === "Judge");
  const featured = ["Hack4Delhi", "hackCBS 8.0", "SRM Builds 7.0"]
    .map((name) => mentors.find((event) => event.name === name))
    .filter((event): event is Hackathon => Boolean(event));
  const selection = [...new Set([...featured, ...mentors])].slice(0, 3);
  const years = events
    .flatMap(({ date }) => date.match(/\b\d{4}\b/g) ?? [])
    .sort();
  const range = [...new Set([years[0], years.at(-1)])].join("—");

  return (
    <HackathonsMotion className="hackathons-page">
      <div className="hk-reading-track" aria-hidden>
        <span data-hk-reading-progress />
      </div>
      <HackathonsHero
        location={profile?.location}
        years={range}
        moments={moments}
        total={events.length}
        mentors={mentors.length}
        judges={judges.length}
      />

      {mentors.length > 0 && (
        <section
          id="hk-journey"
          className="hk-screen hk-mentoring"
          aria-labelledby="hk-mentor-title"
        >
          <div className="hk-container">
            <Chapter
              number="01"
              title="Mentoring"
              note={`${mentors.length} ${mentors.length === 1 ? "event" : "events"}`}
            />
            <h2 id="hk-mentor-title" className="hk-heading" data-hk-line>
              <T>A good question.</T>
              <br />
              <span>
                <T>A better build.</T>
              </span>
            </h2>
            <div className="hk-mentor-grid">
              <figure>
                <div className="hk-mentor-photo" data-hk-image>
                  <HackathonsImage
                    src={mentoringImage?.url ?? journal[0].src}
                    alt={mentoringImage?.alt ?? journal[0].alt}
                    sizes="(max-width: 800px) 92vw, 50vw"
                  />
                </div>
                <figcaption className="hk-meta">
                  Fig. 01 / From the hackathon floor
                </figcaption>
              </figure>
              <div className="hk-mentor-story" data-hk-sequence>
                {selection.map((event) => (
                  <article key={event.id} data-hk-step>
                    <p className="hk-meta">{event.date}</p>
                    <h3>
                      <EventLink event={event} />
                    </h3>
                    <p>{event.description}</p>
                  </article>
                ))}
                <a href="#hk-archive" className="hk-text-link" data-hk-link>
                  Browse the archive{" "}
                  <ArrowDown size={18} aria-hidden data-hk-arrow />
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {judges.length > 0 && (
        <section
          id="hk-judging"
          className="hk-screen hk-judging"
          aria-labelledby="hk-judge-title"
        >
          <div className="hk-container">
            <Chapter
              number="02"
              title="Judging"
              note={`${judges.length} ${judges.length === 1 ? "event" : "events"}`}
            />
            <h2 id="hk-judge-title" className="hk-judge-title">
              <span data-hk-judge-word>
                <T>Beyond</T>
              </span>{" "}
              <span data-hk-judge-word>
                <T>the demo</T>
                <i>.</i>
              </span>
            </h2>
            <p className="hk-judge-note">
              When I review a project, I want to understand the problem, the
              decisions behind the prototype and what the team actually built.
            </p>
            <ol className="hk-criteria" data-hk-sequence>
              {[
                "Technical execution",
                "Original thinking",
                "Real-world relevance",
              ].map((label, i) => (
                <li key={label} data-hk-step>
                  <span className="hk-meta">0{i + 1}</span>
                  {label}
                </li>
              ))}
            </ol>
            <div className="hk-judge-events">
              {judges.map((event) => (
                <EventLink key={event.id} event={event} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section
        id="hk-journal"
        className="hk-screen hk-journal-section"
        aria-labelledby="hk-journal-title"
      >
        <div className="hk-container">
          <Chapter
            number="03"
            title="Photo journal"
            note={`${journal.length} ${journal.length === 1 ? "photograph" : "photographs"}`}
          />
          <h2 id="hk-journal-title" className="hk-heading" data-hk-line>
            From the floor<span>.</span>
          </h2>
          <HackathonsJournal moments={journal} />
        </div>
      </section>

      <section
        id="hk-archive"
        className="hk-screen hk-archive"
        aria-labelledby="hk-archive-title"
      >
        <div className="hk-container">
          <Chapter number="04" title="The archive" note={range} />
          <h2 id="hk-archive-title" className="hk-heading" data-hk-line>
            All experiences<span>.</span>
          </h2>
          <HackathonsArchive events={sorted} />
        </div>
      </section>

      <footer
        id="hk-connect"
        className="hk-screen hk-connect"
        aria-labelledby="hk-connect-title"
      >
        <div className="hk-container">
          <Chapter
            number="05"
            title="Get in touch"
            note="Open to mentoring & judging"
          />
          <div className="hk-invitation">
            <h2 className="hk-heading" id="hk-connect-title" data-hk-line>
              Organising a<br />
              <span>hackathon?</span>
            </h2>
            <Link className="hk-invite" href="/contact" data-hk-link>
              Invite me <ArrowUpRight aria-hidden data-hk-arrow />
            </Link>
          </div>
          <nav
            className="hk-footer-links"
            aria-label="Contact and related work"
          >
            <Link href="/">
              Home <ArrowUpRight aria-hidden />
            </Link>
            <Link href="/projects">
              Projects <ArrowUpRight aria-hidden />
            </Link>
            <Link href="/hackshastra">
              HackShastra <ArrowUpRight aria-hidden />
            </Link>
            {profile?.email && (
              <a href={`mailto:${profile.email}`}>
                Email <ArrowUpRight aria-hidden />
              </a>
            )}
            <a
              href="https://www.linkedin.com/in/tanmay-tiwari20/"
              target="_blank"
              rel="noopener noreferrer"
            >
              LinkedIn <ArrowUpRight aria-hidden />
            </a>
            <a href="#hk-top">
              Back to top <ArrowUp aria-hidden />
            </a>
          </nav>
        </div>
      </footer>
    </HackathonsMotion>
  );
}
