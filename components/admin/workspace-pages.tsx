"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Brush,
  FolderKanban,
  Home,
  Mail,
  Plus,
  Sparkles,
  Trophy,
  User,
} from "lucide-react";
import BackupStoragePanel, { type MongoStatus } from "./backup-storage-panel";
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

export interface OverviewCounts {
  projects: { total: number; drafts: number };
  experiences: { total: number; drafts: number };
  hackathons: { total: number; drafts: number };
  events: { total: number; drafts: number };
  socials: { total: number; drafts: number };
}

export function WorkspaceOverview({
  counts,
  dbStatus,
  testingDb,
  onNavigate,
  onQuickAdd,
  onTestDb,
  onConfirm,
  onImported,
  onNotify,
}: {
  counts: OverviewCounts;
  dbStatus: MongoStatus | null;
  testingDb: boolean;
  onNavigate: (tab: PageEditorTab) => void;
  onQuickAdd: (
    collection: "projects" | "events" | "experience" | "hackathons",
  ) => void;
  onTestDb: () => Promise<void>;
  onConfirm: (title: string, message: string, action: string) => Promise<boolean>;
  onImported: () => Promise<void>;
  onNotify: (message: string, type: "success" | "error") => void;
}) {
  function pageStats(label: string) {
    if (label === publicPages.projects.label) {
      return {
        total: `${counts.projects.total} projects`,
        drafts: counts.projects.drafts,
      };
    }
    if (label === publicPages.about.label) {
      return {
        total: `${counts.experiences.total} roles`,
        drafts: counts.experiences.drafts,
      };
    }
    if (label === publicPages.hackathons.label) {
      return {
        total: `${counts.hackathons.total} hackathons`,
        drafts: counts.hackathons.drafts,
      };
    }
    if (label === publicPages.hackshastra.label) {
      return {
        total: `${counts.events.total} events`,
        drafts: counts.events.drafts,
      };
    }
    if (label === publicPages.contact.label) {
      return {
        total: `${counts.socials.total} links`,
        drafts: counts.socials.drafts,
      };
    }
    return null;
  }

  return (
    <section className="admin-overview" aria-labelledby="admin-overview-title">
      <div className="admin-overview-heading">
        <div>
          <h2 id="admin-overview-title" className="display">
            Pages &amp; images
          </h2>
          <p>
            Choose a page and section to update its content, upload media, or
            manage collections.
          </p>
        </div>
      </div>

      <div
        className="admin-quick-actions"
        role="group"
        aria-label="Quick actions"
      >
        <button
          type="button"
          className="button button-primary"
          onClick={() => onQuickAdd("projects")}
        >
          <Plus size={15} aria-hidden="true" /> Add Project
        </button>
        <button
          type="button"
          className="button button-secondary"
          onClick={() => onQuickAdd("events")}
        >
          <Plus size={15} aria-hidden="true" /> Add Event
        </button>
        <button
          type="button"
          className="button button-secondary"
          onClick={() => onQuickAdd("experience")}
        >
          <Plus size={15} aria-hidden="true" /> Add Experience
        </button>
        <button
          type="button"
          className="button button-secondary"
          onClick={() => onQuickAdd("hackathons")}
        >
          <Plus size={15} aria-hidden="true" /> Add Hackathon
        </button>
      </div>

      <div className="admin-page-grid">
        {workspacePages.map(({ label, path, icon: Icon, summary, editors }) => {
          const stats = pageStats(label);
          return (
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
              {stats && (
                <div className="admin-page-card-meta">
                  <span className="admin-badge">{stats.total}</span>
                  {stats.drafts > 0 && (
                    <span className="admin-badge admin-badge-draft">
                      {stats.drafts} draft{stats.drafts === 1 ? "" : "s"}
                    </span>
                  )}
                </div>
              )}
              <div className="admin-page-card-actions">
                {editors.map(([id, name]) => (
                  <button
                    type="button"
                    key={id}
                    onClick={() => onNavigate(id)}
                  >
                    <span>{name}</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      <BackupStoragePanel
        dbStatus={dbStatus}
        testingDb={testingDb}
        onTestDb={onTestDb}
        onConfirm={onConfirm}
        onImported={onImported}
        onNotify={onNotify}
      />
    </section>
  );
}
