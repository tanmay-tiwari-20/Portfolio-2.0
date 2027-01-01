"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ExternalLink, ImageIcon, RotateCcw } from "lucide-react";
import MediaPicker from "./media-picker";
import StickySaveBar from "./sticky-save-bar";
import { isCloudinaryImageUrl } from "@/lib/cloudinary/image-url";
import { resolveHackathonMoments } from "@/lib/hackathon-moments";
import { resolveHackShastraImages } from "@/lib/hackshastra-images";
import {
  DEFAULT_PORTRAIT,
  homePortrait,
  projectImageKey,
  type ImageOverrides,
} from "@/lib/page-images";
import {
  PAGE_SOCIAL_IMAGE_PATHS,
  PROJECT_SOCIAL_IMAGE_PATHS,
} from "@/lib/site";
import type {
  ImageAsset,
  Profile,
  Project,
  SiteSettings,
} from "@/lib/validators/schemas";

export const placementSettings = {
  "home-images": "homeImages",
  "about-images": "aboutImages",
  "projects-images": "projectsImages",
  "hackathons-images": "hackathonsImages",
  "hackshastra-images": "hackshastraImagesBySection",
  "contact-images": "contactImages",
  "site-images": "siteImages",
} as const;
export type PlacementTab = keyof typeof placementSettings;

type Placement = {
  key: string;
  label: string;
  fallback?: Pick<ImageAsset, "url" | "alt">;
};
type Group = { title: string; fields: Placement[] };

function share(key: string, url: string, page: string): Placement {
  return { key, label: page, fallback: { url, alt: `${page} link preview` } };
}

function placements(
  tab: PlacementTab,
  projects: Project[],
  profile: Profile | null,
  settings: SiteSettings | null,
): Group[] {
  const published = projects.filter((project) => project.isPublished);
  const featured = published.filter((project) => project.featured);
  const projectCovers = (placement: string, items: Project[]) =>
    items.map((project) => ({
      key: projectImageKey(placement, project.id),
      label: project.title,
      fallback: project.cover,
    }));
  const logo = { url: "/icon.svg", alt: "Tanmay Tiwari logo" };
  const brand = resolveHackShastraImages(settings?.hackshastraImages);
  const firstMoment = resolveHackathonMoments(settings?.hackathonMoments)[0];
  const shareGroup = (field: Placement): Group => ({
    title: "Social sharing",
    fields: [field],
  });

  switch (tab) {
    case "home-images":
      return [
        {
          title: "Hero",
          fields: [
            {
              key: "portrait",
              label: "Hero portrait",
              fallback: homePortrait(profile?.avatar ?? DEFAULT_PORTRAIT),
            },
          ],
        },
        {
          title: "Selected Work",
          fields: projectCovers("selected", featured.slice(0, 4)),
        },
        shareGroup(share("share", PAGE_SOCIAL_IMAGE_PATHS.home, "Home")),
      ];
    case "about-images":
      return [
        {
          title: "Hero background",
          fields: [
            {
              key: "paperTexture",
              label: "Paper texture",
              fallback: { url: "/textures/about-paper-grain.svg", alt: "" },
            },
          ],
        },
        shareGroup(share("share", PAGE_SOCIAL_IMAGE_PATHS.about, "About")),
      ];
    case "projects-images":
      return [
        {
          title: "Work desk prints",
          fields: projectCovers(
            "desk",
            (featured.length ? featured : published).slice(0, 4),
          ),
        },
        {
          title: "Project gallery covers",
          fields: projectCovers("gallery", projects),
        },
        {
          title: "Social sharing",
          fields: [
            share("share", PAGE_SOCIAL_IMAGE_PATHS.projects, "Projects page"),
            ...projects.map((project) =>
              share(
                projectImageKey("share", project.id),
                PROJECT_SOCIAL_IMAGE_PATHS[project.slug] ??
                  `/social/project-${project.slug}`,
                project.title,
              ),
            ),
          ],
        },
      ];
    case "hackathons-images":
      return [
        {
          title: "Mentoring",
          fields: [
            {
              key: "mentoring",
              label: "Notes from the floor",
              fallback: firstMoment,
            },
          ],
        },
        shareGroup(
          share("share", PAGE_SOCIAL_IMAGE_PATHS.hackathons, "Hackathons"),
        ),
      ];
    case "hackshastra-images":
      return [
        {
          title: "Hero",
          fields: [
            {
              key: "heroFinal",
              label: "Closing carousel image",
              fallback: brand.boardMoments[0],
            },
          ],
        },
        {
          title: "The Idea",
          fields: [
            {
              key: "storyMain",
              label: "Main story photo",
              fallback: brand.boardMoments[0],
            },
            {
              key: "storySmall",
              label: "Small story photo",
              fallback: brand.boardMoments[1] ?? brand.boardMoments[0],
            },
          ],
        },
        {
          title: "Field Notes",
          fields: [
            {
              key: "fieldNotesLead",
              label: "Lead photo",
              fallback: brand.storyPhotos[1] ?? brand.storyPhotos[0],
            },
          ],
        },
        {
          title: "Footer",
          fields: [
            {
              key: "footerLogo",
              label: "Footer logo",
              fallback: { url: brand.logo, alt: "HackShastra" },
            },
          ],
        },
        shareGroup(
          share("share", PAGE_SOCIAL_IMAGE_PATHS.hackshastra, "HackShastra"),
        ),
      ];
    case "contact-images":
      return [
        shareGroup(share("share", PAGE_SOCIAL_IMAGE_PATHS.contact, "Contact")),
      ];
    case "site-images":
      return [
        {
          title: "Navigation",
          fields: [{ key: "headerLogo", label: "Header logo", fallback: logo }],
        },
        {
          title: "Browser tab",
          fields: [{ key: "favicon", label: "Site icon", fallback: logo }],
        },
        {
          title: "Intro animation",
          fields: [
            { key: "introIcon", label: "Person card logo", fallback: logo },
            {
              key: "introCommunity",
              label: "Community card logo",
              fallback: {
                url: resolveHackShastraImages().logo,
                alt: "HackShastra",
              },
            },
          ],
        },
      ];
  }
}

