"use client";

import { useState } from "react";
import {
  Check,
  Edit3,
  Eye,
  EyeOff,
  LoaderCircle,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import CollectionToolbar from "./collection-toolbar";
import EditorDialog from "./editor-dialog";
import SortableList from "./sortable-list";
import type { Experience } from "@/lib/validators/schemas";

export function createEmptyExperience(): Partial<Experience> {
  return {
    role: "",
    company: "",
    period: "2026 — Present",
    location: "New Delhi, India",
    description: "",
    achievements: [],
    tech: [],
    isPublished: true,
  };
}

export default function ExperienceManager({
  experiences,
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
}: {
  experiences: Experience[];
  loading: boolean;
  formError: string;
  editing: Partial<Experience> | null;
  onEdit: (item: Partial<Experience> | null) => void;
  onCloseEdit: () => void;
  onSave: (item: Partial<Experience>, isNew: boolean) => Promise<boolean>;
  onDelete: (id: string, name: string) => void;
  onToggleField: (id: string, field: string, currentValue: boolean) => void;
  onReorder: (items: Experience[]) => void;
  onNotify: (message: string, type: "success" | "error") => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [tempTag, setTempTag] = useState("");
  const [tempAchievement, setTempAchievement] = useState("");

  const q = searchQuery.trim().toLowerCase();
  const publishedCount = experiences.filter((e) => e.isPublished).length;
  const draftCount = experiences.length - publishedCount;

  const filtered = experiences.filter((item) => {
    if (statusFilter === "published" && !item.isPublished) return false;
    if (statusFilter === "draft" && item.isPublished) return false;
    if (!q) return true;
    return (
      item.role.toLowerCase().includes(q) ||
      item.company.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.tech.some((t) => t.toLowerCase().includes(q))
    );
  });

  const isFiltered = Boolean(q) || statusFilter !== "all";

  function addTechTags(raw: string) {
    if (!editing) return;
    const next = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!next.length) return;
    const existing = editing.tech ?? [];
    const merged = [...existing];
    for (const tag of next) {
      if (!merged.some((t) => t.toLowerCase() === tag.toLowerCase())) {
        merged.push(tag);
      }
    }
    onEdit({ ...editing, tech: merged });
    setTempTag("");
  }

  function addAchievement() {
    if (!editing) return;
    const trimmed = tempAchievement.trim();
    if (!trimmed) return;
    onEdit({
      ...editing,
      achievements: [...(editing.achievements ?? []), trimmed],
    });
    setTempAchievement("");
  }

  return (
    <section
      className="admin-content-card"
      aria-labelledby="experience-heading"
    >
      <div className="admin-section-header">
        <div>
          <h2 id="experience-heading" className="display">
            Experience Timeline
          </h2>
          <p>
            Manage roles, key achievements, tech stack, and timeline ordering.
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => {
            setTempTag("");
            setTempAchievement("");
            onEdit(createEmptyExperience());
          }}
          className="button button-primary"
        >
          <Plus size={16} aria-hidden="true" /> Add Experience
        </button>
      </div>

      <CollectionToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search roles, companies, or skills…"
        searchLabel="Search experience"
        filters={[
          { id: "all", label: "All", count: experiences.length },
          { id: "published", label: "Published", count: publishedCount },
          { id: "draft", label: "Draft", count: draftCount },
        ]}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
        totalCount={experiences.length}
        filteredCount={filtered.length}
        itemNoun="roles"
      />

      <SortableList
        collection="experiences"
        items={filtered}
        disabled={loading || isFiltered}
        isFiltered={isFiltered}
        onClearFilters={() => {
          setSearchQuery("");
          setStatusFilter("all");
        }}
        onChange={onReorder}
        onNotify={onNotify}
        renderItem={(exp) => (
          <article className="timeline-card admin-item-card">
            <div className="admin-item-main">
              <div className="admin-item-body">
                <div className="admin-item-title-row">
                  <h3 className="admin-item-title">{exp.role}</h3>
                  <span
                    className={`admin-badge ${
                      exp.isPublished
                        ? "admin-badge-published"
                        : "admin-badge-draft"
                    }`}
                  >
                    {exp.isPublished ? "Published" : "Draft"}
                  </span>
                </div>
                <p className="admin-item-meta">
                  {exp.company} · {exp.period} · {exp.location}
                </p>
                {exp.tech?.length > 0 && (
                  <div className="admin-item-tags">
                    {exp.tech.slice(0, 6).map((item) => (
                      <span key={item} className="tag-pill">
                        {item}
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
                aria-pressed={exp.isPublished}
                disabled={loading}
                onClick={() =>
                  onToggleField(exp.id, "isPublished", exp.isPublished)
                }
              >
                {exp.isPublished ? (
                  <Eye size={14} aria-hidden="true" />
                ) : (
                  <EyeOff size={14} aria-hidden="true" />
                )}
                {exp.isPublished ? "Published" : "Draft"}
              </button>
              <button
                type="button"
                className="button button-secondary"
                disabled={loading}
                onClick={() => {
                  setTempTag("");
                  setTempAchievement("");
                  onEdit(exp);
                }}
              >
                <Edit3 size={15} aria-hidden="true" /> Edit
              </button>
              <button
                type="button"
                className="button button-danger"
                disabled={loading}
                onClick={() =>
                  onDelete(exp.id, `${exp.role} at ${exp.company}`)
                }
              >
                <Trash2 size={15} aria-hidden="true" /> Delete
              </button>
            </div>
          </article>
        )}
      />

      {editing && (
        <EditorDialog
          title={editing.id ? "Edit Experience" : "Add Experience"}
          onClose={onCloseEdit}
          busy={loading}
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
              const isNew = !editing.id;
              const cleaned = {
                ...editing,
                achievements: (editing.achievements ?? [])
                  .map((a) => a.trim())
                  .filter(Boolean),
              };
              const success = await onSave(cleaned, isNew);
              if (success) onEdit(null);
            }}
            aria-busy={loading}
          >
            <fieldset disabled={loading} className="contents">
              <div className="admin-form-grid-2">
                <div>
                  <label className="form-label" htmlFor="exp-role">
                    Role Title
                  </label>
                  <input
                    id="exp-role"
                    value={editing.role || ""}
                    onChange={(event) =>
                      onEdit({ ...editing, role: event.target.value })
                    }
                    className="form-input"
                    required
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="exp-company">
                    Company Name
                  </label>
                  <input
                    id="exp-company"
                    value={editing.company || ""}
                    onChange={(event) =>
                      onEdit({ ...editing, company: event.target.value })
                    }
                    className="form-input"
                    required
                  />
                </div>
              </div>

              <div className="admin-form-grid-2">
                <div>
                  <label className="form-label" htmlFor="exp-period">
                    Period
                  </label>
                  <input
                    id="exp-period"
                    value={editing.period || ""}
                    onChange={(event) =>
                      onEdit({ ...editing, period: event.target.value })
                    }
                    placeholder="2025 — Present"
                    className="form-input"
                    required
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="exp-location">
                    Location
                  </label>
                  <input
                    id="exp-location"
                    value={editing.location || ""}
                    onChange={(event) =>
                      onEdit({ ...editing, location: event.target.value })
                    }
                    placeholder="New Delhi, India"
                    className="form-input"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="form-label" htmlFor="exp-description">
                  Description
                </label>
                <textarea
                  id="exp-description"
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
                <label className="form-label" htmlFor="exp-achievement-input">
                  Key Achievements
                </label>
                <div className="admin-inline-row">
                  <input
                    id="exp-achievement-input"
                    value={tempAchievement}
                    onChange={(event) => setTempAchievement(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addAchievement();
                      }
                    }}
                    placeholder="Add an achievement bullet point…"
                    className="form-input"
                  />
                  <button
                    type="button"
                    className="button button-secondary"
                    disabled={!tempAchievement.trim()}
                    onClick={addAchievement}
                  >
                    <Plus size={15} aria-hidden="true" /> Add Bullet
                  </button>
                </div>
                {(editing.achievements?.length ?? 0) > 0 && (
                  <div className="mt-3 space-y-2">
                    {(editing.achievements ?? []).map((item, index) => (
                      <div key={index} className="admin-inline-row">
                        <input
                          value={item}
                          aria-label={`Achievement ${index + 1}`}
                          onChange={(event) => {
                            const next = [...(editing.achievements ?? [])];
                            next[index] = event.target.value;
                            onEdit({ ...editing, achievements: next });
                          }}
                          className="form-input"
                        />
                        <button
                          type="button"
                          className="admin-icon-button"
                          aria-label={`Remove achievement ${index + 1}`}
                          onClick={() =>
                            onEdit({
                              ...editing,
                              achievements: (editing.achievements ?? []).filter(
                                (_, i) => i !== index,
                              ),
                            })
                          }
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="form-label" htmlFor="exp-tech-input">
                  Tech Stack
                </label>
                <div className="admin-inline-row">
                  <input
                    id="exp-tech-input"
                    value={tempTag}
                    onChange={(event) => setTempTag(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === ",") {
                        event.preventDefault();
                        addTechTags(tempTag);
                      }
                    }}
                    placeholder="Add technology and press Enter or comma…"
                    className="form-input"
                  />
                  <button
                    type="button"
                    className="button button-secondary"
                    disabled={!tempTag.trim()}
                    onClick={() => addTechTags(tempTag)}
                  >
                    <Plus size={15} aria-hidden="true" /> Add Tech
                  </button>
                </div>
                {(editing.tech?.length ?? 0) > 0 && (
                  <div className="admin-tag-list">
                    {(editing.tech ?? []).map((tech) => (
                      <span key={tech} className="admin-tag-chip">
                        <span>{tech}</span>
                        <button
                          type="button"
                          className="admin-tag-chip-remove"
                          aria-label={`Remove tech ${tech}`}
                          onClick={() =>
                            onEdit({
                              ...editing,
                              tech: (editing.tech ?? []).filter(
                                (item) => item !== tech,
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

              <div className="admin-modal-actions">
                <button
                  type="button"
                  onClick={onCloseEdit}
                  disabled={loading}
                  className="button button-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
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
                  {loading ? "Saving…" : "Save Experience"}
                </button>
              </div>
            </fieldset>
          </form>
        </EditorDialog>
      )}
    </section>
  );
}
