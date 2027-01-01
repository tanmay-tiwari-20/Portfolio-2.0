"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from "lucide-react";
import MediaPicker from "./media-picker";
import StickySaveBar from "./sticky-save-bar";
import { isCloudinaryImageUrl } from "@/lib/cloudinary/image-url";
import { getDefaultHackathonMoments } from "@/lib/hackathon-moments";
import type { HackathonMomentConfig } from "@/lib/validators/schemas";

export default function HackathonMomentsEditor({
  moments,
  home = false,
  saving,
  error,
  onDirtyChange,
  onConfirm,
  onSave,
}: {
  moments?: HackathonMomentConfig[];
  home?: boolean;
  saving: boolean;
  error: string;
  onDirtyChange: (dirty: boolean) => void;
  onConfirm?: (title: string, message: string, action: string) => Promise<boolean>;
  onSave: (next: HackathonMomentConfig[]) => Promise<boolean>;
}) {
  const initial = moments?.length ? moments : getDefaultHackathonMoments();
  const [draft, setDraft] = useState<HackathonMomentConfig[]>(initial);
  const [newUrl, setNewUrl] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newAlt, setNewAlt] = useState("");
  const [addError, setAddError] = useState("");

  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const hasInvalid = draft.some(
    (item) => !isCloudinaryImageUrl(item.url.trim()) || !item.title.trim(),
  );

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  function addMoment() {
    const url = newUrl.trim();
    if (!isCloudinaryImageUrl(url)) {
      setAddError(
        "Paste a valid HTTPS Cloudinary link (https://res.cloudinary.com/.../image/upload/...).",
      );
      return;
    }
    const title = newTitle.trim() || "Hackathon moment";
    setDraft((current) => [
      ...current,
      {
        id: `hackathon-moment-${crypto.randomUUID().slice(0, 8)}`,
        url,
        alt: newAlt.trim() || title,
        title,
        caption: "",
      },
    ]);
    setNewUrl("");
    setNewTitle("");
    setNewAlt("");
    setAddError("");
  }

  function updateItem(
    id: string,
    patch: Partial<HackathonMomentConfig>,
  ) {
    setDraft((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  function moveItem(index: number, direction: -1 | 1) {
    const dest = index + direction;
    if (dest < 0 || dest >= draft.length) return;
    const next = [...draft];
    [next[index], next[dest]] = [next[dest], next[index]];
    setDraft(next);
  }

  function removeItem(id: string) {
    if (draft.length <= 1) return;
    setDraft((current) => current.filter((item) => item.id !== id));
  }

  return (
    <section
      className="admin-content-card"
      aria-labelledby="hackathon-moments-title"
    >
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="hackathon-moments-title" className="display text-2xl">
            {home ? "Hackathon journey photos" : "Hackathons hero carousel"}
          </h2>
          <p className="form-help-text mt-1">
            {home ? "Replace or reorder photos in the Home page’s Hackathon Journey." : "Replace or reorder the images in the Hackathons page hero."}
          </p>
        </div>
        <button
          type="button"
          className="filter-chip inline-flex items-center gap-1.5"
          disabled={saving}
          onClick={async () => {
            if (
              onConfirm &&
              !(await onConfirm(
                "Restore default hackathon photos?",
                "This replaces your current draft moments with the defaults. Save afterwards to publish.",
                "Restore defaults",
              ))
            ) {
              return;
            }
            setDraft(getDefaultHackathonMoments());
          }}
        >
          <RotateCcw size={14} aria-hidden="true" /> Restore defaults
        </button>
      </div>

      {error && (
        <p className="form-error-text mb-4" role="alert">
          {error}
        </p>
      )}

      <div className="mb-6 rounded-xl border border-[#2d2d33] bg-[#141417] p-4">
        <h3 className="mb-3 text-sm font-semibold text-[#f6f3f0]">
          Add a new hackathon moment
        </h3>
        <div className="mb-3">
          <MediaPicker
            section="hackathons"
            disabled={saving || draft.length >= 20}
            onSelect={(asset) => setNewUrl(asset.url)}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="form-label">
            Cloudinary image link
            <input
              type="url"
              className="form-input"
              value={newUrl}
              onChange={(e) => {
                setNewUrl(e.target.value);
                setAddError("");
              }}
              placeholder="https://res.cloudinary.com/.../image/upload/..."
            />
          </label>
          <label className="form-label">
            Moment title
            <input
              type="text"
              className="form-input"
              value={newTitle}
              maxLength={140}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Late-night debugging"
            />
          </label>
          <label className="form-label">
            Alt text
            <input
              type="text"
              className="form-input"
              value={newAlt}
              maxLength={300}
              onChange={(e) => setNewAlt(e.target.value)}
              placeholder="Describe the photograph"
            />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          {addError ? (
            <p className="form-error-text" role="alert">
              {addError}
            </p>
          ) : (
            <span className="form-help-text">
              Up to 20 moments. Dragging/reordering updates which photos appear
              first.
            </span>
          )}
          <button
            type="button"
            className="button button-secondary"
            disabled={!newUrl.trim() || draft.length >= 20}
            onClick={addMoment}
          >
            <Plus size={15} aria-hidden="true" /> Add moment
          </button>
        </div>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (dirty && !saving && !hasInvalid) {
            void onSave(draft);
          }
        }}
      >
        <fieldset className="space-y-4" disabled={saving}>
          <div className="grid gap-4">
            {draft.map((item, index) => {
              const badUrl = !isCloudinaryImageUrl(item.url.trim());
              return (
                <div
                  key={item.id}
                  className="grid gap-4 rounded-xl border border-[#2d2d33] bg-[#16161a] p-4 sm:grid-cols-[160px_minmax(0,1fr)]"
                >
                  <div className="space-y-2">
                    <div className="aspect-[16/10] w-full overflow-hidden rounded-lg border border-[#2d2d33] bg-[#0e0e11]">
                      {!badUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.url}
                          alt={item.alt || item.title}
                          className="size-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center text-xs text-[#909099]">
                          Invalid URL
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="form-help-text">#{index + 1}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          className="admin-icon-button admin-order-button"
                          aria-label={`Move moment ${index + 1} up`}
                          disabled={index === 0}
                          onClick={() => moveItem(index, -1)}
                        >
                          <ArrowUp size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="admin-icon-button admin-order-button"
                          aria-label={`Move moment ${index + 1} down`}
                          disabled={index === draft.length - 1}
                          onClick={() => moveItem(index, 1)}
                        >
                          <ArrowDown size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="admin-icon-button admin-order-button"
                          aria-label={`Remove moment ${index + 1}`}
                          disabled={draft.length <= 1}
                          onClick={() => removeItem(item.id)}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="form-label sm:col-span-2">
                      Cloudinary link
                      <input
                        type="url"
                        className="form-input"
                        value={item.url}
                        onChange={(e) =>
                          updateItem(item.id, { url: e.target.value })
                        }
                        aria-invalid={badUrl}
                        required
                      />
                      {badUrl && (
                        <span className="form-error-text" role="alert">
                          Enter a valid HTTPS Cloudinary image URL.
                        </span>
                      )}
                    </label>
                    <label className="form-label">
                      Title
                      <input
                        type="text"
                        className="form-input"
                        value={item.title}
                        maxLength={140}
                        onChange={(e) =>
                          updateItem(item.id, { title: e.target.value })
                        }
                        required
                      />
                    </label>
                    <label className="form-label">
                      Alt text
                      <input
                        type="text"
                        className="form-input"
                        value={item.alt}
                        maxLength={300}
                        onChange={(e) =>
                          updateItem(item.id, { alt: e.target.value })
                        }
                      />
                    </label>
                    <label className="form-label sm:col-span-2">
                      Caption
                      <textarea
                        className="form-input"
                        rows={2}
                        maxLength={600}
                        value={item.caption}
                        onChange={(e) =>
                          updateItem(item.id, { caption: e.target.value })
                        }
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>

          <StickySaveBar
            dirty={dirty}
            saving={saving}
            disabled={hasInvalid}
            saveLabel="Save hackathon photos"
            dirtyMessage="Unsaved hackathon photo changes"
            savedMessage="Hackathon photos saved"
            onDiscard={() => setDraft(initial)}
          />
        </fieldset>
      </form>
    </section>
  );
}
