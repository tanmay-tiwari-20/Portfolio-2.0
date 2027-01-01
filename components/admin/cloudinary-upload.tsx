"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Link2, Plus, Trash2 } from "lucide-react";
import MediaPicker from "./media-picker";
import { isCloudinaryImageUrl } from "@/lib/cloudinary/image-url";
import type { ImageAsset } from "@/lib/validators/schemas";

type ManagedItem = ImageAsset & {
  localId: string;
};

export default function CloudinaryUpload({
  section = "projects",
  multiple = false,
  initialAssets = [],
  reorder = false,
  allowLibrary = true,
  maxItems = Infinity,
  itemLabel = "screenshot",
  uploadLabel,
  renderImageFields,
  onUploadingChange,
  onChange,
}: {
  section?: string;
  multiple?: boolean;
  initialAssets?: ImageAsset[];
  reorder?: boolean;
  allowUrl?: boolean;
  allowLibrary?: boolean;
  maxItems?: number;
  itemLabel?: "image" | "screenshot";
  uploadLabel?: string;
  renderImageFields?: (index: number) => ReactNode;
  onUploadingChange?: (uploading: boolean) => void;
  onChange: (
    assets: ImageAsset[],
    previousIndices: (number | undefined)[],
  ) => void;
}) {
  const inputId = useId();
  const [items, setItems] = useState<ManagedItem[]>(() =>
    initialAssets.map((asset, index) => ({
      ...asset,
      localId: `saved-${index}-${asset.url}`,
    })),
  );
  const current = useRef<ManagedItem[]>(items);
  const [imageUrl, setImageUrl] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [urlError, setUrlError] = useState("");
  const full = multiple && items.length >= maxItems;

  useEffect(() => {
    onUploadingChange?.(false);
  }, [onUploadingChange]);

  function update(next: ManagedItem[]) {
    const previous = new Map(
      current.current.map(({ localId }, index) => [localId, index]),
    );
    current.current = next;
    setItems(next);
    onChange(
      next.map(({ url, publicId, width, height, alt, fit, position }) => ({
        url,
        publicId,
        width,
        height,
        alt,
        fit,
        position,
      })),
      next.map(({ localId }) => previous.get(localId)),
    );
  }

  function addAsset(asset: ImageAsset) {
    if (full) return;
    if (multiple && current.current.some((item) => item.url === asset.url)) {
      setUrlError(`This image is already in the ${itemLabel}s.`);
      return;
    }
    const nextItem: ManagedItem = {
      ...asset,
      alt: asset.alt || imageAlt.trim(),
      localId: crypto.randomUUID(),
    };
    if (multiple) {
      update([...current.current, nextItem]);
    } else {
      update([nextItem]);
    }
    setImageAlt("");
    setUrlError("");
  }

  function addImageUrl() {
    if (full) return;
    const trimmed = imageUrl.trim();
    if (!isCloudinaryImageUrl(trimmed)) {
      setUrlError(
        "Paste a valid HTTPS Cloudinary link (https://res.cloudinary.com/.../image/upload/...).",
      );
      return;
    }
    if (multiple && current.current.some((item) => item.url === trimmed)) {
      setUrlError(`This Cloudinary link is already in the ${itemLabel}s.`);
      return;
    }

    const nextItem: ManagedItem = {
      url: trimmed,
      alt: imageAlt.trim(),
      localId: crypto.randomUUID(),
    };

    if (multiple) {
      update([...current.current, nextItem]);
    } else {
      update([nextItem]);
    }

    setImageUrl("");
    setImageAlt("");
    setUrlError("");
  }

  function remove(localId: string) {
    update(current.current.filter((value) => value.localId !== localId));
  }

  function move(localId: string, direction: -1 | 1) {
    const next = [...current.current];
    const index = next.findIndex((item) => item.localId === localId);
    const destination = index + direction;
    if (index < 0 || destination < 0 || destination >= next.length) return;
    [next[index], next[destination]] = [next[destination], next[index]];
    update(next);
  }

  return (
    <div className="upload-box">
      <div className="upload-url-fields">
        <MediaPicker
          section={section}
          disabled={full}
          allowLibrary={allowLibrary}
          compact
          onUploadingChange={onUploadingChange}
          onSelect={addAsset}
        />

        <div className="admin-form-grid-2">
          <label className="form-label" htmlFor={`${inputId}-url`}>
            Cloudinary image link
            <input
              id={`${inputId}-url`}
              className="form-input"
              type="url"
              inputMode="url"
              value={imageUrl}
              placeholder="https://res.cloudinary.com/your-cloud/image/upload/..."
              disabled={full}
              aria-label={`Add ${section} Cloudinary image link`}
              onChange={(event) => {
                setImageUrl(event.target.value);
                setUrlError("");
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addImageUrl();
                }
              }}
              aria-invalid={Boolean(urlError)}
              aria-describedby={urlError ? `${inputId}-url-error` : undefined}
            />
          </label>
          <label className="form-label" htmlFor={`${inputId}-url-alt`}>
            Image description (alt text)
            <input
              id={`${inputId}-url-alt`}
              className="form-input"
              value={imageAlt}
              maxLength={300}
              disabled={full}
              onChange={(event) => setImageAlt(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addImageUrl();
                }
              }}
              placeholder="e.g. Dashboard overview"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="form-help-text">
            {full
              ? `Image limit reached (${maxItems}). Remove one to add another.`
              : "Upload directly, choose from the Cloudinary library, or paste a public Cloudinary URL."}
          </p>
          <button
            type="button"
            className="button button-secondary"
            disabled={full || !imageUrl.trim()}
            onClick={addImageUrl}
          >
            {multiple ? (
              <Plus size={15} aria-hidden="true" />
            ) : (
              <Link2 size={15} aria-hidden="true" />
            )}
            {uploadLabel ||
              (multiple
                ? `Add ${itemLabel}`
                : items.length
                  ? "Replace image"
                  : `Add ${itemLabel}`)}
          </button>
        </div>

        {urlError && (
          <p
            id={`${inputId}-url-error`}
            className="form-error-text"
            role="alert"
          >
            {urlError}
          </p>
        )}
      </div>

      {items.length > 0 && (
        <div
          className={`upload-previews${reorder ? " upload-previews-reorder" : ""}`}
        >
          {items.map((item, index) => {
            const invalidItemUrl =
              !isCloudinaryImageUrl(item.url.trim()) &&
              !initialAssets.some((asset) => asset.url === item.url);
            return (
              <div key={item.localId} className="min-w-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.url}
                  alt={item.alt || "Image preview"}
                  loading="lazy"
                  decoding="async"
                />
                <label className="form-note">
                  Cloudinary link
                  <input
                    type="url"
                    value={item.url}
                    className="form-input"
                    aria-invalid={invalidItemUrl}
                    onChange={(event) => {
                      const url = event.target.value;
                      update(
                        current.current.map((value) =>
                          value.localId === item.localId
                            ? {
                                ...value,
                                url,
                                publicId: undefined,
                                width: undefined,
                                height: undefined,
                              }
                            : value,
                        ),
                      );
                    }}
                  />
                </label>
                {invalidItemUrl && (
                  <p className="form-error-text" role="alert">
                    Enter a valid HTTPS Cloudinary image URL.
                  </p>
                )}
                <label className="form-note">
                  Alt text
                  <input
                    value={item.alt}
                    className="form-input"
                    maxLength={300}
                    placeholder="Describe this image"
                    onChange={(event) =>
                      update(
                        current.current.map((value) =>
                          value.localId === item.localId
                            ? { ...value, alt: event.target.value }
                            : value,
                        ),
                      )
                    }
                  />
                </label>
                {reorder && (
                  <div
                    className="upload-order-controls"
                    role="group"
                    aria-label={`Order ${itemLabel} ${index + 1}`}
                  >
                    <span className="form-help-text">
                      {itemLabel === "image" ? "Image" : "Screenshot"}{" "}
                      {index + 1}
                    </span>
                    <div>
                      <button
                        type="button"
                        className="admin-order-button admin-icon-button"
                        aria-label={`Move ${itemLabel} ${index + 1} earlier`}
                        disabled={index === 0}
                        onClick={() => move(item.localId, -1)}
                      >
                        <ArrowUp size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="admin-order-button admin-icon-button"
                        aria-label={`Move ${itemLabel} ${index + 1} later`}
                        disabled={index === items.length - 1}
                        onClick={() => move(item.localId, 1)}
                      >
                        <ArrowDown size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  className="filter-chip"
                  aria-label={`Remove ${item.alt || "image"} from draft`}
                  onClick={() => remove(item.localId)}
                >
                  <Trash2 size={14} aria-hidden="true" /> Remove
                </button>
                {renderImageFields?.(index)}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
