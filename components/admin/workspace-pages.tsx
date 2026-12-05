"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Brush,
  FolderKanban,
  Home,
  Mail,
  Sparkles,
  Trophy,
  User,
} from "lucide-react";
import { publicPages } from "@/lib/site";

export const workspacePages = [
  {
    ...publicPages.home,
    icon: Home,
    summary:
      "Hero portrait, featured work, community stories and footer slides.",
    editors: [
      ["home-images", "Hero & featured work"],
      ["home-hackshastra-media", "HackShastra story"],
      ["home-hackathon-photos", "Hackathon journey"],
      ["footer", "Footer slides"],
      ["profile", "Profile details"],
    ],
  },
  {
    ...publicPages.about,
    icon: User,
    summary: "Hero gallery, practice chapters, photo essay and page copy.",
    editors: [
      ["about", "Gallery & page content"],
      ["about-images", "Texture & link preview"],
    ],
  },
  {
    ...publicPages.projects,
    icon: FolderKanban,
    summary: "Work desk prints, gallery covers, case studies and screenshots.",
    editors: [
      ["projects-images", "Desk, gallery & link previews"],
      ["projects", "Case studies & screenshots"],
    ],
  },
  {
    ...publicPages.hackathons,
    icon: Trophy,
    summary: "Hero carousel, mentoring photo and archive entries.",
    editors: [
      ["hackathon-photos", "Hero carousel"],
      ["hackathons-images", "Mentoring & link preview"],
      ["hackathons", "Archive entries"],
    ],
  },
  {
    ...publicPages.hackshastra,
    icon: Sparkles,
    summary: "Hero slides, section photos, founders, logos and event posters.",
    editors: [
      ["hackshastra-media", "Carousel, field notes & founders"],
      ["hackshastra-images", "Story photos, footer & link preview"],
      ["events", "Events & posters"],
    ],
  },
  {
    ...publicPages.contact,
    icon: Mail,
    summary: "Social links and the image people see when they share the page.",
    editors: [
      ["contact-images", "Link preview"],
      ["socials", "Social links"],
    ],
  },
  {
    label: "Site branding",
    path: "/",
    icon: Brush,
    summary: "Navigation logo, site icon and intro animation logos.",
    editors: [["site-images", "Brand images"]],
  },
] as const;

export type WorkspacePage = (typeof workspacePages)[number];
export type PageEditorTab = WorkspacePage["editors"][number][0];

export function WorkspaceOverview({
  onNavigate,
}: {
  onNavigate: (tab: PageEditorTab) => void;
}) {
  return (
    <section className="admin-overview" aria-labelledby="admin-overview-title">
      <div className="admin-overview-heading">
        <div>
          <h2 id="admin-overview-title" className="display">
            Pages & images
          </h2>
          <p>
            Choose a page and section to update its content or replace images
            with Cloudinary links.
          </p>
        </div>
      </div>
      <div className="admin-page-grid">
        {workspacePages.map(({ label, path, icon: Icon, summary, editors }) => (
          <article className="admin-page-card" key={label}>
            <div className="admin-page-card-top">
              <span className="admin-page-card-icon">
                <Icon size={21} aria-hidden="true" />
              </span>
              {label !== "Site branding" && (
                <Link
                  href={path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="admin-icon-button"
                  aria-label={`Preview ${label}`}
                >
                  <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              )}
            </div>
            <h3>{label}</h3>
            <p>{summary}</p>
            <div className="admin-page-card-actions">
              {editors.map(([id, name]) => (
                <button type="button" key={id} onClick={() => onNavigate(id)}>
                  <span>{name}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
