"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import CloudinaryUpload from "./cloudinary-upload";
import StickySaveBar from "./sticky-save-bar";
import { isCloudinaryImageUrl } from "@/lib/cloudinary/image-url";
import {
  DEFAULT_HOME_FOOTER_BACKGROUNDS,
  getDefaultHomeFooterBackground,
  isLightHexColor,
  toSixDigitHex,
} from "@/lib/home-footer";
import {
  HOME_FOOTER_IMAGE_LIMIT,
  HOME_FOOTER_TEXT_LIMIT,
  type HomeFooterImage,
  type ImageAsset,
} from "@/lib/validators/schemas";

export default function HomeFooterEditor({
  images,
  defaults,
  saving,
  error,
  onDirtyChange,
  onBusyChange,
  onConfirm,
  onSave,
}: {
  images?: HomeFooterImage[];
  defaults: HomeFooterImage[];
  saving: boolean;
  error: string;
  onDirtyChange: (dirty: boolean) => void;
  onBusyChange: (busy: boolean) => void;
  onConfirm?: (title: string, message: string, action: string) => Promise<boolean>;
  onSave: (images: HomeFooterImage[]) => Promise<boolean>;
}) {
  const initial = images?.length ? images : defaults;
  const [draft, setDraft] = useState(initial);
  const [imagePicker, setImagePicker] = useState({ revision: 0, assets: initial });
  const [uploading, setUploading] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const invalidLink = draft.some(({ url }) =>
    !isCloudinaryImageUrl(url.trim()) &&
    ![...initial, ...defaults].some((asset) => asset.url === url),
  );
  const hasInvalidColor = draft.some((image) => {
    const color = image.backgroundColor?.trim() ?? "";
    return Boolean(color) && !toSixDigitHex(color);
  });

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(
    () => () => {
      onDirtyChange(false);
      onBusyChange(false);
    },
    [onDirtyChange, onBusyChange],
  );

  function updateImages(assets: ImageAsset[], previousIndices: (number | undefined)[]) {
    setDraft((current) =>
      assets.map((asset, index) => {
        const previousIndex = previousIndices[index];
        const previous = previousIndex === undefined ? undefined : current[previousIndex];
        return {
          ...asset,
          topText: previous?.topText,
          bottomText: previous?.bottomText,
          backgroundColor: previous?.backgroundColor,
        };
      }),
    );
  }

  function updateImageField(
    index: number,
    field: "topText" | "bottomText" | "backgroundColor",
    value: string,
  ) {
    setDraft((current) =>
      current.map((image, position) =>
        position === index ? { ...image, [field]: value } : image,
      ),
    );
  }

  return (
    <section className="admin-content-card" aria-labelledby="home-footer-title">
      <div className="mb-6">
        <h2 id="home-footer-title">Footer images, text, and background</h2>
        <p className="form-help-text mt-2">
          Add up to {HOME_FOOTER_IMAGE_LIMIT} images. The first opens the
          footer, and visitors can click to see the rest. Leave a text row or
          background color empty to use its default.
        </p>
        <button
          type="button"
          className="button button-secondary mt-4"
          disabled={saving || (!dirty && !images?.length)}
          onClick={async () => {
            if (
              onConfirm &&
              !(await onConfirm(
                "Restore default slides?",
                "This replaces your current draft footer slides with the default slides. Save afterwards to publish.",
                "Restore defaults",
              ))
            ) {
              return;
            }
            setDraft(defaults);
            setImagePicker((picker) => ({
              revision: picker.revision + 1,
              assets: defaults,
            }));
          }}
        >
          <RotateCcw size={15} aria-hidden="true" /> Restore default slides
        </button>
      </div>
      {error && (
        <p className="form-note mb-4" role="alert">
          {error}
        </p>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (dirty && !saving && !uploading && !hasInvalidColor && !invalidLink) {
            const restored = JSON.stringify(draft) === JSON.stringify(defaults);
            void onSave(restored ? [] : draft.map((asset) => ({ ...asset, url: asset.url.trim() })));
          }
        }}
      >
        <fieldset className="space-y-5" disabled={saving}>
          <CloudinaryUpload
            key={imagePicker.revision}
            section="home-footer"
            multiple
            reorder
            allowLibrary
            allowUrl
            maxItems={HOME_FOOTER_IMAGE_LIMIT}
            itemLabel="image"
            uploadLabel="Add image"
            initialAssets={imagePicker.assets}
            onChange={updateImages}
            renderImageFields={(index) => {
              const defaultColor = getDefaultHomeFooterBackground(index);
              const rawColor = draft[index]?.backgroundColor ?? "";
              const trimmedColor = rawColor.trim();
              const validColor = toSixDigitHex(trimmedColor);
              const isColorInvalid = Boolean(trimmedColor) && !validColor;
              const resolvedColor = validColor ?? defaultColor;
              const hasCustomColor = Boolean(trimmedColor);
              const colorErrorId = `home-footer-color-error-${index}`;

              return (
                <div className="col-span-full space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(
                      [
                        ["topText", "Top row text"],
                        ["bottomText", "Bottom row text"],
                      ] as const
                    ).map(([field, label]) => (
                      <label key={field} className="form-note">
                        {label}
                        <input
                          className="form-input"
                          aria-label={`${label} for image ${index + 1}`}
                          value={draft[index]?.[field] ?? ""}
                          placeholder="Default text"
                          maxLength={HOME_FOOTER_TEXT_LIMIT}
                          disabled={uploading}
                          onChange={(event) =>
                            updateImageField(index, field, event.target.value)
                          }
                        />
                      </label>
                    ))}
                  </div>
                  <div className="space-y-2 rounded-lg border border-[#2d2d33] bg-[#121215] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="form-note">
                        Background color for image {index + 1}
                      </span>
                      <span
                        className="inline-flex items-center rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] font-medium"
                        style={{
                          backgroundColor: resolvedColor,
                          color: isLightHexColor(resolvedColor)
                            ? "#141218"
                            : "#f5efed",
                        }}
                      >
                        {hasCustomColor
                          ? resolvedColor.toUpperCase()
                          : `Default ${defaultColor.toUpperCase()}`}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <input
                        type="color"
                        aria-label={`Pick background color for image ${index + 1}`}
                        className="h-11 w-12 shrink-0 cursor-pointer rounded-lg border border-[#3b3a42] bg-[#18181b] p-1"
                        value={resolvedColor}
                        disabled={uploading}
                        onChange={(event) =>
                          updateImageField(
                            index,
                            "backgroundColor",
                            event.target.value,
                          )
                        }
                      />
                      <input
                        type="text"
                        className="form-input min-w-36 flex-1 font-mono"
                        aria-label={`Background color hex for image ${index + 1}`}
                        aria-invalid={isColorInvalid || undefined}
                        aria-describedby={
                          isColorInvalid ? colorErrorId : undefined
                        }
                        value={rawColor}
                        placeholder={`Default (${defaultColor})`}
                        maxLength={7}
                        disabled={uploading}
                        onChange={(event) =>
                          updateImageField(
                            index,
                            "backgroundColor",
                            event.target.value,
                          )
                        }
                      />
                      {hasCustomColor && (
                        <button
                          type="button"
                          className="filter-chip inline-flex items-center gap-1.5 px-3"
                          aria-label={`Reset background color for image ${index + 1} to default`}
                          disabled={uploading}
                          onClick={() =>
                            updateImageField(index, "backgroundColor", "")
                          }
                        >
                          <RotateCcw size={13} aria-hidden="true" /> Reset
                        </button>
                      )}
                    </div>
                    <div
                      className="flex flex-wrap items-center gap-2 pt-1"
                      role="group"
                      aria-label={`Preset background colors for image ${index + 1}`}
                    >
                      <span className="form-help-text">Presets:</span>
                      {DEFAULT_HOME_FOOTER_BACKGROUNDS.map(
                        (preset, presetIndex) => {
                          const isSelected = resolvedColor === preset;
                          return (
                            <button
                              key={preset}
                              type="button"
                              className="admin-color-preset"
                              aria-label={`Use slide ${presetIndex + 1} color ${preset} for image ${index + 1}`}
                              aria-pressed={isSelected}
                              title={preset}
                              disabled={uploading}
                              onClick={() =>
                                updateImageField(
                                  index,
                                  "backgroundColor",
                                  preset,
                                )
                              }
                            >
                              <span
                                className="admin-color-swatch"
                                style={{ backgroundColor: preset }}
                                aria-hidden="true"
                              />
                            </button>
                          );
                        },
                      )}
                    </div>
                    {isColorInvalid && (
                      <p
                        id={colorErrorId}
                        className="form-error-text"
                        role="alert"
                      >
                        Use a valid hex color such as {defaultColor}.
                      </p>
                    )}
                  </div>
                </div>
              );
            }}
            onUploadingChange={(busy) => {
              setUploading(busy);
              onBusyChange(busy);
            }}
          />
          <StickySaveBar
            dirty={dirty}
            saving={saving}
            disabled={uploading || hasInvalidColor || invalidLink}
            saveLabel="Save footer"
            dirtyMessage="Unsaved footer changes"
            savedMessage="Footer slides saved"
            onDiscard={() => {
              setDraft(initial);
              setImagePicker((picker) => ({
                revision: picker.revision + 1,
                assets: initial,
              }));
            }}
          />
        </fieldset>
      </form>
    </section>
  );
}