export default function PageImageEditor({
  tab,
  projects,
  profile,
  settings,
  saving,
  error,
  onDirtyChange,
  onSave,
}: {
  tab: PlacementTab;
  projects: Project[];
  profile: Profile | null;
  settings: SiteSettings | null;
  saving: boolean;
  error: string;
  onDirtyChange: (dirty: boolean) => void;
  onSave: (images: ImageOverrides) => Promise<boolean>;
}) {
  const initial = settings?.[placementSettings[tab]] ?? {};
  const [draft, setDraft] = useState<ImageOverrides>(initial);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const invalid = Object.values(draft).some(
    ({ url }) => !isCloudinaryImageUrl(url.trim()),
  );
  const groups = placements(tab, projects, profile, settings);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  function reset(key: string) {
    setDraft((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  return (
    <section
      className="admin-content-card admin-placement-editor"
      aria-labelledby="placement-title"
    >
      <header className="admin-placement-heading">
        <h2 id="placement-title">Image placements</h2>
        <p className="form-help-text">
          Paste a public Cloudinary image link to replace a specific image. Use
          default to restore the original.
        </p>
      </header>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (!dirty || invalid || saving) return;
          const next = Object.fromEntries(
            Object.entries(draft).map(([key, asset]) => [
              key,
              { ...asset, url: asset.url.trim(), alt: asset.alt.trim() },
            ]),
          );
          if (await onSave(next)) setDraft(next);
        }}
      >
        <fieldset disabled={saving} className="admin-placement-groups">
          {groups.map(({ title, fields }) => (
            <details
              key={title}
              open
              className="admin-placement-group"
            >
              <summary>
                <span>{title}</span>
                <span className="admin-placement-count">{fields.length}</span>
                <ChevronDown size={17} aria-hidden="true" />
              </summary>
              {fields.length === 0 && (
                <p className="form-help-text">
                  No projects are shown in this section yet.
                </p>
              )}
              {fields.map(({ key, label, fallback }) => {
                const custom = draft[key];
                const badUrl = Boolean(
                  custom && !isCloudinaryImageUrl(custom.url.trim()),
                );
                const image = custom
                  ? badUrl
                    ? undefined
                    : { ...custom, url: custom.url.trim() }
                  : fallback;
                return (
                  <div className="admin-placement-row" key={key}>
                    <div className="admin-placement-preview">
                      {image ? (
                        <a
                          href={image.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="admin-placement-preview-link"
                          aria-label={`Open full preview for ${label}`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            key={image.url}
                            src={image.url}
                            alt={image.alt || `${label} preview`}
                            decoding="async"
                            onError={(event) => {
                              event.currentTarget.style.opacity = "0";
                            }}
                            onLoad={(event) => {
                              event.currentTarget.style.opacity = "1";
                            }}
                          />
                        </a>
                      ) : null}
                      <ImageIcon size={20} aria-hidden="true" />
                    </div>
                    <div className="admin-placement-fields">
                      <div className="admin-placement-label">
                        <h3>{label}</h3>
                        <span
                          className={`admin-badge ${
                            custom ? "admin-badge-featured" : ""
                          }`}
                        >
                          {custom ? "Custom" : "Default"}
                        </span>
                        {image && (
                          <a
                            href={image.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="admin-placement-source"
                            title={image.url}
                          >
                            <span>
                              {image.url.startsWith("/")
                                ? image.url
                                : image.url.replace(/^https?:\/\//, "")}
                            </span>
                            <ExternalLink size={12} aria-hidden="true" />
                          </a>
                        )}
                        {custom && (
                          <button
                            type="button"
                            className="admin-reset-image"
                            onClick={() => reset(key)}
                            aria-label={`Use default for ${label}`}
                          >
                            <RotateCcw size={14} aria-hidden="true" /> Use
                            default
                          </button>
                        )}
                      </div>
                      <label className="form-label">
                        Cloudinary image link
                        <input
                          className="form-input"
                          type="url"
                          inputMode="url"
                          aria-label={`${label} Cloudinary image link`}
                          aria-invalid={badUrl}
                          aria-describedby={
                            badUrl ? `image-error-${key}` : undefined
                          }
                          placeholder="https://res.cloudinary.com/…/image/upload/…"
                          value={custom?.url ?? ""}
                          onChange={(event) => {
                            const url = event.target.value;
                            setDraft((current) => ({
                              ...current,
                              [key]: {
                                url,
                                alt: current[key]?.alt ?? fallback?.alt ?? "",
                              },
                            }));
                          }}
                        />
                      </label>
                      <MediaPicker
                        section={tab}
                        disabled={saving}
                        onSelect={(asset) => {
                          setDraft((current) => ({
                            ...current,
                            [key]: {
                              ...asset,
                              alt: current[key]?.alt ?? fallback?.alt ?? "",
                            },
                          }));
                        }}
                      />
                      {badUrl && (
                        <p
                          id={`image-error-${key}`}
                          className="form-error-text"
                        >
                          Enter a valid HTTPS Cloudinary image URL.
                        </p>
                      )}
                      {custom && (
                        <label className="form-label">
                          Alt text
                          <input
                            className="form-input"
                            maxLength={300}
                            value={custom.alt}
                            onChange={(event) => {
                              const alt = event.target.value;
                              setDraft((current) => ({
                                ...current,
                                [key]: { ...current[key], alt },
                              }));
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                );
              })}
            </details>
          ))}
        </fieldset>
        <StickySaveBar
          dirty={dirty}
          saving={saving}
          disabled={invalid}
          saveLabel="Save images"
          dirtyMessage="Unsaved image changes"
          savedMessage="All image changes saved"
          statusMessage={
            error ||
            (invalid ? "Check the Cloudinary links before saving." : undefined)
          }
          statusIsError={Boolean(error || invalid)}
          onDiscard={() => setDraft(initial)}
        />
      </form>
    </section>
  );
}
