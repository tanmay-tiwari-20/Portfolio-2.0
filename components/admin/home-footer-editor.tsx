"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import CloudinaryUpload from "./cloudinary-upload";
import {
  HOME_FOOTER_IMAGE_LIMIT,
  HOME_FOOTER_TEXT_LIMIT,
  type HomeFooterImage,
  type ImageAsset,
} from "@/lib/validators/schemas";

export default function HomeFooterEditor({
  images = [],
  saving,
  error,
  onDirtyChange,
  onBusyChange,
  onSave,
}: {
  images?: HomeFooterImage[];
  saving: boolean;
  error: string;
  onDirtyChange: (dirty: boolean) => void;
  onBusyChange: (busy: boolean) => void;
  onSave: (images: HomeFooterImage[]) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState(images);
  const [uploading, setUploading] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(images);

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

  function updateImages(assets: ImageAsset[]) {
    setDraft((current) =>
      assets.map((asset) => {
        const previous = current.find((image) => image.url === asset.url);
        return {
          ...asset,
          topText: previous?.topText,
          bottomText: previous?.bottomText,
        };
      }),
    );
  }

  return (
    <section className="admin-content-card" aria-labelledby="home-footer-title">
      <div className="mb-6">
        <h2 id="home-footer-title">Footer images and text</h2>
        <p className="form-help-text mt-2">
          Add up to {HOME_FOOTER_IMAGE_LIMIT} images. The first opens the
          footer, and visitors can click to see the rest. Leave a text row empty
          to use its default. Remove all custom images to restore the default
          slides.
        </p>
      </div>
      {error && (
        <p className="form-note mb-4" role="alert">
          {error}
        </p>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (dirty && !saving && !uploading) void onSave(draft);
        }}
      >
        <fieldset className="space-y-5" disabled={saving}>
          <CloudinaryUpload
            section="home-footer"
            multiple
            reorder
            allowLibrary
            allowUrl
            maxItems={HOME_FOOTER_IMAGE_LIMIT}
            itemLabel="image"
            uploadLabel="Upload images"
            initialAssets={images}
            onChange={updateImages}
            renderImageFields={(index) => (
              <div className="col-span-full">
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
                        onChange={(event) => {
                          const value = event.target.value;
                          setDraft((current) =>
                            current.map((image, position) =>
                              position === index
                                ? { ...image, [field]: value }
                                : image,
                            ),
                          );
                        }}
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}
            onUploadingChange={(busy) => {
              setUploading(busy);
              onBusyChange(busy);
            }}
          />
          <button
            type="submit"
            className="button button-primary"
            disabled={!dirty || saving || uploading}
          >
            {saving ? "Saving…" : "Save footer"}{" "}
            <Check size={16} aria-hidden="true" />
          </button>
        </fieldset>
      </form>
    </section>
  );
}
