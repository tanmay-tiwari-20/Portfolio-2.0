"use client";

import { useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, GripVertical, RotateCcw } from "lucide-react";

type SortableItem = { id: string };

export default function SortableList<T extends SortableItem>({
  collection,
  items,
  onChange,
  onNotify,
  renderItem,
  disabled = false,
  isFiltered = false,
  onClearFilters,
}: {
  collection: string;
  items: T[];
  onChange: (items: T[]) => void;
  onNotify: (message: string, type: "success" | "error") => void;
  renderItem: (item: T, index: number) => ReactNode;
  disabled?: boolean;
  isFiltered?: boolean;
  onClearFilters?: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    index: number;
    position: "before" | "after";
  } | null>(null);
  const busy = useRef(false);
  const listRef = useRef<HTMLDivElement>(null);
  const pointerDrag = useRef<{
    pointerId: number;
    fromIndex: number;
    targetIndex: number;
  } | null>(null);

  async function move(from: number, to: number) {
    if (
      disabled ||
      busy.current ||
      from === to ||
      from < 0 ||
      from >= items.length ||
      to < 0 ||
      to >= items.length
    )
      return;
    const previous = items;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);

    busy.current = true;
    setSaving(true);
    onChange(next);
    setAnnouncement(`Moved item to position ${to + 1} of ${next.length}.`);
    try {
      const response = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collection,
          ids: next.map((row) => row.id),
          expectedIds: previous.map((row) => row.id),
        }),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new Error(error?.error || "The new order could not be saved.");
      }
      const saved = (await response.json()) as T[];
      onChange(saved);
      onNotify("Content order saved.", "success");
    } catch (error) {
      onChange(previous);
      setAnnouncement("Order could not be saved; previous order restored.");
      onNotify(
        `${error instanceof Error ? error.message : "Could not save the new order."} Your previous order was restored.`,
        "error",
      );
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  function handlePointerDown(
    event: React.PointerEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (disabled || saving || event.pointerType === "mouse") return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerDrag.current = {
      pointerId: event.pointerId,
      fromIndex: index,
      targetIndex: index,
    };
    setDragIndex(index);
    setDropTarget(null);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLButtonElement>) {
    const active = pointerDrag.current;
    if (!active || active.pointerId !== event.pointerId || !listRef.current) {
      return;
    }
    const rows = Array.from(
      listRef.current.querySelectorAll<HTMLElement>(".admin-sortable-row"),
    );
    let targetIndex = active.fromIndex;
    let position: "before" | "after" = "before";
    for (let i = 0; i < rows.length; i++) {
      const rect = rows[i].getBoundingClientRect();
      const mid = rect.top + rect.height / 2;
      if (event.clientY < mid) {
        targetIndex = i;
        position = "before";
        break;
      }
      targetIndex = i;
      position = "after";
    }
    active.targetIndex = targetIndex;
    setDropTarget(
      targetIndex === active.fromIndex ? null : { index: targetIndex, position },
    );
  }

  function handlePointerUp(event: React.PointerEvent<HTMLButtonElement>) {
    const active = pointerDrag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const { fromIndex, targetIndex } = active;
    pointerDrag.current = null;
    setDragIndex(null);
    setDropTarget(null);
    if (fromIndex !== targetIndex) {
      void move(fromIndex, targetIndex);
    }
  }

  function handlePointerCancel() {
    pointerDrag.current = null;
    setDragIndex(null);
    setDropTarget(null);
  }

  return (
    <>
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
      <div
        ref={listRef}
        className="admin-sortable-list"
        role="list"
        aria-label={`${collection} content`}
        aria-busy={saving}
      >
        {items.length === 0 && (
          <div className="admin-empty-state">
            {isFiltered ? (
              <>
                <p>No matching items found for the current search or filter.</p>
                {onClearFilters && (
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={onClearFilters}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    Clear filters
                  </button>
                )}
              </>
            ) : (
              <p>No content yet. Use the button above to add the first item.</p>
            )}
          </div>
        )}
        {items.map((item, index) => {
          const isDragging = dragIndex === index;
          const isDropBefore =
            dropTarget?.index === index && dropTarget.position === "before";
          const isDropAfter =
            dropTarget?.index === index && dropTarget.position === "after";
          const rowClass = [
            "admin-sortable-row",
            isDragging ? "is-dragging" : "",
            isDropBefore ? "is-drop-before" : "",
            isDropAfter ? "is-drop-after" : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <div
              className={rowClass}
              role="listitem"
              key={item.id}
              onDragOver={(event) => {
                if (
                  !disabled &&
                  !saving &&
                  event.dataTransfer.types.includes(
                    "application/x-portfolio-order",
                  )
                ) {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  const rect = event.currentTarget.getBoundingClientRect();
                  const position =
                    event.clientY < rect.top + rect.height / 2
                      ? "before"
                      : "after";
                  setDropTarget(
                    dragIndex === index ? null : { index, position },
                  );
                }
              }}
              onDragLeave={() => {
                if (dropTarget?.index === index) setDropTarget(null);
              }}
              onDrop={(event) => {
                event.preventDefault();
                setDragIndex(null);
                setDropTarget(null);
                try {
                  const dragged = JSON.parse(
                    event.dataTransfer.getData("application/x-portfolio-order"),
                  );
                  if (
                    dragged.collection === collection &&
                    typeof dragged.id === "string"
                  ) {
                    const from = items.findIndex((row) => row.id === dragged.id);
                    if (from !== -1) void move(from, index);
                  }
                } catch {
                  // Ignore unrelated files, links and text dropped onto this list.
                }
              }}
            >
              <div
                className="admin-sort-controls"
                aria-label={`Reorder item ${index + 1}`}
              >
                <button
                  type="button"
                  className="admin-order-button"
                  aria-label={`Move item ${index + 1} up`}
                  title="Move up"
                  disabled={disabled || saving || index === 0}
                  onClick={() => void move(index, index - 1)}
                >
                  <ArrowUp size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="admin-order-button admin-drag-handle"
                  aria-label={`Drag item ${index + 1} to reorder`}
                  title="Drag to reorder"
                  disabled={disabled || saving}
                  tabIndex={-1}
                  draggable={!disabled && !saving}
                  onDragStart={(event) => {
                    setDragIndex(index);
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData(
                      "application/x-portfolio-order",
                      JSON.stringify({ collection, id: item.id }),
                    );
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDropTarget(null);
                  }}
                  onPointerDown={(event) => handlePointerDown(event, index)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerCancel}
                >
                  <GripVertical size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="admin-order-button"
                  aria-label={`Move item ${index + 1} down`}
                  title="Move down"
                  disabled={disabled || saving || index === items.length - 1}
                  onClick={() => void move(index, index + 1)}
                >
                  <ArrowDown size={15} aria-hidden="true" />
                </button>
              </div>
              {renderItem(item, index)}
            </div>
          );
        })}
      </div>
    </>
  );
}
