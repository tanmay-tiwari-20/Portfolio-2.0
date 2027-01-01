"use client";

import { useId, useRef, useState } from "react";
import { FolderOpen, LoaderCircle, Upload, X } from "lucide-react";
import type { ImageAsset } from "@/lib/validators/schemas";

export interface CloudinaryLibraryAsset {
  publicId: string;
  url: string;
  width?: number;
  height?: number;
  format?: string;
}

export async function uploadFileToCloudinary(
  file: File,
  section: string,
): Promise<ImageAsset> {
  const signRes = await fetch("/api/admin/cloudinary-sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ section }),
  });
  const signData = await signRes.json().catch(() => null);
  if (!signRes.ok) {
    throw new Error(
      signRes.status === 503
        ? "Direct upload is unavailable (Cloudinary is not configured on the server). Paste a Cloudinary URL instead."
        : signData?.error || "Could not prepare upload.",
    );
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", String(signData.apiKey));
  formData.append("timestamp", String(signData.timestamp));
  formData.append("signature", String(signData.signature));
  formData.append("folder", String(signData.folder));
  formData.append("allowed_formats", String(signData.allowedFormats));

  const uploadRes = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(signData.cloudName)}/image/upload`,
    {
      method: "POST",
      body: formData,
    },
  );
  const uploaded = await uploadRes.json().catch(() => null);
  if (!uploadRes.ok || !uploaded?.secure_url) {
    throw new Error(
      uploaded?.error?.message || "Image upload to Cloudinary failed.",
    );
  }

  return {
    url: String(uploaded.secure_url),
    publicId:
      typeof uploaded.public_id === "string" ? uploaded.public_id : undefined,
    width: typeof uploaded.width === "number" ? uploaded.width : undefined,
    height: typeof uploaded.height === "number" ? uploaded.height : undefined,
    alt: "",
  };
}

export default function MediaPicker({
  section,
  disabled = false,
  allowLibrary = true,
  onSelect,
  onUploadingChange,
  compact = true,
}: {
  section: string;
  disabled?: boolean;
  allowLibrary?: boolean;
  onSelect: (asset: ImageAsset) => void;
  onUploadingChange?: (uploading: boolean) => void;
  compact?: boolean;
}) {
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryConfigured, setLibraryConfigured] = useState<boolean | null>(
    null,
  );
  const [assets, setAssets] = useState<CloudinaryLibraryAsset[]>([]);
  const [librarySearch, setLibrarySearch] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploading(true);
    setErrorMessage("");
    setStatusMessage(`Uploading ${file.name}…`);
    onUploadingChange?.(true);
    try {
      const asset = await uploadFileToCloudinary(file, section);
      onSelect(asset);
      setStatusMessage("Image uploaded and attached.");
    } catch (error) {
      setStatusMessage("");
      setErrorMessage(
        error instanceof Error ? error.message : "Upload failed.",
      );
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  }

  async function toggleLibrary() {
    if (libraryOpen) {
      setLibraryOpen(false);
      return;
    }
    setLibraryOpen(true);
    setErrorMessage("");
    if (libraryConfigured !== null) return;
    setLibraryLoading(true);
    try {
      const res = await fetch("/api/admin/media");
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Could not load media library.");
      }
      setLibraryConfigured(Boolean(data?.configured));
      setAssets(Array.isArray(data?.assets) ? data.assets : []);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not load media library.",
      );
    } finally {
      setLibraryLoading(false);
    }
  }

  const filteredAssets = librarySearch.trim()
    ? assets.filter((asset) =>
        asset.publicId
          .toLowerCase()
          .includes(librarySearch.trim().toLowerCase()),
      )
    : assets;

  return (
    <div className={compact ? "mt-2 space-y-2" : "admin-media-picker space-y-3"}>
      <input
        ref={fileInputRef}
        id={fileInputId}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        className="sr-only"
        disabled={disabled || uploading}
        onChange={handleFileChange}
      />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="button button-secondary"
          disabled={disabled || uploading}
          onClick={() => fileInputRef.current?.click()}
        >
          {uploading ? (
            <LoaderCircle size={15} className="admin-spin" aria-hidden="true" />
          ) : (
            <Upload size={15} aria-hidden="true" />
          )}
          {uploading ? "Uploading…" : "Upload image"}
        </button>

        {allowLibrary && (
          <button
            type="button"
            className="button button-secondary"
            aria-expanded={libraryOpen}
            disabled={disabled || uploading}
            onClick={() => void toggleLibrary()}
          >
            <FolderOpen size={15} aria-hidden="true" />
            {libraryOpen ? "Close library" : "Media library"}
          </button>
        )}
      </div>

      {statusMessage && (
        <p className="form-help-text" role="status" aria-live="polite">
          {statusMessage}
        </p>
      )}

      {errorMessage && (
        <p className="form-error-text" role="alert">
          {errorMessage}
        </p>
      )}

      {libraryOpen && (
        <div
          className="admin-media-picker space-y-3"
          role="region"
          aria-label="Cloudinary media library"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="search"
              className="form-input flex-1"
              value={librarySearch}
              onChange={(event) => setLibrarySearch(event.target.value)}
              placeholder="Filter library by asset path…"
              aria-label="Filter media library"
            />
            <button
              type="button"
              className="admin-icon-button"
              aria-label="Close media library"
              onClick={() => setLibraryOpen(false)}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          {libraryLoading && (
            <p className="form-help-text" role="status">
              Loading Cloudinary library…
            </p>
          )}

          {!libraryLoading && libraryConfigured === false && (
            <p className="form-help-text">
              Cloudinary is not configured on this server. Paste a Cloudinary
              image URL above instead.
            </p>
          )}

          {!libraryLoading &&
            libraryConfigured &&
            filteredAssets.length === 0 && (
              <p className="form-help-text">
                No matching images found in the Cloudinary portfolio library.
              </p>
            )}

          {!libraryLoading && filteredAssets.length > 0 && (
            <div className="admin-media-grid">
              {filteredAssets.map((asset) => {
                const shortName =
                  asset.publicId.split("/").pop() || asset.publicId;
                return (
                  <button
                    key={asset.publicId}
                    type="button"
                    className="admin-media-tile"
                    onClick={() => {
                      onSelect({
                        url: asset.url,
                        publicId: asset.publicId,
                        width: asset.width,
                        height: asset.height,
                        alt: "",
                      });
                      setLibraryOpen(false);
                      setStatusMessage(`Selected ${shortName}.`);
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={asset.url}
                      alt={shortName}
                      loading="lazy"
                      decoding="async"
                    />
                    <span title={asset.publicId}>{shortName}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
