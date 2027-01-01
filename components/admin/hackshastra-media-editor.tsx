"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from "lucide-react";
import MediaPicker from "./media-picker";
import StickySaveBar from "./sticky-save-bar";
import { isCloudinaryImageUrl } from "@/lib/cloudinary/image-url";
import {
  getDefaultHackShastraImages,
  resolveHackShastraImages,
  type ResolvedHackShastraImages,
} from "@/lib/hackshastra-images";
import type { HackShastraImagesConfig } from "@/lib/validators/schemas";

export default function HackShastraMediaEditor({
  images,
  home = false,
  saving,
  error,
  onDirtyChange,
  onConfirm,
  onSave,
}: {
  images?: HackShastraImagesConfig;
  home?: boolean;
  saving: boolean;
  error: string;
  onDirtyChange: (dirty: boolean) => void;
  onConfirm?: (title: string, message: string, action: string) => Promise<boolean>;
  onSave: (next: HackShastraImagesConfig) => Promise<boolean>;
}) {
  const initial = resolveHackShastraImages(images);

  const [draft, setDraft] = useState<ResolvedHackShastraImages>(initial);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);

  const invalidLogo = !isCloudinaryImageUrl(draft.logo.trim());
  const invalidStory = draft.storyPhotos.some(
    (p) => !isCloudinaryImageUrl(p.url.trim()),
  );
  const invalidBoard = draft.boardMoments.some(
    (p) => !isCloudinaryImageUrl(p.url.trim()),
  );
  const invalidFounders = draft.founders.some(
    (f) => !isCloudinaryImageUrl(f.url.trim()) || !f.name.trim(),
  );
  const hasInvalid =
    invalidLogo || invalidStory || invalidBoard || invalidFounders;

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  function moveStoryPhoto(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= draft.storyPhotos.length) return;
    setDraft((c) => {
      const next = [...c.storyPhotos];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...c, storyPhotos: next };
    });
  }

  function moveBoardMoment(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= draft.boardMoments.length) return;
    setDraft((c) => {
      const next = [...c.boardMoments];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...c, boardMoments: next };
    });
  }

  return (
    <section
      className="admin-content-card"
      aria-labelledby="hackshastra-media-title"
    >
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="hackshastra-media-title" className="display text-2xl">
            {home ? "Home HackShastra story" : "HackShastra carousel, field notes & founders"}
          </h2>
          <p className="form-help-text mt-1">
            {home ? "Edit the logo and story carousel on the Home page." : "Edit the hero logo, carousel slides, field notes gallery and founder portraits."}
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
                "Restore default HackShastra media?",
                "This replaces your current draft HackShastra images with the defaults. Save afterwards to publish.",
                "Restore defaults",
              ))
            ) {
              return;
            }
            setDraft(getDefaultHackShastraImages());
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

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (dirty && !saving && !hasInvalid) {
            void onSave(home ? { logo: draft.logo, storyPhotos: draft.storyPhotos } : draft);
          }
        }}
      >
        <fieldset className="space-y-8" disabled={saving}>
          {/* 1. Brand Logo */}
          <div className="rounded-xl border border-[#2d2d33] bg-[#141417] p-4">
            <h3 className="mb-3 text-sm font-semibold text-[#f6f3f0]">
              {home ? "Story logo" : "Hero logo"}
            </h3>
            <div className="grid items-center gap-4 sm:grid-cols-[80px_minmax(0,1fr)]">
              <div className="flex size-20 items-center justify-center overflow-hidden rounded-lg border border-[#2d2d33] bg-[#0e0e11] p-2">
                {!invalidLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={draft.logo}
                    alt="HackShastra logo preview"
                    className="size-full object-contain"
                  />
                ) : (
                  <span className="text-[11px] text-[#909099]">Invalid</span>
                )}
              </div>
              <label className="form-label">
                Logo Cloudinary URL
                <input
                  type="url"
                  className="form-input"
                  value={draft.logo}
                  onChange={(e) =>
                    setDraft((c) => ({ ...c, logo: e.target.value }))
                  }
                  aria-invalid={invalidLogo}
                  required
                />
                {invalidLogo && (
                  <span className="form-error-text" role="alert">
                    Enter a valid HTTPS Cloudinary image URL.
                  </span>
                )}
                <MediaPicker
                  section="hackshastra"
                  disabled={saving}
                  onSelect={(asset) =>
                    setDraft((c) => ({ ...c, logo: asset.url }))
                  }
                />
              </label>
            </div>
          </div>

          {/* 2. Home & Hero Story Photos */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#f6f3f0]">
                  {home ? "Story carousel" : "Hero slides"}
                </h3>
                <p className="form-help-text">
                  {home ? "Photos appear in the Home page story carousel." : "Edit the main hero slides. The closing slide has its own image placement."}
                </p>
              </div>
              <button
                type="button"
                className="filter-chip inline-flex items-center gap-1.5"
                disabled={draft.storyPhotos.length >= 12}
                onClick={() =>
                  setDraft((c) => ({
                    ...c,
                    storyPhotos: [
                      ...c.storyPhotos,
                      {
                        id: `hs-story-${crypto.randomUUID().slice(0, 8)}`,
                        url: "",
                        alt: "HackShastra community moment",
                        label: "COMMUNITY",
                        title: "Built together.",
                      },
                    ],
                  }))
                }
              >
                <Plus size={14} aria-hidden="true" /> Add story photo
              </button>
            </div>
            <div className="grid gap-4">
              {draft.storyPhotos.map((photo, index) => {
                const bad = !isCloudinaryImageUrl(photo.url.trim());
                return (
                  <div
                    key={photo.id}
                    className="grid gap-4 rounded-xl border border-[#2d2d33] bg-[#16161a] p-4 sm:grid-cols-[140px_minmax(0,1fr)]"
                  >
                    <div className="space-y-2">
                      <div className="aspect-[16/10] w-full overflow-hidden rounded-lg border border-[#2d2d33] bg-[#0e0e11]">
                        {!bad ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={photo.url}
                            alt={photo.alt}
                            className="size-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex size-full items-center justify-center text-xs text-[#909099]">
                            Preview
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="form-help-text">#{index + 1}</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            className="admin-icon-button admin-order-button"
                            aria-label={`Move story photo ${index + 1} up`}
                            disabled={index === 0}
                            onClick={() => moveStoryPhoto(index, -1)}
                          >
                            <ArrowUp size={15} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="admin-icon-button admin-order-button"
                            aria-label={`Move story photo ${index + 1} down`}
                            disabled={index === draft.storyPhotos.length - 1}
                            onClick={() => moveStoryPhoto(index, 1)}
                          >
                            <ArrowDown size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      {draft.storyPhotos.length > 1 && (
                        <button
                          type="button"
                          className="filter-chip inline-flex w-full items-center justify-center gap-1"
                          onClick={() =>
                            setDraft((c) => ({
                              ...c,
                              storyPhotos: c.storyPhotos.filter(
                                (p) => p.id !== photo.id,
                              ),
                            }))
                          }
                        >
                          <Trash2 size={13} aria-hidden="true" /> Remove
                        </button>
                      )}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="form-label sm:col-span-2">
                        Cloudinary link #{index + 1}
                        <input
                          type="url"
                          className="form-input"
                          value={photo.url}
                          onChange={(e) =>
                            setDraft((c) => ({
                              ...c,
                              storyPhotos: c.storyPhotos.map((p) =>
                                p.id === photo.id
                                  ? { ...p, url: e.target.value }
                                  : p,
                              ),
                            }))
                          }
                          aria-invalid={bad}
                          required
                        />
                        {bad && (
                          <span className="form-error-text" role="alert">
                            Enter a valid HTTPS Cloudinary image URL.
                          </span>
                        )}
                        <MediaPicker
                          section="hackshastra"
                          disabled={saving}
                          onSelect={(asset) =>
                            setDraft((c) => ({
                              ...c,
                              storyPhotos: c.storyPhotos.map((p) =>
                                p.id === photo.id
                                  ? { ...p, url: asset.url }
                                  : p,
                              ),
                            }))
                          }
                        />
                      </label>
                      <label className="form-label">
                        Label badge
                        <input
                          type="text"
                          className="form-input"
                          value={photo.label ?? ""}
                          maxLength={80}
                          onChange={(e) =>
                            setDraft((c) => ({
                              ...c,
                              storyPhotos: c.storyPhotos.map((p) =>
                                p.id === photo.id
                                  ? { ...p, label: e.target.value }
                                  : p,
                              ),
                            }))
                          }
                          placeholder="BUILT TOGETHER"
                        />
                      </label>
                      <label className="form-label">
                        Alt text
                        <input
                          type="text"
                          className="form-input"
                          value={photo.alt}
                          maxLength={300}
                          onChange={(e) =>
                            setDraft((c) => ({
                              ...c,
                              storyPhotos: c.storyPhotos.map((p) =>
                                p.id === photo.id
                                  ? { ...p, alt: e.target.value }
                                  : p,
                              ),
                            }))
                          }
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {!home && <>
          {/* 3. Field Note / Board Moments */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#f6f3f0]">
                  Field Notes & Story Board Photos
                </h3>
                <p className="form-help-text">
                  Shown in the HackShastra origin story board and community
                  gallery.
                </p>
              </div>
              <button
                type="button"
                className="filter-chip inline-flex items-center gap-1.5"
                disabled={draft.boardMoments.length >= 8}
                onClick={() =>
                  setDraft((c) => ({
                    ...c,
                    boardMoments: [
                      ...c.boardMoments,
                      {
                        id: `hs-board-${crypto.randomUUID().slice(0, 8)}`,
                        url: "",
                        alt: "HackShastra field note",
                      },
                    ],
                  }))
                }
              >
                <Plus size={14} aria-hidden="true" /> Add board photo
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {draft.boardMoments.map((moment, index) => {
                const bad = !isCloudinaryImageUrl(moment.url.trim());
                return (
                  <div
                    key={moment.id}
                    className="space-y-3 rounded-xl border border-[#2d2d33] bg-[#16161a] p-4"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden rounded-lg border border-[#2d2d33] bg-[#0e0e11]">
                      {!bad ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={moment.url}
                          alt={moment.alt}
                          className="size-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center text-xs text-[#909099]">
                          Preview
                        </div>
                      )}
                    </div>
                    <label className="form-label">
                      Cloudinary link #{index + 1}
                      <input
                        type="url"
                        className="form-input"
                        value={moment.url}
                        onChange={(e) =>
                          setDraft((c) => ({
                            ...c,
                            boardMoments: c.boardMoments.map((m) =>
                              m.id === moment.id
                                ? { ...m, url: e.target.value }
                                : m,
                            ),
                          }))
                        }
                        aria-invalid={bad}
                        required
                      />
                      {bad && (
                        <span className="form-error-text" role="alert">
                          Enter a valid HTTPS Cloudinary image URL.
                        </span>
                      )}
                      <MediaPicker
                        section="hackshastra"
                        disabled={saving}
                        onSelect={(asset) =>
                          setDraft((c) => ({
                            ...c,
                            boardMoments: c.boardMoments.map((m) =>
                              m.id === moment.id
                                ? { ...m, url: asset.url }
                                : m,
                            ),
                          }))
                        }
                      />
                    </label>
                    <label className="form-label">
                      Alt text
                      <input
                        type="text"
                        className="form-input"
                        value={moment.alt}
                        maxLength={300}
                        onChange={(e) =>
                          setDraft((c) => ({
                            ...c,
                            boardMoments: c.boardMoments.map((m) =>
                              m.id === moment.id
                                ? { ...m, alt: e.target.value }
                                : m,
                            ),
                          }))
                        }
                      />
                    </label>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          className="admin-icon-button admin-order-button"
                          aria-label={`Move board photo ${index + 1} up`}
                          disabled={index === 0}
                          onClick={() => moveBoardMoment(index, -1)}
                        >
                          <ArrowUp size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="admin-icon-button admin-order-button"
                          aria-label={`Move board photo ${index + 1} down`}
                          disabled={index === draft.boardMoments.length - 1}
                          onClick={() => moveBoardMoment(index, 1)}
                        >
                          <ArrowDown size={15} aria-hidden="true" />
                        </button>
                      </div>
                      {draft.boardMoments.length > 1 && (
                        <button
                          type="button"
                          className="filter-chip inline-flex items-center gap-1"
                          onClick={() =>
                            setDraft((c) => ({
                              ...c,
                              boardMoments: c.boardMoments.filter(
                                (m) => m.id !== moment.id,
                              ),
                            }))
                          }
                        >
                          <Trash2 size={13} aria-hidden="true" /> Remove
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Founding Collective Portraits */}
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-[#f6f3f0]">
                Founding Collective Portraits
              </h3>
              <p className="form-help-text">
                Update the co-founder portrait Cloudinary links shown in the
                Founders Lineup.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {draft.founders.map((founder) => {
                const bad = !isCloudinaryImageUrl(founder.url.trim());
                return (
                  <div
                    key={founder.id}
                    className="space-y-3 rounded-xl border border-[#2d2d33] bg-[#16161a] p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="size-14 shrink-0 overflow-hidden rounded-lg border border-[#2d2d33] bg-[#0e0e11]">
                        {!bad ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={founder.url}
                            alt={founder.name}
                            className="size-full object-contain object-bottom"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex size-full items-center justify-center text-[10px] text-[#909099]">
                            —
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <strong className="block truncate text-sm text-[#f6f3f0]">
                          {founder.name}
                        </strong>
                        <span className="text-xs text-[#909099]">
                          {founder.isTanmay ? "Center spotlight" : "Co-founder"}
                        </span>
                      </div>
                    </div>
                    <label className="form-label">
                      Portrait Cloudinary URL
                      <input
                        type="url"
                        className="form-input"
                        value={founder.url}
                        onChange={(e) =>
                          setDraft((c) => ({
                            ...c,
                            founders: c.founders.map((f) =>
                              f.id === founder.id
                                ? { ...f, url: e.target.value }
                                : f,
                            ),
                          }))
                        }
                        aria-invalid={bad}
                        required
                      />
                      {bad && (
                        <span className="form-error-text" role="alert">
                          Enter a valid HTTPS Cloudinary image URL.
                        </span>
                      )}
                      <MediaPicker
                        section="hackshastra"
                        disabled={saving}
                        onSelect={(asset) =>
                          setDraft((c) => ({
                            ...c,
                            founders: c.founders.map((f) =>
                              f.id === founder.id
                                ? { ...f, url: asset.url }
                                : f,
                            ),
                          }))
                        }
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          </div>

          </>}
          <StickySaveBar
            dirty={dirty}
            saving={saving}
            disabled={hasInvalid}
            saveLabel="Save HackShastra media"
            dirtyMessage="Unsaved HackShastra media changes"
            savedMessage="HackShastra media saved"
            onDiscard={() => setDraft(initial)}
          />
        </fieldset>
      </form>
    </section>
  );
}
