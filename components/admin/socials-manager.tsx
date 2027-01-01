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
import SortableList from "./sortable-list";
import type { SocialLink } from "@/lib/validators/schemas";

export function createEmptySocial(): Partial<SocialLink> {
  return {
    label: "",
    handle: "",
    href: "",
    icon: "globe",
    isPublished: true,
  };
}

export default function SocialsManager({
  socials,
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
  socials: SocialLink[];
  loading: boolean;
  formError: string;
  editing: Partial<SocialLink> | null;
  onEdit: (item: Partial<SocialLink> | null) => void;
  onCloseEdit: () => void;
  onSave: (item: Partial<SocialLink>, isNew: boolean) => Promise<boolean>;
  onDelete: (id: string, name: string) => void;
  onToggleField: (id: string, field: string, currentValue: boolean) => void;
  onReorder: (items: SocialLink[]) => void;
  onNotify: (message: string, type: "success" | "error") => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const q = searchQuery.trim().toLowerCase();
  const publishedCount = socials.filter((s) => s.isPublished).length;
  const draftCount = socials.length - publishedCount;

  const filtered = socials.filter((item) => {
    if (statusFilter === "published" && !item.isPublished) return false;
    if (statusFilter === "draft" && item.isPublished) return false;
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) ||
      item.handle.toLowerCase().includes(q) ||
      item.href.toLowerCase().includes(q)
    );
  });

  const isFiltered = Boolean(q) || statusFilter !== "all";

  return (
    <section className="admin-content-card" aria-labelledby="socials-heading">
      <div className="admin-section-header">
        <div>
          <h2 id="socials-heading" className="display">
            Social Links
          </h2>
          <p>
            Manage the social profiles shown on your Contact page and footer.
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => onEdit(createEmptySocial())}
          className="button button-primary"
        >
          <Plus size={16} aria-hidden="true" /> Add Social Link
        </button>
      </div>

      <CollectionToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search social links by platform, handle, or URL…"
        searchLabel="Search social links"
        filters={[
          { id: "all", label: "All", count: socials.length },
          { id: "published", label: "Published", count: publishedCount },
          { id: "draft", label: "Draft", count: draftCount },
        ]}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
        totalCount={socials.length}
        filteredCount={filtered.length}
        itemNoun="social links"
      />

      <SortableList
        collection="socials"
        items={filtered}
        disabled={loading || isFiltered}
        isFiltered={isFiltered}
        onClearFilters={() => {
          setSearchQuery("");
          setStatusFilter("all");
        }}
        onChange={onReorder}
        onNotify={onNotify}
        renderItem={(social) => (
          <article className="timeline-card admin-item-card">
            <div className="admin-item-main">
              <div className="admin-item-body">
                <div className="admin-item-title-row">
                  <h3 className="admin-item-title">{social.label}</h3>
                  <span
                    className={`admin-badge ${
                      social.isPublished
                        ? "admin-badge-published"
                        : "admin-badge-draft"
                    }`}
                  >
                    {social.isPublished ? "Published" : "Draft"}
                  </span>
                </div>
                <p className="admin-item-meta">
                  {social.handle} · {social.href}
                </p>
              </div>
            </div>

            <div className="admin-item-actions">
              <button
                type="button"
                className="tag-pill"
                data-tone="published"
                aria-pressed={social.isPublished}
                disabled={loading}
                onClick={() =>
                  onToggleField(social.id, "isPublished", social.isPublished)
                }
              >
                {social.isPublished ? (
                  <Eye size={14} aria-hidden="true" />
                ) : (
                  <EyeOff size={14} aria-hidden="true" />
                )}
                {social.isPublished ? "Published" : "Draft"}
              </button>
              <button
                type="button"
                className="button button-secondary"
                disabled={loading}
                onClick={() => onEdit(social)}
              >
                <Edit3 size={15} aria-hidden="true" /> Edit
              </button>
              <button
                type="button"
                className="button button-danger"
                disabled={loading}
                onClick={() => onDelete(social.id, social.label)}
              >
                <Trash2 size={15} aria-hidden="true" /> Delete
              </button>
            </div>
          </article>
        )}
      />

      {editing && (
        <EditorDialog
          title={editing.id ? "Edit Social Link" : "Add Social Link"}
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
              const success = await onSave(editing, isNew);
              if (success) onEdit(null);
            }}
            aria-busy={loading}
          >
            <fieldset disabled={loading} className="contents">
              <div className="admin-form-grid-2">
                <div>
                  <label className="form-label" htmlFor="social-label">
                    Platform Label
                  </label>
                  <input
                    id="social-label"
                    value={editing.label || ""}
                    onChange={(event) =>
                      onEdit({ ...editing, label: event.target.value })
                    }
                    placeholder="GitHub"
                    className="form-input"
                    required
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="social-handle">
                    Handle / Username
                  </label>
                  <input
                    id="social-handle"
                    value={editing.handle || ""}
                    onChange={(event) =>
                      onEdit({ ...editing, handle: event.target.value })
                    }
                    placeholder="@takneekitanmay"
                    className="form-input"
                    required
                  />
                </div>
              </div>

              <div className="admin-form-grid-2">
                <div>
                  <label className="form-label" htmlFor="social-href">
                    Full Profile Link URL
                  </label>
                  <input
                    id="social-href"
                    type="url"
                    value={editing.href || ""}
                    onChange={(event) =>
                      onEdit({ ...editing, href: event.target.value })
                    }
                    placeholder="https://github.com/..."
                    pattern="https://.*"
                    className="form-input"
                    required
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="social-icon">
                    Icon Key
                  </label>
                  <select
                    id="social-icon"
                    value={editing.icon || "globe"}
                    onChange={(event) =>
                      onEdit({ ...editing, icon: event.target.value })
                    }
                    className="form-select"
                  >
                    <option value="github">GitHub</option>
                    <option value="linkedin">LinkedIn</option>
                    <option value="twitter">X / Twitter</option>
                    <option value="instagram">Instagram</option>
                    <option value="youtube">YouTube</option>
                    <option value="mail">Email</option>
                    <option value="globe">Website / Globe</option>
                  </select>
                </div>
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
                  {loading ? "Saving…" : "Save Social Link"}
                </button>
              </div>
            </fieldset>
          </form>
        </EditorDialog>
      )}
    </section>
  );
}
