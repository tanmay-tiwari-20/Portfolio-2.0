"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  LoaderCircle,
  Plus,
  Trash2,
} from "lucide-react";
import { getOptimizedUrl } from "@/lib/cloudinary/urls";
import type { ImageAsset } from "@/lib/validators/schemas";

type UploadItem = ImageAsset & {
  progress: number;
  localId: string;
  saved: boolean;
};

export default function CloudinaryUpload({
  section = "projects",
  multiple = false,
  initialAssets = [],
  reorder = false,
  allowUrl = false,
  allowLibrary = false,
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
  onChange: (assets: ImageAsset[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const busy = useRef(false);
  const mounted = useRef(true);
  const activeRequest = useRef<XMLHttpRequest | null>(null);
  const signingRequest = useRef<AbortController | null>(null);
  const [uploading, setUploading] = useState(false);
  const [items, setItems] = useState<UploadItem[]>(() =>
    initialAssets.map((asset, index) => ({
      ...asset,
      progress: 100,
      localId: `saved-${index}`,
      saved: true,
    })),
  );
  const current = useRef<UploadItem[]>(items);
  const [error, setError] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [urlError, setUrlError] = useState("");
  const [library, setLibrary] = useState<ImageAsset[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryError, setLibraryError] = useState("");
  const full = multiple && items.length >= maxItems;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      signingRequest.current?.abort();
      activeRequest.current?.abort();
      for (const item of current.current) {
        if (item.url.startsWith("blob:")) URL.revokeObjectURL(item.url);
      }
    };
  }, []);

  function update(next: UploadItem[], notify = true) {
    if (!mounted.current) return;
    current.current = next;
    setItems(next);
    if (notify)
      onChange(
        next
          .filter(
            (item) => item.progress === 100 && !item.url.startsWith("blob:"),
          )
          .map(({ url, publicId, width, height, alt, fit, position }) => ({
            url,
            publicId,
            width,
            height,
            alt,
            fit,
            position,
          })),
      );
  }

  async function upload(files: FileList | null) {
    if (!files?.length || busy.current) return;
    busy.current = true;
    setUploading(true);
    setError("");
    onUploadingChange?.(true);
    try {
      for (const file of multiple
        ? Array.from(files)
        : Array.from(files).slice(0, 1)) {
        if (!mounted.current) break;
        if (multiple && current.current.length >= maxItems) {
          setError(`You can add up to ${maxItems} images.`);
          break;
        }
        if (
          ![
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif",
            "image/avif",
          ].includes(file.type)
        ) {
          setError("Choose a JPEG, PNG, WebP, GIF, or AVIF image.");
          continue;
        }
        if (file.size > 5 * 1024 * 1024) {
          setError(`${file.name} is larger than 5 MB.`);
          continue;
        }

        const localId = crypto.randomUUID();
        const previewUrl = URL.createObjectURL(file);
        update([
          ...current.current,
          {
            url: previewUrl,
            publicId: "",
            width: 0,
            height: 0,
            alt: file.name,
            progress: 0,
            localId,
            saved: false,
          },
        ]);

        try {
          signingRequest.current = new AbortController();
          const signature = await fetch("/api/admin/cloudinary-sign", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ section }),
            signal: signingRequest.current.signal,
          });
          const credentials = await signature.json();
          if (!signature.ok)
            throw new Error(credentials.error || "Could not prepare upload.");

          const form = new FormData();
          form.append("file", file);
          form.append("api_key", credentials.apiKey);
          form.append("timestamp", String(credentials.timestamp));
          form.append("folder", credentials.folder);
          form.append("allowed_formats", credentials.allowedFormats);
          form.append("signature", credentials.signature);

          const asset = await new Promise<ImageAsset>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            activeRequest.current = xhr;
            xhr.open(
              "POST",
              `https://api.cloudinary.com/v1_1/${credentials.cloudName}/image/upload`,
            );
            xhr.timeout = 120_000;
            xhr.upload.onprogress = (event) => {
              if (event.lengthComputable) {
                update(
                  current.current.map((item) =>
                    item.localId === localId
                      ? {
                          ...item,
                          progress: Math.min(
                            99,
                            Math.round((event.loaded / event.total) * 100),
                          ),
                        }
                      : item,
                  ),
                  false,
                );
              }
            };
            xhr.onload = () => {
              let result;
              try {
                result = JSON.parse(xhr.responseText);
              } catch {
                reject(
                  new Error(
                    "The image service returned an invalid response. Try again.",
                  ),
                );
                return;
              }
              if (xhr.status >= 200 && xhr.status < 300) {
                if (
                  typeof result.secure_url !== "string" ||
                  !result.secure_url.startsWith(
                    "https://res.cloudinary.com/",
                  ) ||
                  typeof result.public_id !== "string"
                ) {
                  reject(
                    new Error(
                      "The image service did not return a valid image.",
                    ),
                  );
                  return;
                }
                resolve({
                  url: result.secure_url,
                  publicId: result.public_id,
                  width: result.width,
                  height: result.height,
                  alt: file.name,
                });
              } else {
                reject(new Error(result.error?.message || "Upload failed."));
              }
            };
            xhr.onerror = () => reject(new Error("Upload failed."));
            xhr.ontimeout = () =>
              reject(
                new Error(
                  "The upload timed out. Your saved image has not changed.",
                ),
              );
            xhr.onabort = () => reject(new Error("Upload cancelled."));
            xhr.send(form);
          });

          URL.revokeObjectURL(previewUrl);
          const uploaded = { ...asset, progress: 100, localId, saved: false };
          if (multiple) {
            update(
              current.current.map((item) =>
                item.localId === localId ? uploaded : item,
              ),
            );
          } else {
            const replaced = current.current.filter(
              (item) => item.localId !== localId,
            );
            for (const item of replaced) {
              if (item.url.startsWith("blob:")) URL.revokeObjectURL(item.url);
              if (!item.saved && item.publicId) {
                const cleanup = await fetch("/api/admin/media", {
                  method: "DELETE",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ publicId: item.publicId }),
                }).catch(() => null);
                if (!cleanup?.ok && mounted.current)
                  setError(
                    "The replacement is ready, but the previous unused upload could not be removed from the media library.",
                  );
              }
            }
            update([uploaded]);
          }
        } catch (cause) {
          URL.revokeObjectURL(previewUrl);
          update(current.current.filter((item) => item.localId !== localId));
          if (mounted.current)
            setError(cause instanceof Error ? cause.message : "Upload failed.");
        }
      }
      if (input.current) input.current.value = "";
    } finally {
      busy.current = false;
      activeRequest.current = null;
      signingRequest.current = null;
      if (mounted.current) {
        setUploading(false);
        onUploadingChange?.(false);
      }
    }
  }

  async function remove(item: UploadItem) {
    if (busy.current) return;
    if (item.url.startsWith("blob:")) URL.revokeObjectURL(item.url);
    update(current.current.filter((value) => value.localId !== item.localId));
    // Saved files are deleted after a successful content update identifies them
    // as orphaned. Unsaved uploads can be removed immediately.
    if (!item.saved && item.publicId) {
      const response = await fetch("/api/admin/media", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicId: item.publicId }),
      }).catch(() => null);
      if (!response?.ok && mounted.current)
        setError(
          "Removed from this draft, but Cloudinary could not delete the asset.",
        );
    }
  }

  function move(localId: string, direction: -1 | 1) {
    if (busy.current) return;
    const next = [...current.current];
    const index = next.findIndex((item) => item.localId === localId);
    const destination = index + direction;
    if (index < 0 || destination < 0 || destination >= next.length) return;
    [next[index], next[destination]] = [next[destination], next[index]];
    update(next);
  }

  function addImageUrl() {
    if (busy.current || full) return;
    let url: URL;
    try {
      url = new URL(imageUrl.trim());
      if (
        url.protocol !== "https:" ||
        !["res.cloudinary.com", "images.unsplash.com"].includes(url.hostname) ||
        url.username ||
        url.password
      )
        throw new Error();
    } catch {
      setUrlError("Enter an HTTPS image URL from Cloudinary or Unsplash.");
      return;
    }
    if (current.current.some((item) => item.url === url.href)) {
      setUrlError(`This image is already in the ${itemLabel}s.`);
      return;
    }
    addExistingImage({ url: url.href, alt: imageAlt.trim() });
    setImageUrl("");
    setImageAlt("");
    setUrlError("");
  }

  function hasImage(asset: ImageAsset) {
    return items.some(
      (item) =>
        item.url === asset.url ||
        Boolean(asset.publicId && item.publicId === asset.publicId),
    );
  }

  function addExistingImage(asset: ImageAsset) {
    if (busy.current || full || hasImage(asset)) return;
    update([
      ...current.current,
      {
        ...asset,
        localId: crypto.randomUUID(),
        progress: 100,
        saved: true,
      },
    ]);
  }

  async function loadLibrary() {
    if (libraryLoading) return;
    setLibraryLoading(true);
    setLibraryError("");
    try {
      const response = await fetch("/api/admin/media", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Could not load the media library.");
      if (!mounted.current) return;
      setLibrary(
        Array.isArray(result.assets)
          ? result.assets.map((asset: Omit<ImageAsset, "alt">) => ({
              ...asset,
              alt: "",
            }))
          : [],
      );
      if (result.configured === false)
        setLibraryError("The Cloudinary media library is unavailable.");
    } catch (cause) {
      if (mounted.current)
        setLibraryError(
          cause instanceof Error
            ? cause.message
            : "Could not load the media library.",
        );
    } finally {
      if (mounted.current) setLibraryLoading(false);
    }
  }

  return (
    <div className="upload-box" aria-busy={uploading}>
      <input
        ref={input}
        id={inputId}
        aria-label={`Choose ${section} image${multiple ? "s" : ""}`}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        multiple={multiple}
        hidden
        disabled={uploading || full}
        onChange={(event) => void upload(event.target.files)}
      />
      <button
        type="button"
        className="filter-chip inline-flex items-center gap-2"
        disabled={uploading || full}
        onClick={() => input.current?.click()}
      >
        {uploading ? (
          <LoaderCircle
            size={16}
            className="animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        ) : (
          <ImagePlus size={16} aria-hidden="true" />
        )}
        {uploading
          ? "Uploading image…"
          : uploadLabel ||
            `${!multiple && items.length ? "Replace" : "Choose"} image${multiple ? "s" : ""}`}
      </button>
      <p className="form-help-text">
        {full
          ? `Image limit reached (${maxItems}).`
          : "JPEG, PNG, WebP, GIF or AVIF · up to 5 MB each."}
      </p>
      {error && (
        <p className="form-note" role="alert">
          {error}
        </p>
      )}
      {allowLibrary && (
        <details
          className="upload-url-option"
          onToggle={(event) => {
            if (event.currentTarget.open) void loadLibrary();
          }}
        >
          <summary>Choose from media library</summary>
          {libraryLoading && (
            <p className="form-help-text" role="status">
              Loading media…
            </p>
          )}
          {libraryError && (
            <p className="form-note" role="alert">
              {libraryError}
            </p>
          )}
          {!libraryLoading && !libraryError && !library.length && (
            <p className="form-help-text">No images in the media library.</p>
          )}
          <div className="mt-3 grid max-h-72 grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-2 overflow-y-auto">
            {library.map((asset) => (
              <button
                key={asset.publicId || asset.url}
                type="button"
                aria-label={`Add ${asset.publicId || "media image"}`}
                title={asset.publicId}
                className="aspect-square overflow-hidden rounded-md border border-white/20 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white disabled:opacity-35"
                disabled={uploading || full || hasImage(asset)}
                onClick={() =>
                  // A media library selection references an asset without owning its cleanup.
                  addExistingImage({
                    url: asset.url,
                    width: asset.width,
                    height: asset.height,
                    alt: asset.alt,
                  })
                }
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getOptimizedUrl(asset.url, 160, 160)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover"
                />
              </button>
            ))}
          </div>
        </details>
      )}
      {allowUrl && (
        <details className="upload-url-option">
          <summary>Or add an image URL</summary>
          <div className="upload-url-fields">
            <label className="form-label" htmlFor={`${inputId}-url`}>
              Image URL
              <input
                id={`${inputId}-url`}
                className="form-input"
                type="text"
                inputMode="url"
                value={imageUrl}
                placeholder="https://res.cloudinary.com/..."
                disabled={uploading || full}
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
              Image description
              <input
                id={`${inputId}-url-alt`}
                className="form-input"
                value={imageAlt}
                maxLength={300}
                disabled={uploading || full}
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
            <button
              type="button"
              className="filter-chip inline-flex items-center gap-2"
              disabled={uploading || full || !imageUrl.trim()}
              onClick={addImageUrl}
            >
              <Plus size={14} aria-hidden="true" /> Add {itemLabel}
            </button>
            {urlError && (
              <p id={`${inputId}-url-error`} className="form-note" role="alert">
                {urlError}
              </p>
            )}
          </div>
        </details>
      )}
      <div
        className={`upload-previews${reorder ? " upload-previews-reorder" : ""}`}
      >
        {items.map((item, index) => (
          <div key={item.localId} className="min-w-0">
            {/* Local blob previews cannot use Next's image optimizer. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.url}
              alt={item.alt || "Image preview"}
              loading="lazy"
              decoding="async"
            />
            {Boolean(item.width && item.height) && (
              <p className="form-help-text">
                {item.width} × {item.height} px
              </p>
            )}
            <label className="form-note">
              Alt text
              <input
                value={item.alt}
                className="form-input"
                maxLength={300}
                disabled={uploading}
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
            {item.progress < 100 && (
              <div className="grid gap-1">
                <progress
                  aria-label={`Uploading ${item.alt || "image"}`}
                  max="100"
                  value={item.progress}
                />
                <span className="form-help-text">
                  {item.progress < 99
                    ? `${item.progress}% uploaded`
                    : "Finishing upload…"}
                </span>
              </div>
            )}
            {reorder && (
              <div
                className="upload-order-controls"
                role="group"
                aria-label={`Order ${itemLabel} ${index + 1}`}
              >
                <span className="form-help-text">
                  {itemLabel === "image" ? "Image" : "Screenshot"} {index + 1}
                </span>
                <div>
                  <button
                    type="button"
                    className="admin-order-button admin-icon-button"
                    aria-label={`Move ${itemLabel} ${index + 1} earlier`}
                    disabled={uploading || index === 0}
                    onClick={() => move(item.localId, -1)}
                  >
                    <ArrowUp size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="admin-order-button admin-icon-button"
                    aria-label={`Move ${itemLabel} ${index + 1} later`}
                    disabled={uploading || index === items.length - 1}
                    onClick={() => move(item.localId, 1)}
                  >
                    <ArrowDown size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
            <button
              type="button"
              className="filter-chip inline-flex items-center gap-2"
              disabled={uploading}
              aria-label={`Remove ${item.alt || "image"} from draft`}
              onClick={() => void remove(item)}
            >
              <Trash2 size={14} aria-hidden="true" /> Remove
            </button>
            {item.progress === 100 && renderImageFields?.(index)}
          </div>
        ))}
      </div>
    </div>
  );
}
