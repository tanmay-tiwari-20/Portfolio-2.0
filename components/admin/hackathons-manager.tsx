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
} from "lucide-react";
import CollectionToolbar from "./collection-toolbar";
import EditorDialog from "./editor-dialog";
import MediaPicker from "./media-picker";
import SortableList from "./sortable-list";
import { isCloudinaryImageUrl } from "@/lib/cloudinary/image-url";
import type { Hackathon } from "@/lib/validators/schemas";

export function createEmptyHackathon(): Partial<Hackathon> {
  return {
    name: "",
    role: "Judge",
    date: String(new Date().getFullYear()),
    organizer: "",
    description: "",
    teams: 0,
    link: "",
    iconUrl: "",
    isPublished: true,
  };
}

export default function HackathonsManager({
  hackathons,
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
  hackathons: Hackathon[];
  loading: boolean;
  formError: string;
  editing: Partial<Hackathon> | null;
  onEdit: (item: Partial<Hackathon> | null) => void;
  onCloseEdit: () => void;
  onSave: (item: Partial<Hackathon>, isNew: boolean) => Promise<boolean>;
  onDelete: (id: string, name: string) => void;
  onToggleField: (id: string, field: string, currentValue: boolean) => void;
  onReorder: (items: Hackathon[]) => void;
  onNotify: (message: string, type: "success" | "error") => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [uploading, setUploading] = useState(false);

  const q = searchQuery.trim().toLowerCase();
  const publishedCount = hackathons.filter((h) => h.isPublished).length;
  const draftCount = hackathons.length - publishedCount;

  const filtered = hackathons.filter((item) => {
    if (statusFilter === "published" && !item.isPublished) return false;
    if (statusFilter === "draft" && item.isPublished) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.organizer.toLowerCase().includes(q) ||
      item.role.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q)
    );
  });

  const isFiltered = Boolean(q) || statusFilter !== "all";
  const trimmedIcon = editing?.iconUrl?.trim() ?? "";
  const invalidIcon = Boolean(trimmedIcon) && !isCloudinaryImageUrl(trimmedIcon);

  return (
    <section
      className="admin-content-card"
      aria-labelledby="hackathons-heading"
    >
      <div className="admin-section-header">
        <div>
          <h2 id="hackathons-heading" className="display">
            Hackathons &amp; Mentoring
          </h2>
          <p>
            Track judging, mentoring, and organizing appearances across
            hackathons.
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => onEdit(createEmptyHackathon())}
          className="button button-primary"
        >
          <Plus size={16} aria-hidden="true" /> Add Hackathon
        </button>
      </div>

      <CollectionToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search hackathons by name, organizer, or role…"
        searchLabel="Search hackathons"
        filters={[
          { id: "all", label: "All", count: hackathons.length },
          { id: "published", label: "Published", count: publishedCount },
          { id: "draft", label: "Draft", count: draftCount },
        ]}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
        totalCount={hackathons.length}
        filteredCount={filtered.length}
        itemNoun="hackathons"
      />

      <SortableList
        collection="hackathons"
        items={filtered}
        disabled={loading || isFiltered}
        isFiltered={isFiltered}
        onClearFilters={() => {
          setSearchQuery("");
          setStatusFilter("all");
        }}
        onChange={onReorder}
        onNotify={onNotify}
        renderItem={(hackathon) => (
          <article className="timeline-card admin-item-card">
            <div className="admin-item-main">
              {hackathon.iconUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={hackathon.iconUrl}
                  alt={`${hackathon.name} logo`}
                  className="admin-item-thumb"
                  loading="lazy"
                  decoding="async"
                />
              )}
              <div className="admin-item-body">
                <div className="admin-item-title-row">
                  <h3 className="admin-item-title">{hackathon.name}</h3>
                  <span
                    className={`admin-badge ${
                      hackathon.isPublished
                        ? "admin-badge-published"
                        : "admin-badge-draft"
                    }`}
                  >
                    {hackathon.isPublished ? "Published" : "Draft"}
                  </span>
                  <span className="admin-badge admin-badge-featured">
                    {hackathon.role}
                  </span>
                </div>
                <p className="admin-item-meta">
                  {hackathon.organizer} · {hackathon.date}
                  {hackathon.teams ? ` · ${hackathon.teams} teams` : ""}
                </p>
              </div>
            </div>

            <div className="admin-item-actions">
              <button
                type="button"
                className="tag-pill"
                data-tone="published"
                aria-pressed={hackathon.isPublished}
                disabled={loading}
                onClick={() =>
                  onToggleField(
                    hackathon.id,
                    "isPublished",
                    hackathon.isPublished,
                  )
                }
              >
                {hackathon.isPublished ? (
                  <Eye size={14} aria-hidden="true" />
                ) : (
                  <EyeOff size={14} aria-hidden="true" />
                )}
                {hackathon.isPublished ? "Published" : "Draft"}
              </button>
              <button
                type="button"
                className="button button-secondary"
                disabled={loading}
                onClick={() => onEdit(hackathon)}
              >
                <Edit3 size={15} aria-hidden="true" /> Edit
              </button>
              <button
                type="button"
                className="button button-danger"
                disabled={loading}
                onClick={() => onDelete(hackathon.id, hackathon.name)}
              >
                <Trash2 size={15} aria-hidden="true" /> Delete
              </button>
            </div>
          </article>
        )}
      />

      {editing && (
        <EditorDialog
          title={editing.id ? "Edit Hackathon" : "Add Hackathon"}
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
              if (uploading || invalidIcon) return;
              const isNew = !editing.id;
              const success = await onSave(editing, isNew);
              if (success) onEdit(null);
            }}
            aria-busy={loading || uploading}
          >
            <fieldset disabled={loading} className="contents">
              <div>
                <label className="form-label" htmlFor="hack-name">
                  Hackathon Name
                </label>
                <input
                  id="hack-name"
                  value={editing.name || ""}
                  onChange={(event) =>
                    onEdit({ ...editing, name: event.target.value })
                  }
                  className="form-input"
                  required
                />
              </div>

              <div className="admin-form-grid-2">
                <div>
                  <label className="form-label" htmlFor="hack-role">
                    Your Role
                  </label>
                  <select
                    id="hack-role"
                    value={editing.role || "Judge"}
                    onChange={(event) =>
                      onEdit({
                        ...editing,
                        role: event.target.value as Hackathon["role"],
                      })
                    }
                    className="form-select"
                  >
                    <option value="Judge">Judge</option>
                    <option value="Mentor">Mentor</option>
                    <option value="Organizer">Organizer</option>
                  </select>
                </div>
                <div>
                  <label className="form-label" htmlFor="hack-date">
                    Date / Year
                  </label>
                  <input
                    id="hack-date"
                    value={editing.date || ""}
                    onChange={(event) =>
                      onEdit({ ...editing, date: event.target.value })
                    }
                    placeholder="Oct 2025"
                    className="form-input"
                    required
                  />
                </div>
              </div>

              <div className="admin-form-grid-2">
                <div>
                  <label className="form-label" htmlFor="hack-organizer">
                    Organizer
                  </label>
                  <input
                    id="hack-organizer"
                    value={editing.organizer || ""}
                    onChange={(event) =>
                      onEdit({ ...editing, organizer: event.target.value })
                    }
                    className="form-input"
                    required
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="hack-teams">
                    Teams Evaluated / Mentored
                  </label>
                  <input
                    id="hack-teams"
                    type="number"
                    min={0}
                    value={editing.teams ?? 0}
                    onChange={(event) =>
                      onEdit({
                        ...editing,
                        teams: Number(event.target.value) || 0,
                      })
                    }
                    className="form-input"
                  />
                </div>
              </div>

              <div>
                <label className="form-label" htmlFor="hack-description">
                  Description
                </label>
                <textarea
                  id="hack-description"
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
                <label className="form-label" htmlFor="hack-link">
                  Event Link <span className="form-label-optional">Optional</span>
                </label>
                <input
                  id="hack-link"
                  type="url"
                  value={editing.link || ""}
                  onChange={(event) =>
                    onEdit({ ...editing, link: event.target.value })
                  }
                  placeholder="https://..."
                  className="form-input"
                />
              </div>

              <div>
                <label className="form-label" htmlFor="hack-icon-url">
                  Hackathon Icon Cloudinary URL{" "}
                  <span className="form-label-optional">Optional</span>
                </label>
                <input
                  id="hack-icon-url"
                  type="url"
                  value={editing.iconUrl || ""}
                  onChange={(event) =>
                    onEdit({ ...editing, iconUrl: event.target.value })
                  }
                  placeholder="https://res.cloudinary.com/.../image/upload/..."
                  className="form-input"
                  aria-invalid={invalidIcon}
                />
                {invalidIcon && (
                  <p className="form-error-text mt-1" role="alert">
                    Enter a valid HTTPS Cloudinary image URL.
                  </p>
                )}
                <MediaPicker
                  section="hackathons"
                  disabled={loading}
                  onUploadingChange={setUploading}
                  onSelect={(asset) =>
                    onEdit({ ...editing, iconUrl: asset.url })
                  }
                />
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
                  disabled={loading || uploading}
                  className="button button-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || uploading || invalidIcon}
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
                  {loading ? "Saving…" : "Save Hackathon"}
                </button>
              </div>
            </fieldset>
          </form>
        </EditorDialog>
      )}
    </section>
  );
}
