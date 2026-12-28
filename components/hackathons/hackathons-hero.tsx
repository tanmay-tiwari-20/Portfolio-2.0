import { T } from "@/components/site-language";
import { ArrowDown, ArrowUpRight, MapPin } from "lucide-react";
import {
  resolveHackathonMoments,
  type ResolvedHackathonMoment,
} from "@/lib/hackathon-moments";
import HackathonsImage from "./hackathons-image";

function Spark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M50 3v94M3 50h94M17 17l66 66M17 83l66-66"
        stroke="currentColor"
        strokeWidth="10"
      />
    </svg>
  );
}

export default function HackathonsHero({
  name,
  location,
  hasMentors,
  hasJudges,
  moments,
}: {
  name: string;
  location?: string;
  hasMentors: boolean;
  hasJudges: boolean;
  moments?: ResolvedHackathonMoment[];
}) {
  const hackathonMoments = moments?.length ? moments : resolveHackathonMoments();
  const primaryPhoto = hackathonMoments[1] ?? hackathonMoments[0];
  const secondaryPhoto = hackathonMoments[4] ?? hackathonMoments[1] ?? hackathonMoments[0];
  const journeyHref = hasMentors ? "#hk-journey" : "#hk-archive";

  return (
    <section
      id="hk-top"
      className="hk-hero hk-screen hh-hero"
      aria-labelledby="hk-title"
    >
      <div className="hh-atmosphere" aria-hidden="true">
        <div className="hh-grid" />
        <span className="hh-background-word">HACK</span>
      </div>
      <div className="hk-container hh-inner">
        <div className="hh-topline">
          <span className="hh-kicker">
            <i aria-hidden="true" />
            <T>The hackathon journal</T>
          </span>
          <span className="hh-location">
            <MapPin size={13} aria-hidden="true" />
            {location || "New Delhi, India"}
          </span>
          <span className="hh-edition"><T>People / Ideas / Possibility</T></span>
        </div>

        <div className="hh-layout">
          <div className="hh-copy">
            <p className="hh-overline">
              <span aria-hidden="true">↳</span> <T>A little chaos. A lot of possibility.</T>
            </p>
            <h1
              className="hh-title"
              id="hk-title"
            >
              <span className="hh-title-first"><T>Ideas</T></span>{" "}
              <span className="hh-title-outline"><T>in the</T></span>{" "}
              <span className="hh-title-last">
                <T>making</T><span className="hh-title-stop">.</span>
                <Spark />
              </span>
            </h1>
            <div className="hh-copy-bottom">
              <p className="hh-lede">
                <T>Mentoring builders. Judging projects. Sharing perspectives.</T>
                <span> <T>This is my life at hackathons.</T></span>
              </p>
              <a href={journeyHref} className="hh-explore" data-hk-link>
                <span><T>Explore the journey</T></span>
                <span className="hh-action-icon">
                  <ArrowDown size={19} data-hk-arrow aria-hidden="true" />
                </span>
              </a>
            </div>
          </div>

          <div className="hk-hero-visual hh-visual">
            <div className="hh-visual-ring hh-ring-outer" aria-hidden="true" />
            <div className="hh-visual-ring hh-ring-inner" aria-hidden="true" />
            <svg
              className="hh-orbit-path"
              viewBox="0 0 600 600"
              fill="none"
              aria-hidden="true"
            >
              <ellipse
                cx="300"
                cy="300"
                rx="294"
                ry="125"
                transform="rotate(-35 300 300)"
              />
            </svg>
            <div className="hh-photo-label">
              <span aria-hidden="true">●</span> In the room. In our element.
            </div>
            <div className="hk-hero-photo" data-hk-parallax>
              <div className="hk-parallax-inner" data-hk-parallax-inner>
                <HackathonsImage
                  src={primaryPhoto.src}
                  alt={primaryPhoto.alt}
                  priority
                  sizes="(max-width: 767px) 52vw, 40vw"
                />
              </div>
            </div>
            <div className="hh-sticker">
              <Spark />
              <span>
                Good people.
                <br />
                <strong>Great energy.</strong>
              </span>
            </div>
            <div className="hk-hero-small">
              <HackathonsImage
                src={secondaryPhoto.src}
                alt={secondaryPhoto.alt}
                sizes="(max-width: 767px) 18vw, 14vw"
              />
            </div>
            <span className="hh-photo-tag">
              Less solo.
              <br />
              <strong>More together.</strong>
            </span>
            <span className="hh-visual-caption">
              REAL MOMENTS. SHARED POSSIBILITIES.
            </span>
            <Spark className="hh-visual-spark" />
          </div>
        </div>

        <div className="hh-bottom">
          <span className="hh-signoff">
            <Spark />
            <span>
              Field notes by<strong>{name}</strong>
            </span>
          </span>
          <nav className="hh-chapters" aria-label="Hackathon chapters">
            {hasMentors && (
              <a href="#hk-journey">
                <span>01</span>Mentoring
                <ArrowUpRight aria-hidden="true" />
              </a>
            )}
            {hasJudges && (
              <a href="#hk-judging">
                <span>02</span>Judging
                <ArrowUpRight aria-hidden="true" />
              </a>
            )}
            <a href="#hk-archive">
              <span>03</span>Event journal
              <ArrowUpRight aria-hidden="true" />
            </a>
          </nav>
          <a
            href={journeyHref}
            className="hh-scroll"
            aria-label="Scroll to the hackathon journey"
            data-hk-link
          >
            <ArrowDown size={20} data-hk-arrow aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
