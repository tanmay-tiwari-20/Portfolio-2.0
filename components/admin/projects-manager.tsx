"use client";

import { useState } from "react";
import {
  Check,
  Edit3,
  Eye,
  EyeOff,
  LoaderCircle,
  Plus,
  Star,
  StarOff,
  Trash2,
  X,
} from "lucide-react";
import CollectionToolbar from "./collection-toolbar";
import EditorDialog from "./editor-dialog";
import MediaPicker from "./media-picker";
import ProjectScreenshotsEditor from "./project-screenshots-editor";
import SortableList from "./sortable-list";
import { isCloudinaryImageUrl } from "@/lib/cloudinary/image-url";
import type { Project } from "@/lib/validators/schemas";

export function createEmptyProject(): Partial<Project> {
  return {
    title: "",
    slug: "",
    category: "Web Application",
    description: "",
    year: String(new Date().getFullYear()),
    cover: { url: "", alt: "" },
    gallery: [],
    tags: ["Next.js", "TypeScript"],
    featured: false,
    isPublished: true,
    liveUrl: "",
    githubUrl: "",
    demoUrl: "",
  };
}

export default function ProjectsManager({
  projects,
  loading,
  formError,
  editing,
  onEdit,
  onCloseEdit,
  onSave,
  onDelete,
  onToggleField,
  onReorder,
  onNotify,
  onUploadingChange,
  uploading,
}: {
  projects: Project[];
  loading: boolean;
  formError: string;
  editing: Partial<Project> | null;
  onEdit: (item: Partial<Project> | null) => void;
  onCloseEdit: () => void;
  onSave: (item: Partial<Project>, isNew: boolean) => Promise<boolean>;
  onDelete: (id: string, name: string) => void;
  onToggleField: (id: string, field: string, currentValue: boolean) => void;
  onReorder: (items: Project[]) => void;
  onNotify: (message: string, type: "success" | "error") => void;
  onUploadingChange: (busy: boolean) => void;
  uploading: boolean;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [tempTag, setTempTag] = useState("");

  const q = searchQuery.trim().toLowerCase();
  const publishedCount = projects.filter((p) => p.isPublished).length;
  const draftCount = projects.length - publishedCount;
  const featuredCount = projects.filter((p) => p.featured).length;

  const filtered = projects.filter((project) => {
    if (statusFilter === "published" && !project.isPublished) return false;
    if (statusFilter === "draft" && project.isPublished) return false;
    if (statusFilter === "featured" && !project.featured) return false;
    if (!q) return true;
    return (
      project.title.toLowerCase().includes(q) ||
      project.category.toLowerCase().includes(q) ||
      project.description.toLowerCase().includes(q) ||
      project.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  const isFiltered = Boolean(q) || statusFilter !== "all";
  const coverUrl = editing?.cover?.url?.trim() ?? "";
  const invalidCover = Boolean(coverUrl) && !isCloudinaryImageUrl(coverUrl);

  function addTagsFromInput(raw: string) {
    if (!editing) return;
    const nextTags = raw
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    if (nextTags.length === 0) return;
    const existing = editing.tags ?? [];
    const merged = [...existing];
    for (const tag of nextTags) {
      if (!merged.some((t) => t.toLowerCase() === tag.toLowerCase())) {
        merged.push(tag);
      }
    }
    onEdit({ ...editing, tags: merged });
    setTempTag("");
  }

  return (
    <section className="admin-content-card" aria-labelledby="projects-heading">
      <div className="admin-section-header">
        <div>
          <h2 id="projects-heading" className="display">
            Projects &amp; Work
          </h2>
          <p>
            Add new projects, update screenshots, manage tags, or reorder case
            studies.
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => {
            setTempTag("");
            onEdit(createEmptyProject());
          }}
          className="button button-primary"
        >
          <Plus size={16} aria-hidden="true" /> Add Project
        </button>
      </div>

      <CollectionToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search projects by title, category, or tag…"
        searchLabel="Search projects"
        filters={[
          { id: "all", label: "All", count: projects.length },
          { id: "published", label: "Published", count: publishedCount },
          { id: "draft", label: "Draft", count: draftCount },
          { id: "featured", label: "Featured", count: featuredCount },
        ]}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
        totalCount={projects.length}
        filteredCount={filtered.length}
        itemNoun="projects"
      />

      <SortableList
        collection="projects"
        items={filtered}
        disabled={loading || isFiltered}
        isFiltered={isFiltered}
        onClearFilters={() => {
          setSearchQuery("");
          setStatusFilter("all");
        }}
        onChange={onReorder}
        onNotify={onNotify}
        renderItem={(project) => (
          <article className="timeline-card admin-item-card">
            <div className="admin-item-main">
              {project.cover?.url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={project.cover.url}
                  alt={project.cover.alt || project.title}
                  className="admin-item-thumb"
                  loading="lazy"
                  decoding="async"
                />
              )}
              <div className="admin-item-body">
                <div className="admin-item-title-row">
                  <h3 className="admin-item-title">{project.title}</h3>
                  <span
                    className={`admin-badge ${
                      project.isPublished
                        ? "admin-badge-published"
                        : "admin-badge-draft"
                    }`}
                  >
                    {project.isPublished ? "Published" : "Draft"}
                  </span>
                  {project.featured && (
                    <span className="admin-badge admin-badge-featured">
                      Featured
                    </span>
                  )}
                </div>
                <p className="admin-item-meta">
                  {project.category} · {project.year}
                  {project.gallery?.length
                    ? ` · ${project.gallery.length} screenshot${project.gallery.length === 1 ? "" : "s"}`
                    : ""}
                </p>
                {project.tags?.length > 0 && (
                  <div className="admin-item-tags">
                    {project.tags.slice(0, 5).map((tag) => (
                      <span key={tag} className="tag-pill">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="admin-item-actions">
              <button
                type="button"
                className="tag-pill"
                data-tone="published"
                aria-pressed={project.isPublished}
                disabled={loading}
                onClick={() =>
                  onToggleField(project.id, "isPublished", project.isPublished)
                }
              >
                {project.isPublished ? (
                  <Eye size={14} aria-hidden="true" />
                ) : (
                  <EyeOff size={14} aria-hidden="true" />
                )}
                {project.isPublished ? "Published" : "Draft"}
              </button>
              <button
                type="button"
                className="tag-pill"
                aria-pressed={project.featured}
                disabled={loading}
                onClick={() =>
                  onToggleField(project.id, "featured", project.featured)
                }
              >
                {project.featured ? (
                  <Star size={14} aria-hidden="true" />
                ) : (
                  <StarOff size={14} aria-hidden="true" />
                )}
                {project.featured ? "Featured" : "Standard"}
              </button>
              <button
                type="button"
                className="button button-secondary"
                disabled={loading}
                onClick={() => {
                  setTempTag("");
                  onEdit(project);
                }}
              >
                <Edit3 size={15} aria-hidden="true" /> Edit
              </button>
              <button
                type="button"
                className="button button-danger"
                disabled={loading}
                onClick={() => onDelete(project.id, project.title)}
              >
                <Trash2 size={15} aria-hidden="true" /> Delete
              </button>
            </div>
          </article>
        )}
      />

      {editing && (
        <EditorDialog
          title={editing.id ? "Edit Project" : "Add Project"}
          onClose={onCloseEdit}
          busy={loading || uploading}
        >
          {formError && (
            <p role="alert" className="admin-inline-error mb-4">
              {formError}
            </p>
          )}
          <form
            className="admin-form-grid"
            onSubmit={async (event) => {
              event.preventDefault();
              if (uploading || invalidCover) return;
              const isNew = !editing.id;
              const success = await onSave(editing, isNew);
              if (success) onEdit(null);
            }}
            aria-busy={loading || uploading}
          >
            <fieldset disabled={loading} className="contents">
              <div>
                <label className="form-label" htmlFor="project-title">
                  Project Title
                </label>
                <input
                  id="project-title"
                  value={editing.title || ""}
                  onChange={(event) => {
                    const title = event.target.value;
                    const slug = title
                      .toLowerCase()
                      .trim()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/^-|-$/g, "");
                    onEdit({
                      ...editing,
                      title,
                      ...(!editing.id ? { slug } : {}),
                    });
                  }}
                  className="form-input"
                  required
                />
              </div>

              <div className="admin-form-grid-2">
                <div>
                  <label className="form-label" htmlFor="project-slug">
                    URL Slug
                  </label>
                  <input
                    id="project-slug"
                    value={editing.slug || ""}
                    onChange={(event) =>
                      onEdit({ ...editing, slug: event.target.value })
                    }
                    className="form-input"
                    required
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="project-category">
                    Category
                  </label>
                  <input
                    id="project-category"
                    value={editing.category || ""}
                    onChange={(event) =>
                      onEdit({ ...editing, category: event.target.value })
                    }
                    className="form-input"
                    required
                  />
                </div>
              </div>

              <div className="admin-form-grid-2">
                <div>
                  <label className="form-label" htmlFor="project-year">
                    Year
                  </label>
                  <input
                    id="project-year"
                    value={editing.year || ""}
                    onChange={(event) =>
                      onEdit({ ...editing, year: event.target.value })
                    }
                    placeholder="2026"
                    className="form-input"
                    required
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="project-cover-alt">
                    Cover Image Alt Text
                  </label>
                  <input
                    id="project-cover-alt"
                    value={editing.cover?.alt || ""}
                    onChange={(event) =>
                      onEdit({
                        ...editing,
                        cover: {
                          ...(editing.cover ?? { url: "", alt: "" }),
                          alt: event.target.value,
                        },
                      })
                    }
                    placeholder="Describe the cover image"
                    className="form-input"
                  />
                </div>
              </div>

              <div>
                <label className="form-label" htmlFor="project-description">
                  Description
                </label>
                <textarea
                  id="project-description"
                  value={editing.description || ""}
                  onChange={(event) =>
                    onEdit({ ...editing, description: event.target.value })
                  }
                  className="form-textarea"
                  rows={3}
                  required
                />
              </div>

              <div>
                <label className="form-label" htmlFor="project-cover-url">
                  Cover Image Cloudinary Link
                </label>
                <input
                  id="project-cover-url"
                  type="url"
                  value={editing.cover?.url || ""}
                  onChange={(event) =>
                    onEdit({
                      ...editing,
                      cover: {
                        ...(editing.cover ?? { url: "", alt: "" }),
                        url: event.target.value,
                      },
                    })
                  }
                  placeholder="https://res.cloudinary.com/your-cloud/image/upload/..."
                  className="form-input"
                  aria-invalid={invalidCover}
                  required
                />
                {invalidCover && (
                  <p className="form-error-text mt-1" role="alert">
                    Enter a valid HTTPS Cloudinary image URL.
                  </p>
                )}
                <MediaPicker
                  section="projects"
                  disabled={loading}
                  onUploadingChange={onUploadingChange}
                  onSelect={(asset) =>
                    onEdit({
                      ...editing,
                      cover: {
                        ...asset,
                        alt: editing.cover?.alt || asset.alt || "",
                      },
                    })
                  }
                />
              </div>

              <ProjectScreenshotsEditor
                assets={editing.gallery ?? []}
                onUploadingChange={onUploadingChange}
                onChange={(gallery) => onEdit({ ...editing, gallery })}
              />

              <div className="admin-form-grid-2">
                <div>
                  <label className="form-label" htmlFor="project-live-url">
                    Live URL <span className="form-label-optional">Optional</span>
                  </label>
                  <input
                    id="project-live-url"
                    type="url"
                    value={editing.liveUrl || ""}
                    onChange={(event) =>
                      onEdit({ ...editing, liveUrl: event.target.value })
                    }
                    placeholder="https://..."
                    className="form-input"
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="project-github-url">
                    GitHub URL{" "}
                    <span className="form-label-optional">Optional</span>
                  </label>
                  <input
                    id="project-github-url"
                    type="url"
                    value={editing.githubUrl || ""}
                    onChange={(event) =>
                      onEdit({ ...editing, githubUrl: event.target.value })
                    }
                    placeholder="https://github.com/..."
                    className="form-input"
                  />
                </div>
              </div>

              <div>
                <label className="form-label" htmlFor="project-demo-url">
                  Demo Video Cloudinary URL{" "}
                  <span className="form-label-optional">Optional</span>
                </label>
                <input
                  id="project-demo-url"
                  type="url"
                  value={editing.demoUrl || ""}
                  onChange={(event) =>
                    onEdit({ ...editing, demoUrl: event.target.value })
                  }
                  placeholder="https://res.cloudinary.com/.../video/upload/...mp4"
                  className="form-input"
                />
              </div>

              <div>
                <label className="form-label" htmlFor="project-tags-input">
                  Technologies / Tags
                </label>
                <div className="admin-inline-row">
                  <input
                    id="project-tags-input"
                    value={tempTag}
                    onChange={(event) => setTempTag(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === ",") {
                        event.preventDefault();
                        addTagsFromInput(tempTag);
                      }
                    }}
                    placeholder="Add tag and press Enter or comma…"
                    className="form-input"
                  />
                  <button
                    type="button"
                    className="button button-secondary"
                    disabled={!tempTag.trim()}
                    onClick={() => addTagsFromInput(tempTag)}
                  >
                    <Plus size={15} aria-hidden="true" /> Add Tag
                  </button>
                </div>
                {(editing.tags?.length ?? 0) > 0 && (
                  <div className="admin-tag-list">
                    {(editing.tags ?? []).map((tag) => (
                      <span key={tag} className="admin-tag-chip">
                        <span>{tag}</span>
                        <button
                          type="button"
                          className="admin-tag-chip-remove"
                          aria-label={`Remove tag ${tag}`}
                          onClick={() =>
                            onEdit({
                              ...editing,
                              tags: (editing.tags ?? []).filter(
                                (item) => item !== tag,
                              ),
                            })
                          }
                        >
                          <X size={14} aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="admin-inline-row">
                <label className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={editing.isPublished !== false}
                    onChange={(event) =>
                      onEdit({ ...editing, isPublished: event.target.checked })
                    }
                  />
                  Published on portfolio
                </label>
                <label className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.featured)}
                    onChange={(event) =>
                      onEdit({ ...editing, featured: event.target.checked })
                    }
                  />
                  Featured project
                </label>
              </div>

              <div className="admin-modal-actions">
                <button
                  type="button"
                  onClick={onCloseEdit}
                  disabled={loading || uploading}
                  className="button button-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || uploading || invalidCover}
                  className="button button-primary"
                >
                  {loading ? (
                    <LoaderCircle
                      size={16}
                      className="admin-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Check size={16} aria-hidden="true" />
                  )}
                  {loading ? "Saving…" : "Save Project"}
                </button>
              </div>
            </fieldset>
          </form>
        </EditorDialog>
      )}
    </section>
  );
}
