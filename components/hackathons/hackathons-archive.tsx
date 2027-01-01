"use client";
import { useId, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import { ArrowUpRight, Minus, Plus } from "lucide-react";
import type { Hackathon } from "@/lib/validators/schemas";
import {
  hackathonDisplayDate,
  getHackathonSource,
  getHackathonContext,
  getHackathonIcon,
} from "@/lib/hackathons-content";
import { cloudinaryLoader } from "@/lib/cloudinary/urls";

const initialCount = 6;

function movePreview(event: PointerEvent<HTMLButtonElement>) {
  if (
    event.pointerType === "touch" ||
    !matchMedia(
      "(min-width: 1000px) and (hover: hover) and (prefers-reduced-motion: no-preference)",
    ).matches
  )
    return;
  const row = event.currentTarget;
  const bounds = row.getBoundingClientRect();
  const offset = (event.clientX - bounds.left) / bounds.width - 0.5;
  row.style.setProperty("--preview-x", `${offset * 30}%`);
}

export default function HackathonsArchive({ events }: { events: Hackathon[] }) {
  const id = useId();
  const [role, setRole] = useState("All");
  const [showAll, setShowAll] = useState(false);
  const firstExtra = useRef<HTMLButtonElement>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const roles = [
    "All",
    ...["Mentor", "Judge", "Organizer"].filter((value) =>
      events.some((event) => event.role === value),
    ),
  ];
  const filtered = events.filter(
    (event) => role === "All" || event.role === role,
  );
  const visible = showAll ? filtered : filtered.slice(0, initialCount);
  function filter(value: string) {
    setRole(value);
    setShowAll(false);
    setOpened(null);
  }

  return (
    <div className="hk-index">
      <div
        className="hk-filters"
        role="group"
        aria-label="Filter events by role"
      >
        {roles.map((value) => (
          <button
            type="button"
            key={value}
            aria-pressed={value === role}
            onClick={() => filter(value)}
          >
            {value === "All"
              ? "All"
              : value === "Mentor"
                ? "Mentoring"
                : value === "Judge"
                  ? "Judging"
                  : "Organising"}
            <sup>
              {value === "All"
                ? events.length
                : events.filter((event) => event.role === value).length}
            </sup>
          </button>
        ))}
      </div>
      <p role="status" className="sr-only">
        {filtered.length
          ? `Showing ${visible.length} of ${filtered.length} events`
          : "No published events"}
      </p>
      <div className="hk-index-key hk-meta" aria-hidden>
        <span>Event</span>
        <span>Role</span>
        <span>Date</span>
      </div>
      <div className="hk-event-list" key={role}>
        {filtered.map((event, index) => {
          const isCollapsed = !showAll && index >= initialCount;
          const expanded = !isCollapsed && event.id === opened;
          const panelId = `${id}-${event.id}`;
          const date = hackathonDisplayDate(event);
          const source = getHackathonSource(event);
          const context = getHackathonContext(event);
          const icon = getHackathonIcon(event);
          return (
            <article
              key={event.id}
              className="hk-event"
              data-open={expanded}
              hidden={isCollapsed}
            >
              <h3 className="m-0">
                <button
                  type="button"
                  className="hk-event-toggle"
                  ref={index === initialCount ? firstExtra : undefined}
                  onPointerMove={icon ? movePreview : undefined}
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  id={`${panelId}-button`}
                  onClick={() => setOpened(expanded ? null : event.id)}
                >
                  <span className="hk-event-name">{event.name}</span>
                  {icon && (
                    <Image
                      className="hk-event-art"
                      alt=""
                      src={icon}
                      width={148}
                      height={148}
                      loader={
                        icon.startsWith("/") ? undefined : cloudinaryLoader
                      }
                      unoptimized={icon.startsWith("/")}
                    />
                  )}
                  <span className="hk-event-role">{event.role}</span>
                  <span className="hk-event-date">{date || "—"}</span>
                  <span className="hk-event-toggle-icon">
                    {expanded ? (
                      <Minus size={20} aria-hidden="true" />
                    ) : (
                      <Plus size={20} aria-hidden="true" />
                    )}
                  </span>
                </button>
              </h3>
              <div
                id={panelId}
                role="region"
                aria-labelledby={`${panelId}-button`}
                hidden={!expanded}
                className="hk-event-details"
              >
                <p className="hk-event-meta">{event.organizer}</p>
                {context && (
                  <p className="hk-event-location">{context.location}</p>
                )}
                <p>{event.description}</p>
                <div className="flex flex-wrap gap-x-6 gap-y-1">
                  {source && (
                    <a
                      href={source.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hk-text-link"
                      data-hk-link
                    >
                      {source.label}{" "}
                      <ArrowUpRight
                        size={17}
                        aria-hidden="true"
                        data-hk-arrow
                      />
                    </a>
                  )}
                  {context?.officialUrl &&
                    context.officialUrl !== source?.href && (
                      <a
                        href={context.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hk-text-link"
                        data-hk-link
                      >
                        Official event{" "}
                        <ArrowUpRight
                          size={17}
                          aria-hidden="true"
                          data-hk-arrow
                        />
                      </a>
                    )}
                </div>
              </div>
            </article>
          );
        })}
        {!visible.length && (
          <p className="hk-empty">
            More experiences will appear here as the journal grows.
          </p>
        )}
      </div>
      {!showAll && filtered.length > initialCount && (
        <button
          className="hk-show-all"
          type="button"
          onClick={() => {
            setShowAll(true);
            requestAnimationFrame(() =>
              firstExtra.current?.focus({ preventScroll: true }),
            );
          }}
        >
          Show all {filtered.length} events <Plus size={19} aria-hidden />
        </button>
      )}
    </div>
  );
}
