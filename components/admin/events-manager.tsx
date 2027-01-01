"use client";

import { useState } from "react";
import { Edit3, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import CollectionToolbar from "./collection-toolbar";
import EventEditor from "./event-editor";
import SortableList from "./sortable-list";
import type { CommunityEvent } from "@/lib/validators/schemas";

export function createEmptyEvent(): Partial<CommunityEvent> {
  return {
    title: "",
    date: "",
    venue: "",
    description: "",
    status: "upcoming",
    attendees: 0,
    link: "",
    isPublished: true,
  };
}

export default function EventsManager({
  events,
  loading,
  editing,
  onEdit,
  onCloseEdit,
  onSave,
  onDelete,
  onToggleField,
  onReorder,
  onNotify,
}: {
  events: CommunityEvent[];
  loading: boolean;
  editing: Partial<CommunityEvent> | null;
  onEdit: (item: Partial<CommunityEvent> | null) => void;
  onCloseEdit: () => void;
  onSave: (item: Partial<CommunityEvent>, isNew: boolean) => Promise<boolean>;
  onDelete: (id: string, name: string) => void;
  onToggleField: (id: string, field: string, currentValue: boolean) => void;
  onReorder: (items: CommunityEvent[]) => void;
  onNotify: (message: string, type: "success" | "error") => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const q = searchQuery.trim().toLowerCase();
  const publishedCount = events.filter((e) => e.isPublished).length;
  const draftCount = events.length - publishedCount;
  const upcomingCount = events.filter((e) => e.status === "upcoming").length;
  const pastCount = events.filter((e) => e.status === "past").length;

  const filtered = events.filter((ev) => {
    if (statusFilter === "published" && !ev.isPublished) return false;
    if (statusFilter === "draft" && ev.isPublished) return false;
    if (statusFilter === "upcoming" && ev.status !== "upcoming") return false;
    if (statusFilter === "past" && ev.status !== "past") return false;
    if (!q) return true;
    return (
      ev.title.toLowerCase().includes(q) ||
      ev.venue.toLowerCase().includes(q) ||
      ev.date.toLowerCase().includes(q) ||
      (ev.category ?? "").toLowerCase().includes(q) ||
      ev.description.toLowerCase().includes(q)
    );
  });

  const isFiltered = Boolean(q) || statusFilter !== "all";

  return (
    <section className="admin-content-card" aria-labelledby="events-heading">
      <div className="admin-section-header">
        <div>
          <h2 id="events-heading" className="display">
            Community Events — HackShastra
          </h2>
          <p>
            Manage HackShastra events, posters, dates, and archive order.
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => onEdit(createEmptyEvent())}
          className="button button-primary"
        >
          <Plus size={16} aria-hidden="true" /> Add Event
        </button>
      </div>

      <CollectionToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search events by title, venue, date, or type…"
        searchLabel="Search community events"
        filters={[
          { id: "all", label: "All", count: events.length },
          { id: "published", label: "Published", count: publishedCount },
          { id: "draft", label: "Draft", count: draftCount },
          { id: "upcoming", label: "Upcoming", count: upcomingCount },
          { id: "past", label: "Past", count: pastCount },
        ]}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
        totalCount={events.length}
        filteredCount={filtered.length}
        itemNoun="events"
      />

      <SortableList
        collection="events"
        items={filtered}
        disabled={loading || isFiltered}
        isFiltered={isFiltered}
        onClearFilters={() => {
          setSearchQuery("");
          setStatusFilter("all");
        }}
        onChange={onReorder}
        onNotify={onNotify}
        renderItem={(ev) => (
          <article className="timeline-card admin-item-card">
            <div className="admin-item-main">
              {ev.image?.url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={ev.image.url}
                  alt={ev.image.alt || ev.title}
                  className="admin-item-thumb"
                  loading="lazy"
                  decoding="async"
                />
              )}
              <div className="admin-item-body">
                <div className="admin-item-title-row">
                  <h3 className="admin-item-title">{ev.title}</h3>
                  <span
                    className={`admin-badge ${
                      ev.isPublished
                        ? "admin-badge-published"
                        : "admin-badge-draft"
                    }`}
                  >
                    {ev.isPublished ? "Published" : "Draft"}
                  </span>
                  <span
                    className={`admin-badge ${
                      ev.status === "upcoming"
                        ? "admin-badge-upcoming"
                        : ""
                    }`}
                  >
                    {ev.status === "upcoming" ? "Upcoming" : "Past"}
                  </span>
                </div>
                <p className="admin-item-meta">
                  {ev.displayDate || ev.date}
                  {ev.venue ? ` · ${ev.venue}` : ""}
                  {ev.category ? ` · ${ev.category}` : ""}
                </p>
              </div>
            </div>

            <div className="admin-item-actions">
              <button
                type="button"
                className="tag-pill"
                data-tone="published"
                aria-pressed={ev.isPublished}
                disabled={loading}
                onClick={() =>
                  onToggleField(ev.id, "isPublished", ev.isPublished)
                }
              >
                {ev.isPublished ? (
                  <Eye size={14} aria-hidden="true" />
                ) : (
                  <EyeOff size={14} aria-hidden="true" />
                )}
                {ev.isPublished ? "Published" : "Draft"}
              </button>
              <button
                type="button"
                className="button button-secondary"
                disabled={loading}
                onClick={() => onEdit(ev)}
              >
                <Edit3 size={15} aria-hidden="true" /> Edit
              </button>
              <button
                type="button"
                className="button button-danger"
                disabled={loading}
                onClick={() => onDelete(ev.id, ev.title)}
              >
                <Trash2 size={15} aria-hidden="true" /> Delete
              </button>
            </div>
          </article>
        )}
      />

      {editing && (
        <EventEditor
          value={editing}
          onChange={onEdit}
          onClose={onCloseEdit}
          saving={loading}
          onSave={async () => {
            const isNew = !editing.id;
            const success = await onSave(editing, isNew);
            if (!success) throw new Error("Save failed");
            onEdit(null);
          }}
        />
      )}
    </section>
  );
}
