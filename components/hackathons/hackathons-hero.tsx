"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { T } from "@/components/site-language";
import type { ResolvedHackathonMoment } from "@/lib/hackathon-moments";
import HackathonsImage from "./hackathons-image";

export default function HackathonsHero({
  location,
  years,
  moments,
  total,
  mentors,
  judges,
}: {
  location?: string;
  years: string;
  moments: ResolvedHackathonMoment[];
  total: number;
  mentors: number;
  judges: number;
}) {
  const [index, setIndex] = useState(0);
  const photo = moments[index] ?? moments[0];
  const stats = [
    { label: "Hackathons", count: total, href: "#hk-archive" },
    { label: "Mentoring", count: mentors, href: "#hk-journey" },
    { label: "Judging", count: judges, href: "#hk-judging" },
  ].filter(({ count }) => count > 0);

  return (
    <section
      id="hk-top"
      className="hk-screen hk-hero"
      aria-labelledby="hk-title"
    >
      <div className="hk-container hh-inner">
        <div className="hh-topline hk-meta">
          <span>Field notes {years && ` / ${years}`}</span>
          <span>
            <MapPin size={15} aria-hidden />
            {location || "New Delhi, India"}
          </span>
        </div>
        <h1 id="hk-title">
          <T>Hackathons</T>
          <span>.</span>
        </h1>
        <div className="hh-feature">
          <figure className="hk-hero-visual" aria-label="Hackathon photographs">
            <div className="hk-hero-photo" data-hk-parallax>
              <div className="hk-parallax-inner" data-hk-parallax-inner>
                <HackathonsImage
                  key={photo.id}
                  src={photo.src}
                  alt={photo.alt}
                  className={
                    photo.src.includes("DSC_0111_zc1odv")
                      ? "hk-image-top"
                      : photo.src.includes("IMG-20260114-WA0034")
                        ? "hk-image-stage"
                        : ""
                  }
                  priority={index === 0}
                  sizes="(max-width: 720px) 92vw, (orientation: portrait) 92vw, 60vw"
                />
              </div>
            </div>
            {moments.length > 1 && (
              <figcaption>
                <span className="hk-meta" aria-live="polite" aria-atomic="true">
                  {String(index + 1).padStart(2, "0")} /{" "}
                  {String(moments.length).padStart(2, "0")}
                  <span className="sr-only"> {photo.alt}</span>
                </span>
                <div>
                  {[-1, 1].map((direction) => (
                    <button
                      type="button"
                      key={direction}
                      className="hk-icon-button"
                      aria-label={`${direction < 0 ? "Previous" : "Next"} cover photograph`}
                      onClick={() =>
                        setIndex(
                          (i) =>
                            (i + direction + moments.length) % moments.length,
                        )
                      }
                    >
                      {direction < 0 ? (
                        <ArrowLeft aria-hidden />
                      ) : (
                        <ArrowRight aria-hidden />
                      )}
                    </button>
                  ))}
                </div>
              </figcaption>
            )}
          </figure>
          <div className="hh-intro">
            <svg className="hh-star" viewBox="0 0 100 100" aria-hidden="true">
              {[0, 30, 60, 90, 120, 150].map((angle) => (
                <path
                  key={angle}
                  transform={`rotate(${angle} 50 50)`}
                  d="M50 1V99"
                  stroke="currentColor"
                  strokeWidth="11"
                />
              ))}
            </svg>
            <div>
              <p className="hh-lede">
                Mentoring builders.
                <br />
                Judging projects.
              </p>
              <p className="hh-note">
                A personal journal of the people, prototypes and conversations
                on the hackathon floor.
              </p>
            </div>
            <a className="hh-explore" href="#hk-journal" data-hk-link>
              Explore the journal{" "}
              <span>
                <ArrowDown aria-hidden data-hk-arrow size={19} />
              </span>
            </a>
          </div>
        </div>
        {stats.length > 0 && (
          <nav className="hh-stats" aria-label="Hackathon chapters">
            {stats.map(({ count, label, href }) => (
              <a key={href} href={href} aria-label={`${count} ${label}`}>
                <strong data-hk-count={count}>
                  {String(count).padStart(2, "0")}
                </strong>
                <span className="hk-meta">{label}</span>
                <ArrowDownRight aria-hidden />
              </a>
            ))}
          </nav>
        )}
      </div>
    </section>
  );
}
